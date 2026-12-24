import UIKit

enum AppInfo {
    static let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0"
    static let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "1"
    static let site = "https://t-onehundred.github.io/Gym-Log/"
    /// The number Meta gives an app so it may open Instagram's story editor. Empty until there is one, and the button stays away.
    static let instagram = (Bundle.main.object(forInfoDictionaryKey: "InstagramAppID") as? String ?? "").trimmingCharacters(in: .whitespaces)

    @MainActor static var canOpenStories: Bool {
        !instagram.isEmpty && UIApplication.shared.canOpenURL(URL(string: "instagram-stories://share")!)
    }

    /// What the page is told about the phone it is on.
    @MainActor static var forPage: String {
        let facts: [String: Any] = ["version": version, "build": build, "os": "iOS \(UIDevice.current.systemVersion)", "instagram": canOpenStories, "health": Health.shared.available, "site": site]
        return String(data: try! JSONSerialization.data(withJSONObject: facts), encoding: .utf8)!
    }
}
