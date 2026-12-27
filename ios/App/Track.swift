import CoreLocation
import OSLog
import UIKit

/// Measures an outdoor session. Runs only while one is open, and goes on behind a locked screen. Every position is kept until the page has it.
@MainActor
final class Track: NSObject, CLLocationManagerDelegate {
    var onPoints: (([[Double]]) -> Void)?
    private let manager = CLLocationManager()
    /// time in ms, latitude, longitude, accuracy, altitude, altitude accuracy
    private var waiting: [[Double]] = []
    private var on = false
    private var asked: [CheckedContinuation<Bool, Never>] = []
    private var single: CheckedContinuation<[String: Any], Never>?
    private var ruler = Ruler()
    #if DEBUG
    /// Counts every position on its own and is never put right by the page, so a test can compare the two.
    private(set) var witness = Ruler()
    #endif
    #if DEBUG && targetEnvironment(simulator)
    private let feed = Feed()
    #endif
    private var unsaved = 0
    private let log = Logger(subsystem: "com.bothplates.app", category: "track")
    private let file = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("track.json")

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.activityType = .fitness
        manager.distanceFilter = kCLDistanceFilterNone
        manager.pausesLocationUpdatesAutomatically = false
        if let data = try? Data(contentsOf: file), let old = try? JSONDecoder().decode([[Double]].self, from: data) { waiting = old }
    }

    /// since: the time of the last position the page has. Anything newer that is waiting goes back with the answer, so a session survives the page being reloaded.
    func start(since: Double, cap: Double) async -> [String: Any] {
        guard await allowed() else { return ["error": 1] }
        if manager.accuracyAuthorization == .reducedAccuracy { try? await manager.requestTemporaryFullAccuracyAuthorization(withPurposeKey: "Route") }
        let recent = Date().timeIntervalSince1970 * 1000 - 12 * 3_600_000
        waiting.removeAll { $0[0] <= since || since == 0 || $0[0] < recent }
        if !on {
            if since == 0 { ruler = Ruler() }
            ruler.cap = cap
            #if DEBUG
            witness = Ruler()
            witness.cap = cap
            #endif
            on = true
            log.notice("started, access \(self.manager.authorizationStatus.rawValue)")
            manager.allowsBackgroundLocationUpdates = true
            manager.showsBackgroundLocationIndicator = true
            manager.startUpdatingLocation()
            #if DEBUG && targetEnvironment(simulator)
            if Feed.wanted { log.notice("positions come from Feed"); feed.start { [weak self] in self?.heard($0) } }
            #endif
            #if DEBUG
            Control.start()
            #endif
        }
        return ["points": waiting]
    }

    func stop() {
        on = false
        manager.stopUpdatingLocation()
        #if DEBUG && targetEnvironment(simulator)
        feed.stop()
        #endif
        manager.allowsBackgroundLocationUpdates = false
        waiting = []
        try? FileManager.default.removeItem(at: file)
    }

    /// The page's own distance wins whenever it is awake.
    func align(_ metres: Double) { ruler.metres = metres }

    func take() -> [[Double]] { defer { waiting = []; unsaved = 0; try? FileManager.default.removeItem(at: file) }; return waiting }
    func taken(upTo time: Double) { waiting.removeAll { $0[0] <= time } }

    /// One position, for the town on a share card.
    func once() async -> [String: Any] {
        guard await allowed(), single == nil else { return ["error": 1] }
        return await withCheckedContinuation { single = $0; manager.requestLocation() }
    }

    private func allowed() async -> Bool {
        switch manager.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse: return true
        case .notDetermined: return await withCheckedContinuation { asked.append($0); if asked.count == 1 { manager.requestWhenInUseAuthorization() } }
        default: return false
        }
    }

    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        MainActor.assumeIsolated {
            guard manager.authorizationStatus != .notDetermined else { return }
            let yes = [.authorizedAlways, .authorizedWhenInUse].contains(manager.authorizationStatus)
            asked.forEach { $0.resume(returning: yes) }
            asked = []
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        MainActor.assumeIsolated {
            #if DEBUG && targetEnvironment(simulator)
            if Feed.wanted, on { return }
            #endif
            heard(locations)
        }
    }

    private func heard(_ locations: [CLLocation]) {
        #if DEBUG
        log.notice("heard \(locations.count), \(-(locations.last?.timestamp.timeIntervalSinceNow ?? 0)) s old, at \(locations.last?.coordinate.latitude ?? 0)")
        #endif
        let points = locations.filter { $0.horizontalAccuracy >= 0 && abs($0.timestamp.timeIntervalSinceNow) < 60 }.map {
            [($0.timestamp.timeIntervalSince1970 * 1000).rounded(), $0.coordinate.latitude, $0.coordinate.longitude, $0.horizontalAccuracy, $0.altitude, $0.verticalAccuracy > 0 ? $0.verticalAccuracy : 99]
        }
        if let single, let point = points.last { self.single = nil; single.resume(returning: ["point": point]) }
        guard on, !points.isEmpty else { return }
        waiting += points
        locations.forEach { ruler.add($0) }
        LiveBoard.shared.distance(ruler.metres)
        onPoints?(points)
        #if DEBUG
        locations.forEach { witness.add($0) }
        log.notice("\(points.count) in, \(self.waiting.count) waiting, \(self.ruler.metres) m, accuracy \(points.last?[3] ?? -1), app \(UIApplication.shared.applicationState.rawValue)")
        #endif
        unsaved += points.count
        if unsaved >= 30 { unsaved = 0; if let data = try? JSONEncoder().encode(waiting) { try? data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) } }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        MainActor.assumeIsolated { log.notice("location error \((error as NSError).code)"); if let single { self.single = nil; single.resume(returning: ["error": 2]) } }
    }
}

/// Distance for the Lock Screen while the page is asleep. The same rules as gpsStep in index.html, so the two agree when the page wakes.
struct Ruler {
    var cap = 8.0
    var metres = 0.0
    private var last: CLLocation?

    mutating func add(_ here: CLLocation) {
        guard here.horizontalAccuracy >= 0, here.horizontalAccuracy <= 35 else { return }
        guard let last else { self.last = here; return }
        let moved = here.distance(from: last), time = here.timestamp.timeIntervalSince(last.timestamp)
        guard time > 0, moved >= max(4, min(12, here.horizontalAccuracy * 0.4)) else { return }
        if moved / time > cap { if time > 25 { self.last = here }; return }
        metres += moved
        self.last = here
    }
}
