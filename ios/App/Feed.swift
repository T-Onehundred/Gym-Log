#if DEBUG && targetEnvironment(simulator)
import CoreLocation

/// Test builds on a simulated iPhone only, and only when asked with -feed. The iOS 18 simulator hands an app one position and never another, whatever moves the phone
/// (a bare app with none of this code gets the same), so on iOS 18 the positions come from here: two a second, 1.5 metres further on each time.
/// Counted in ticks and not in time, so if iOS put the app to sleep behind the lock the metres would be missing afterwards.
@MainActor
final class Feed {
    static let wanted = ProcessInfo.processInfo.arguments.contains("-feed")
    private var timer: Timer?, step = 0.0

    func start(_ hear: @escaping @MainActor ([CLLocation]) -> Void) {
        stop()
        timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self else { return }
                self.step += 1
                hear([CLLocation(coordinate: .init(latitude: 31.9 + self.step * 1.5 / 111195, longitude: 115.8605), altitude: 0, horizontalAccuracy: 5, verticalAccuracy: -1, timestamp: Date())])
            }
        }
    }
    func stop() { timer?.invalidate(); timer = nil }
}
#endif
