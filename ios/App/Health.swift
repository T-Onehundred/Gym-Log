import Foundation
import HealthKit

/// Cardio from Apple Health and Apple Watch comes in, and sessions finished in BothPlates go out. Only after someone taps Connect.
@MainActor
final class Health {
    static let shared = Health()
    let available = HKHealthStore.isHealthDataAvailable()
    private lazy var store = HKHealthStore()

    private static let heart = HKQuantityType(.heartRate), energy = HKQuantityType(.activeEnergyBurned)
    private static let distances: [HKQuantityType] = [HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming), HKQuantityType(.distanceRowing)]
    private static let read: Set<HKObjectType> = Set([HKObjectType.workoutType(), heart, energy] + distances)
    private static let write: Set<HKSampleType> = [HKObjectType.workoutType(), energy, HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling)]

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

    /// Workouts that ended after `since` (ms since 1970, never more than 90 days back), leaving out the ones BothPlates saved itself.
    func workouts(since: Double) async -> [[String: Any]] {
        guard available else { return [] }
        let from = max(Date(timeIntervalSince1970: since / 1000), Date().addingTimeInterval(-90 * 86400))
        let recent = HKQuery.predicateForSamples(withStart: from, end: nil, options: .strictEndDate)
        let others = NSCompoundPredicate(notPredicateWithSubpredicate: HKQuery.predicateForObjects(from: .default()))
        let ask = HKSampleQueryDescriptor(predicates: [.workout(NSCompoundPredicate(andPredicateWithSubpredicates: [recent, others]))], sortDescriptors: [SortDescriptor(\.endDate, order: .reverse)], limit: 400)
        guard let found = try? await ask.result(for: store) else { return [] }
        return found.compactMap(Self.describe)
    }

    private static func describe(_ workout: HKWorkout) -> [String: Any]? {
        guard let type = names[workout.workoutActivityType] else { return nil }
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

    // MARK: Out

    /// {id, type, start, end, distance?, energy?, indoor?}. Saving the same id again replaces it.
    func save(_ session: [String: Any]) async -> Bool {
        guard available, store.authorizationStatus(for: .workoutType()) == .sharingAuthorized, let id = session["id"] as? String, let name = session["type"] as? String else { return false }
        let start = Date(timeIntervalSince1970: session.number("start") / 1000), end = Date(timeIntervalSince1970: session.number("end") / 1000)
        guard end > start, end.timeIntervalSince(start) < 86400 else { return false }
        let setup = HKWorkoutConfiguration()
        setup.activityType = name == "traditionalStrengthTraining" ? .traditionalStrengthTraining : Self.names.first { $0.value == name }?.key ?? .other
        setup.locationType = session["indoor"] as? Bool == true || name == "traditionalStrengthTraining" ? .indoor : .outdoor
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
}
