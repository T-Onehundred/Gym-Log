import ActivityKit
import Foundation

/// What the Lock Screen and Dynamic Island show. Shared by the app and the widget.
struct Board: ActivityAttributes {
    enum Kind: String, Codable { case rest, cardio }
    struct ContentState: Codable, Hashable {
        var title: String
        var note: String
        /// When the clock would have started had it never been paused.
        var start: Date
        /// The end of a rest, or of a timed session.
        var end: Date?
        /// Set while paused: the seconds on the clock.
        var stopped: Double?
        /// "5.2 km", or empty when nothing measures it.
        var distance: String
    }
    let kind: Kind
}
