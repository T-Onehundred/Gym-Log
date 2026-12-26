import Foundation
import CoreLocation
import HealthKit

/// Workouts from Apple Watch and other apps come in, and sessions finished in BothPlates go out. Only after someone taps Connect.
@MainActor
final class Health {
    static let shared = Health()
    let available = HKHealthStore.isHealthDataAvailable()
    private lazy var store = HKHealthStore()

    private static let heart = HKQuantityType(.heartRate), energy = HKQuantityType(.activeEnergyBurned)
    private static let distances: [HKQuantityType] = [HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming), HKQuantityType(.distanceRowing)]
    private static let read: Set<HKObjectType> = Set([HKObjectType.workoutType(), HKSeriesType.workoutRoute(), heart, energy] + distances)
    private static let write: Set<HKSampleType> = {
        var all: Set<HKSampleType> = [HKObjectType.workoutType(), energy, HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling)]
        #if DEBUG
        if pretending { all.formUnion([heart, HKSeriesType.workoutRoute()]) }
        #endif
        return all
    }()

    /// Everything BothPlates didn't save itself.
    private static let others: NSPredicate = {
        let mine = HKQuery.predicateForObjects(from: .default())
        #if DEBUG
        if pretending { return NSCompoundPredicate(notPredicateWithSubpredicate: HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier)) }
        #endif
        return NSCompoundPredicate(notPredicateWithSubpredicate: mine)
    }()

    /// Apple Health never says whether reading was allowed, only that the question was answered.
    func connect() async -> Bool {
        guard available else { return false }
        do { try await store.requestAuthorization(toShare: Self.write, read: Self.read); return true } catch { return false }
    }

    // MARK: In

    private static let names: [HKWorkoutActivityType: String] = [
        .running: "running", .walking: "walking", .hiking: "hiking", .cycling: "cycling", .rowing: "rowing", .swimming: "swimming", .elliptical: "elliptical",
        .stairClimbing: "stairClimbing", .stairs: "stairs", .highIntensityIntervalTraining: "highIntensityIntervalTraining", .jumpRope: "jumpRope",
        .crossCountrySkiing: "crossCountrySkiing", .mixedCardio: "mixedCardio"
    ]
    /// Read only to join a workout already logged in BothPlates, because they have no sets in them.
    private static let lifting: [HKWorkoutActivityType: String] = [.traditionalStrengthTraining: "traditionalStrengthTraining", .functionalStrengthTraining: "functionalStrengthTraining", .coreTraining: "coreTraining"]

    /// Workouts that ended after `since` (ms since 1970, never more than 90 days back), leaving out the ones BothPlates saved itself.
    func workouts(since: Double) async -> [[String: Any]] {
        guard available else { return [] }
        let from = max(Date(timeIntervalSince1970: since / 1000), Date().addingTimeInterval(-90 * 86400))
        let recent = HKQuery.predicateForSamples(withStart: from, end: nil, options: .strictEndDate)
        let ask = HKSampleQueryDescriptor(predicates: [.workout(NSCompoundPredicate(andPredicateWithSubpredicates: [recent, Self.others]))], sortDescriptors: [SortDescriptor(\.endDate, order: .reverse)], limit: 400)
        guard let found = try? await ask.result(for: store) else { return [] }
        return found.compactMap(Self.describe)
    }

    private static func describe(_ workout: HKWorkout) -> [String: Any]? {
        guard let type = names[workout.workoutActivityType] ?? lifting[workout.workoutActivityType] else { return nil }
        let clock = ISO8601DateFormatter(), beats = HKUnit.count().unitDivided(by: .minute())
        var out: [String: Any] = ["uuid": workout.uuid.uuidString, "type": type, "start": clock.string(from: workout.startDate), "end": clock.string(from: workout.endDate), "duration": workout.duration,
                                  "indoor": workout.metadata?[HKMetadataKeyIndoorWorkout] as? Bool ?? false]
        let metres = distances.compactMap { workout.statistics(for: $0)?.sumQuantity()?.doubleValue(for: .meter()) }.max() ?? 0
        if metres > 0 { out["distance"] = metres.rounded() }
        if let up = (workout.metadata?[HKMetadataKeyElevationAscended] as? HKQuantity)?.doubleValue(for: .meter()) { out["elevation"] = up.rounded() }
        if let burned = workout.statistics(for: energy)?.sumQuantity()?.doubleValue(for: .kilocalorie()) { out["energy"] = burned.rounded() }
        if let beat = workout.statistics(for: heart) {
            if let average = beat.averageQuantity()?.doubleValue(for: beats) { out["avgHeartRate"] = average.rounded() }
            if let most = beat.maximumQuantity()?.doubleValue(for: beats) { out["maxHeartRate"] = most.rounded() }
        }
        return out
    }

    /// {beats: [[ms, bpm]], route: [[[lat, lon]]]} of one workout. The page asks only for workouts it has just taken in.
    func more(_ id: String, route: Bool) async -> [String: Any] {
        guard available, let uuid = UUID(uuidString: id) else { return [:] }
        let ask = HKSampleQueryDescriptor(predicates: [.workout(HKQuery.predicateForObject(with: uuid))], sortDescriptors: [], limit: 1)
        guard let workout = try? await ask.result(for: store).first else { return [:] }
        var out: [String: Any] = ["beats": await beats(of: workout)]
        if route { out["route"] = await lines(of: workout) }
        return out
    }

    /// A watch packs many readings into one sample, so the series inside each is read.
    private func beats(of workout: HKWorkout) async -> [[Double]] {
        let during = NSCompoundPredicate(andPredicateWithSubpredicates: [HKQuery.predicateForSamples(withStart: workout.startDate, end: workout.endDate), HKQuery.predicateForObjects(from: workout.sourceRevision.source)])
        let ask = HKQuantitySeriesSampleQueryDescriptor(predicate: .quantitySample(type: Self.heart, predicate: during), options: .orderByQuantitySampleStartDate), unit = HKUnit.count().unitDivided(by: .minute())
        var out: [[Double]] = []
        do { for try await beat in ask.results(for: store) { out.append([(beat.dateInterval.start.timeIntervalSince1970 * 1000).rounded(), beat.quantity.doubleValue(for: unit).rounded()]) } } catch { return out }
        return out
    }

    private func lines(of workout: HKWorkout) async -> [[[Double]]] {
        let ask = HKSampleQueryDescriptor(predicates: [.workoutRoute(HKQuery.predicateForObjects(from: workout))], sortDescriptors: [SortDescriptor(\.startDate)])
        guard let routes = try? await ask.result(for: store) else { return [] }
        var out: [[[Double]]] = []
        for route in routes {
            var line: [[Double]] = [], last: CLLocation?
            do {
                for try await spot in HKWorkoutRouteQueryDescriptor(route).results(for: store) where spot.horizontalAccuracy >= 0 && spot.horizontalAccuracy <= 50 {
                    if let last, spot.distance(from: last) < 5 { continue }
                    last = spot
                    line.append([spot.coordinate.latitude, spot.coordinate.longitude])
                }
            } catch { continue }
            if line.count > 1 { out.append(line) }
        }
        return out
    }

    // MARK: Out

    /// Did a watch or another app already record this? Then a copy from here would show the same session twice. The rule is the page's: the same kind, sharing half of the shorter one.
    private func covered(_ type: HKWorkoutActivityType, _ start: Date, _ end: Date) async -> Bool {
        let during = NSCompoundPredicate(andPredicateWithSubpredicates: [HKQuery.predicateForSamples(withStart: start, end: end), Self.others])
        let ask = HKSampleQueryDescriptor(predicates: [.workout(during)], sortDescriptors: [], limit: 20)
        guard let found = try? await ask.result(for: store) else { return false }
        return found.contains { other in
            let kind = other.workoutActivityType == type || (Self.lifting[type] != nil && Self.lifting[other.workoutActivityType] != nil)
            let shared = min(end, other.endDate).timeIntervalSince(max(start, other.startDate))
            return kind && shared >= 0.5 * min(end.timeIntervalSince(start), other.endDate.timeIntervalSince(other.startDate))
        }
    }

    /// {id, type, start, end, distance?, energy?, indoor?}. Saving the same id again replaces it.
    func save(_ session: [String: Any]) async -> Bool {
        guard available, store.authorizationStatus(for: .workoutType()) == .sharingAuthorized, let id = session["id"] as? String, let name = session["type"] as? String else { return false }
        let start = Date(timeIntervalSince1970: session.number("start") / 1000), end = Date(timeIntervalSince1970: session.number("end") / 1000)
        guard end > start, end.timeIntervalSince(start) < 86400 else { return false }
        let setup = HKWorkoutConfiguration()
        setup.activityType = name == "traditionalStrengthTraining" ? .traditionalStrengthTraining : Self.names.first { $0.value == name }?.key ?? .other
        setup.locationType = session["indoor"] as? Bool == true || name == "traditionalStrengthTraining" ? .indoor : .outdoor
        if await covered(setup.activityType, start, end) { await delete(id); return true }
        let builder = HKWorkoutBuilder(healthStore: store, configuration: setup, device: .local())
        do {
            try await builder.beginCollection(at: start)
            var samples: [HKSample] = []
            if session.number("energy") > 0, allowed(Self.energy) { samples.append(HKQuantitySample(type: Self.energy, quantity: .init(unit: .kilocalorie(), doubleValue: session.number("energy")), start: start, end: end)) }
            let kind: HKQuantityType? = [.running, .walking, .hiking].contains(setup.activityType) ? HKQuantityType(.distanceWalkingRunning) : setup.activityType == .cycling ? HKQuantityType(.distanceCycling) : nil
            if let kind, session.number("distance") > 0, allowed(kind) { samples.append(HKQuantitySample(type: kind, quantity: .init(unit: .meter(), doubleValue: session.number("distance")), start: start, end: end)) }
            if !samples.isEmpty { try await builder.addSamples(samples) }
            try await builder.addMetadata([HKMetadataKeySyncIdentifier: id, HKMetadataKeySyncVersion: Int(Date().timeIntervalSince1970), HKMetadataKeyIndoorWorkout: setup.locationType == .indoor])
            try await builder.endCollection(at: end)
            return try await builder.finishWorkout() != nil
        } catch { builder.discardWorkout(); return false }
    }

    func delete(_ id: String) async {
        guard available, !id.isEmpty, allowed(.workoutType()) else { return }
        let mine = NSCompoundPredicate(andPredicateWithSubpredicates: [HKQuery.predicateForObjects(from: .default()), HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: [id])])
        _ = try? await store.deleteObjects(of: .workoutType(), predicate: mine)
    }

    private func allowed(_ type: HKObjectType) -> Bool { store.authorizationStatus(for: type) == .sharingAuthorized }

    // MARK: For tests

    #if DEBUG
    /// The simulator has no watch, so a test saves workouts of its own that count as someone else's: the ones without a BothPlates ID.
    static let pretending = ProcessInfo.processInfo.arguments.contains("-watch")
    /// {type, start, end, energy, bpm, route?}, the way a watch saves a workout.
    func pretend(_ data: [String: Any]) async -> Bool {
        guard Self.pretending else { return false }
        let start = Date(timeIntervalSince1970: data.number("start") / 1000), end = Date(timeIntervalSince1970: data.number("end") / 1000), setup = HKWorkoutConfiguration()
        setup.activityType = data["type"] as? String == "running" ? .running : .traditionalStrengthTraining
        setup.locationType = setup.activityType == .running ? .outdoor : .indoor
        let builder = HKWorkoutBuilder(healthStore: store, configuration: setup, device: .local()), unit = HKUnit.count().unitDivided(by: .minute())
        do {
            try await builder.beginCollection(at: start)
            var samples: [HKSample] = [HKQuantitySample(type: Self.energy, quantity: .init(unit: .kilocalorie(), doubleValue: data.number("energy")), start: start, end: end)]
            for at in stride(from: start, to: end, by: 5) { samples.append(HKQuantitySample(type: Self.heart, quantity: .init(unit: unit, doubleValue: data.number("bpm")), start: at, end: at)) }
            try await builder.addSamples(samples)
            try await builder.endCollection(at: end)
            guard let workout = try await builder.finishWorkout() else { return false }
            guard setup.activityType == .running else { return true }
            let route = HKWorkoutRouteBuilder(healthStore: store, device: nil), long = end.timeIntervalSince(start)
            try await route.insertRouteData((0...100).map { i in CLLocation(coordinate: .init(latitude: 51.5313 + Double(i) * 0.0002, longitude: -0.157), altitude: 30, horizontalAccuracy: 5, verticalAccuracy: 5, timestamp: start.addingTimeInterval(long * Double(i) / 100)) })
            try await route.finishRoute(with: workout, metadata: nil)
            return true
        } catch { return false }
    }
    /// How many workouts from BothPlates itself are in Apple Health.
    func ours() async -> Int {
        let ask = HKSampleQueryDescriptor(predicates: [.workout(HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier))], sortDescriptors: [])
        return (try? await ask.result(for: store).count) ?? -1
    }
    #endif
}
