import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        RestAlert.shared.start()
        return true
    }

    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let scene = UISceneConfiguration(name: "Main", sessionRole: session.role)
        scene.delegateClass = SceneDelegate.self
        return scene
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.overrideUserInterfaceStyle = .dark
        window.backgroundColor = .gym
        window.rootViewController = WebViewController()
        window.makeKeyAndVisible()
        self.window = window
    }
}

extension UIColor {
    /// The black behind the start screen, so the join between the launch picture and the page can't be seen.
    static let gym = UIColor(red: 5 / 255, green: 6 / 255, blue: 6 / 255, alpha: 1)
    static let ice = UIColor(red: 126 / 255, green: 237 / 255, blue: 1, alpha: 1)
}
