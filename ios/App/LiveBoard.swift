import ActivityKit
import Foundation

/// Keeps the Lock Screen in step: a countdown while you rest, the clock and distance while you run.
@MainActor
final class LiveBoard {
    static let shared = LiveBoard()
    private var resting: Activity<Board>?, moving: Activity<Board>?
    private var state: Board.ContentState?
    private var miles = false, shown = "", swept = false

    private init() {}

    /// Anything left on the Lock Screen by an app that was closed is cleared the first time.
    private func sweep() async {
        guard !swept else { return }
        swept = true
        for old in Activity<Board>.activities { await old.end(nil, dismissalPolicy: .immediate) }
    }

    func rest(end: Date?, total: Double, next: String) async {
        await sweep()
        guard let end else {
            await resting?.end(nil, dismissalPolicy: .immediate)
            resting = nil
            return
        }
        let state = Board.ContentState(title: "Rest", note: next, start: end.addingTimeInterval(-max(1, total)), end: end, stopped: nil, distance: "")
        if let resting, resting.activityState == .active { await resting.update(ActivityContent(state: state, staleDate: end)); return }
        resting = begin(.rest, state, stale: end)
    }

    /// {on, title, elapsed, running, target?, metres?, miles?}, sent when a session starts, pauses, carries on or ends, and every so often while the page is awake.
    func cardio(_ data: [String: Any]) async {
        await sweep()
        guard data["on"] as? Bool == true else {
            await moving?.end(nil, dismissalPolicy: .immediate)
            moving = nil
            state = nil
            return
        }
        let elapsed = data.number("elapsed"), running = data["running"] as? Bool ?? true, start = Date().addingTimeInterval(-elapsed)
        miles = data["miles"] as? Bool ?? false
        shown = data["metres"] is NSNumber ? text(data.number("metres")) : ""
        let fresh = Board.ContentState(title: data["title"] as? String ?? "Cardio", note: running ? "" : "Paused", start: start, end: data.number("target") > elapsed ? start.addingTimeInterval(data.number("target")) : nil, stopped: running ? nil : elapsed, distance: shown)
        state = fresh
        if let moving, moving.activityState == .active { await moving.update(ActivityContent(state: fresh, staleDate: nil)) } else { moving = begin(.cardio, fresh, stale: nil) }
    }

    /// From the GPS while the page sleeps. Only a change someone could see is sent, because iOS limits how often this may change.
    func distance(_ metres: Double) {
        guard let moving, var state, state.stopped == nil else { return }
        let now = text(metres)
        guard now != shown else { return }
        shown = now
        state.distance = now
        self.state = state
        Task { await moving.update(ActivityContent(state: state, staleDate: nil)) }
    }

    private func text(_ metres: Double) -> String { String(format: "%.1f %@", metres / (miles ? 1609.344 : 1000), miles ? "mi" : "km") }

    private func begin(_ kind: Board.Kind, _ state: Board.ContentState, stale: Date?) -> Activity<Board>? {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return nil }
        return try? Activity.request(attributes: Board(kind: kind), content: ActivityContent(state: state, staleDate: stale))
    }
}
