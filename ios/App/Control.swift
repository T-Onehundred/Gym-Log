#if DEBUG
import CoreLocation
import OSLog

/// Test builds only. Plain listeners with none of Track's settings, started beside it. If these stop hearing positions as well, it is the simulator and not BothPlates.
@MainActor
final class Control: NSObject, CLLocationManagerDelegate {
    static var all: [Control] = []
    private let manager = CLLocationManager(), name: String
    private let log = Logger(subsystem: "com.bothplates.app", category: "control")
    private(set) var heard = 0

    private init(_ name: String, background: Bool) {
        self.name = name
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        if background { manager.allowsBackgroundLocationUpdates = true; manager.pausesLocationUpdatesAutomatically = false }
        manager.startUpdatingLocation()
    }

    static func start() {
        guard all.isEmpty, ProcessInfo.processInfo.arguments.contains("-cardio") else { return }
        all = [Control("plain", background: false), Control("background", background: true)]
        Task {
            let log = Logger(subsystem: "com.bothplates.app", category: "control")
            var count = 0
            for try await update in CLLocationUpdate.liveUpdates(.fitness) { count += 1; log.notice("live updates \(count) at \(update.location?.coordinate.latitude ?? 0)") }
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        MainActor.assumeIsolated { heard += locations.count; log.notice("\(self.name) heard \(self.heard) at \(locations.last?.coordinate.latitude ?? 0)") }
    }
    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        MainActor.assumeIsolated { log.notice("\(self.name) error \((error as NSError).code)") }
    }
}
#endif
