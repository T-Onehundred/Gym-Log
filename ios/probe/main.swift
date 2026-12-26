import CoreLocation
import UIKit
func say(_ s: String) { print(String(format: "%.1f ", Date().timeIntervalSince1970.truncatingRemainder(dividingBy: 100000)) + s); fflush(stdout) }
let mode = CommandLine.arguments.last!
final class L: NSObject, CLLocationManagerDelegate {
    var m = CLLocationManager(); var n = 0; var old: [CLLocationManager] = []
    func setup(_ m: CLLocationManager) { m.delegate = self; m.desiredAccuracy = kCLLocationAccuracyBest; m.allowsBackgroundLocationUpdates = true }
    func go() {
        setup(m); m.startUpdatingLocation()
        Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [self] _ in
            switch mode {
            case "again": m.startUpdatingLocation()
            case "restart": m.stopUpdatingLocation(); m.startUpdatingLocation()
            case "accuracy": m.desiredAccuracy = m.desiredAccuracy == kCLLocationAccuracyBest ? kCLLocationAccuracyBestForNavigation : kCLLocationAccuracyBest
            case "filter": m.distanceFilter = m.distanceFilter == 1 ? kCLDistanceFilterNone : 1
            case "second": let x = CLLocationManager(); setup(x); x.startUpdatingLocation(); old.forEach { $0.stopUpdatingLocation(); $0.delegate = nil }; old = [x]
            case "ask": if old.isEmpty { let x = CLLocationManager(); setup(x); old = [x] }; old[0].requestLocation()
            case "read": if let l = m.location { say("READ \(String(format: "%.6f", l.coordinate.latitude)) age \(String(format: "%.1f", -l.timestamp.timeIntervalSinceNow))") }
            default: break
            }
        }
    }
    func locationManager(_ m: CLLocationManager, didUpdateLocations l: [CLLocation]) { for x in l { n += 1; say("HEARD \(n) \(String(format: "%.6f", x.coordinate.latitude)) speed \(x.speed) age \(String(format: "%.1f", -x.timestamp.timeIntervalSinceNow))\(m === self.m ? " main" : "")") } }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { say("ERROR \((e as NSError).code)") }
}
final class A: UIResponder, UIApplicationDelegate {
    var window: UIWindow?; let l = L()
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds); window?.rootViewController = UIViewController(); window?.makeKeyAndVisible()
        say("UP \(UIDevice.current.systemVersion) \(mode)"); l.go(); return true
    }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(A.self))
