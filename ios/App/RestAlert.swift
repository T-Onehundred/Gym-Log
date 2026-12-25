import UIKit
import UserNotifications

/// Tells someone their rest is over, or a new round has started, when the phone is locked or they are in another app. Inside BothPlates the page does it.
@MainActor
final class RestAlert: NSObject, UNUserNotificationCenterDelegate {
    static let shared = RestAlert()
    private let centre = UNUserNotificationCenter.current()
    private let id = "rest"

    func start() { centre.delegate = self }

    /// The question comes the first time an alert would be useful, never at launch.
    func ask() async {
        if await centre.notificationSettings().authorizationStatus == .notDetermined { _ = try? await centre.requestAuthorization(options: [.alert, .sound]) }
    }

    /// end: when the rest finishes, in ms since 1970. 0 means there is no rest.
    func set(end: Double, total: Double, next: String, sound: Bool) async {
        centre.removePendingNotificationRequests(withIdentifiers: [id])
        centre.removeDeliveredNotifications(withIdentifiers: [id])
        let left = end / 1000 - Date().timeIntervalSince1970
        await LiveBoard.shared.rest(end: left > 1 ? Date(timeIntervalSince1970: end / 1000) : nil, total: total, next: next)
        guard left > 1 else { return }
        await ask()
        let note = UNMutableNotificationContent()
        note.title = "Rest’s over"
        note.body = next.isEmpty ? "Next set now." : next
        note.sound = sound ? UNNotificationSound(named: UNNotificationSoundName("rest.wav")) : nil
        let wait = end / 1000 - Date().timeIntervalSince1970
        guard wait > 0.5 else { return }
        try? await centre.add(UNNotificationRequest(identifier: id, content: note, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)))
    }

    /// [{at, title, body}]: rounds of an interval session and time targets, while the page can't sound them itself. An empty list takes them all back.
    func cues(_ list: [[String: Any]]) async {
        centre.removePendingNotificationRequests(withIdentifiers: (0..<60).map { "cue\($0)" })
        centre.removeDeliveredNotifications(withIdentifiers: (0..<60).map { "cue\($0)" })
        for (i, cue) in list.prefix(60).enumerated() {
            let wait = cue.number("at") / 1000 - Date().timeIntervalSince1970
            guard wait > 0.5 else { continue }
            let note = UNMutableNotificationContent()
            note.title = cue["title"] as? String ?? ""
            note.body = cue["body"] as? String ?? ""
            note.sound = UNNotificationSound(named: UNNotificationSoundName("rest.wav"))
            try? await centre.add(UNNotificationRequest(identifier: "cue\(i)", content: note, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)))
        }
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [] }
}
