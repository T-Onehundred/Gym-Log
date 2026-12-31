import MessageUI
import UIKit
import WebKit

/// Answers the page. Each message is {type, data}. See Shim.js for the other side.
@MainActor
final class Bridge: NSObject, WKScriptMessageHandlerWithReply {
    weak var web: WKWebView?
    private weak var host: UIViewController?
    private let track = Track()
    private let heart = Heart()
    private let sharing = Sharing()
    private let vault = Vault()

    init(host: UIViewController) {
        self.host = host
        super.init()
        track.onPoints = { [weak self] points in self?.send(points) }
        heart.onNews = { [weak self] news in self?.send(news) }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping @MainActor (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == BundleFiles.scheme,
              let body = message.body as? [String: Any], let type = body["type"] as? String else { return replyHandler(nil, "refused") }
        let data = body["data"] as? [String: Any] ?? [:]
        Task { replyHandler(await self.answer(type, data), nil) }
    }

    private func answer(_ type: String, _ data: [String: Any]) async -> Any? {
        guard let host else { return nil }
        switch type {
        case "gps.on": return await track.start(since: data.number("since"), cap: data.number("cap", 8))
        case "gps.off": track.stop()
        case "gps.take": return ["points": track.take()]
        case "gps.once": return await track.once()
        #if DEBUG
        case "gps.witness": return ["metres": track.witness.metres]
        #endif
        case "heart.scan": return await heart.scan()
        case "heart.still": heart.stopScan()
        case "heart.connect": return ["ok": heart.connect(data["id"] as? String ?? "")]
        case "heart.resume": return await heart.resume(data["id"] as? String ?? "", data["name"] as? String ?? "")
        case "heart.off": heart.off()
        case "heart.status": return heart.status()
        case "heart.take": return heart.status().merging(["beats": heart.take()]) { a, _ in a }
        #if DEBUG
        case "heart.pretend": heart.pretend((data["bytes"] as? [NSNumber] ?? []).map(\.uint8Value))
        #endif
        case "haptic": Taps.shared.play((data["p"] as? [NSNumber] ?? []).map(\.doubleValue))
        case "awake": UIApplication.shared.isIdleTimerDisabled = data["on"] as? Bool ?? false
        case "rest": await RestAlert.shared.set(end: data.number("end"), total: data.number("total"), next: data["next"] as? String ?? "", sound: data["sound"] as? Bool ?? true)
        case "alerts": await RestAlert.shared.ask()
        case "cues": await RestAlert.shared.cues(data["list"] as? [[String: Any]] ?? [])
        case "live":
            if data["metres"] is NSNumber { track.align(data.number("metres")) }
            await LiveBoard.shared.cardio(data)
        case "share": return ["done": await sharing.share(data, from: host)]
        case "save": return ["done": await sharing.save(data, from: host)]
        case "part": return ["ok": sharing.part(data)]
        case "copy": sharing.copy(data)
        case "paste": return ["text": UIPasteboard.general.string ?? ""]
        case "story": return ["result": await sharing.story(data, from: host)]
        case "mail": return ["done": await sharing.mail(data, from: host)]
        case "print": if let web { sharing.print(web) }
        case "health.connect": return ["ok": await Health.shared.connect()]
        case "health.workouts": return ["list": await Health.shared.workouts(since: data.number("since"))]
        case "health.more": return await Health.shared.more(data["uuid"] as? String ?? "", route: data["route"] as? Bool ?? false)
        #if DEBUG
        case "health.pretend": return ["ok": await Health.shared.pretend(data)]
        case "health.ours": return ["count": await Health.shared.ours()]
        #endif
        case "health.save": return ["ok": await Health.shared.save(data)]
        case "health.delete": await Health.shared.delete(data["id"] as? String ?? "")
        case "vault.put": vault.put(data["log"] as? String ?? "")
        case "vault.get": return ["log": (vault.get() as Any?) ?? NSNull()]
        case "open": if let url = URL(string: data["url"] as? String ?? ""), url.scheme == "https" { await UIApplication.shared.open(url) }
        case "settings": if let url = URL(string: UIApplication.openSettingsURLString) { await UIApplication.shared.open(url) }
        default: break // "saved" and "deleted" are for this app's own page code, which turns them into health messages
        }
        return ["ok": true]
    }

    /// Positions go to the page as they come, but only while it is in view. Behind a lock the page may be asleep, so they wait in Track.
    private func send(_ points: [[Double]]) {
        guard UIApplication.shared.applicationState == .active, let web else { return }
        web.callAsyncJavaScript("window.BPApp&&BPApp.hand(points,false)", arguments: ["points": points], in: nil, in: .page) { [weak self] result in
            if case .success = result { self?.track.taken(upTo: points.last?[0] ?? 0) }
        }
    }

    /// Heartbeats follow the same rule. What the page missed about the sensor itself, it asks for when it wakes.
    private func send(_ news: [String: Any]) {
        guard UIApplication.shared.applicationState == .active, let web else { return }
        web.callAsyncJavaScript("window.BPApp&&BPApp.hear(news)", arguments: ["news": news], in: nil, in: .page) { [weak self] result in
            if case .success = result, let last = (news["beats"] as? [[Double]])?.last { self?.heart.taken(upTo: last[0]) }
        }
    }
}

extension Dictionary where Key == String, Value == Any {
    func number(_ key: String, _ other: Double = 0) -> Double { (self[key] as? NSNumber)?.doubleValue ?? other }
    /// A picture or file the page sent as a data: address.
    func bytes(_ key: String) -> Data? {
        guard let text = self[key] as? String, let comma = text.firstIndex(of: ",") else { return nil }
        return Data(base64Encoded: String(text[text.index(after: comma)...]))
    }
}
