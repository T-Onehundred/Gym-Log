import CoreLocation
import UIKit
import OSLog
let out = Logger(subsystem: "com.example.gpsprobe", category: "gps")

func say(_ s: String) { out.notice("\(s, privacy: .public)"); print(String(format: "%.1f ", Date().timeIntervalSince1970.truncatingRemainder(dividingBy: 100000)) + s); fflush(stdout) }
final class L: NSObject, CLLocationManagerDelegate {
    let m = CLLocationManager()
    var n = 0
    func go() { m.delegate = self; m.desiredAccuracy = kCLLocationAccuracyBest; m.requestWhenInUseAuthorization(); m.startUpdatingLocation() }
    func locationManager(_ m: CLLocationManager, didUpdateLocations l: [CLLocation]) { for x in l { n += 1; say("HEARD \(n) \(String(format: "%.6f,%.6f", x.coordinate.latitude, x.coordinate.longitude)) speed \(x.speed) age \(String(format: "%.1f", -x.timestamp.timeIntervalSinceNow))") } }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { say("ERROR \((e as NSError).code)") }
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) { say("ACCESS \(m.authorizationStatus.rawValue) precise \(m.accuracyAuthorization.rawValue)") }
}
final class A: UIResponder, UIApplicationDelegate {
    var window: UIWindow?; let l = L()
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds); window?.rootViewController = UIViewController(); window?.makeKeyAndVisible()
        say("UP iOS \(UIDevice.current.systemVersion)"); l.go(); return true
    }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(A.self))
