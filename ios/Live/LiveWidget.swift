import ActivityKit
import SwiftUI
import WidgetKit

@main
struct LiveWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: Board.self) { context in
            Face(kind: context.attributes.kind, state: context.state, over: context.isStale)
                .activityBackgroundTint(Color(red: 5 / 255, green: 8 / 255, blue: 13 / 255).opacity(0.86))
                .activitySystemActionForegroundColor(.ice)
        } dynamicIsland: { context in
            let state = context.state, kind = context.attributes.kind, over = context.isStale
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 8) { Mark().frame(width: 26, height: 30); Text(state.title).font(.headline).lineLimit(1) }.padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if !state.distance.isEmpty { Text(state.distance).font(.title3.weight(.heavy).width(.condensed)).foregroundStyle(Color.ice).monospacedDigit().padding(.trailing, 4) }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 6) {
                        Clock(kind: kind, state: state, over: over).font(.system(size: 46, weight: .heavy).width(.condensed).italic()).frame(maxWidth: .infinity)
                        Bar(state: state)
                        if !state.note.isEmpty { Text(state.note).font(.subheadline).foregroundStyle(.secondary).lineLimit(1) }
                    }
                }
            } compactLeading: {
                Mark().frame(width: 18, height: 21)
            } compactTrailing: {
                Clock(kind: kind, state: state, over: over).font(.subheadline.weight(.bold)).foregroundStyle(Color.ice).frame(maxWidth: 52)
            } minimal: {
                Mark().frame(width: 17, height: 20)
            }
            .keylineTint(.ice)
        }
        .supplementalActivityFamilies([.small])
    }
}

/// The same activity on the Lock Screen and, in its small size, on a paired Apple Watch. iOS sends it there by itself.
private struct Face: View {
    @Environment(\.activityFamily) private var family
    let kind: Board.Kind, state: Board.ContentState, over: Bool
    var body: some View {
        if family == .small { Wrist(kind: kind, state: state, over: over) } else { LockScreen(kind: kind, state: state, over: over) }
    }
}

private struct Wrist: View {
    let kind: Board.Kind, state: Board.ContentState, over: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 5) {
                Mark().frame(width: 13, height: 15)
                Text(state.title).font(.caption.weight(.semibold)).lineLimit(1)
                Spacer(minLength: 0)
                if !state.distance.isEmpty { Text(state.distance).font(.caption.weight(.bold)).foregroundStyle(Color.ice).monospacedDigit() }
            }
            Clock(kind: kind, state: state, over: over).font(.system(size: 34, weight: .heavy).width(.condensed).italic())
            if !state.note.isEmpty { Text(state.note).font(.caption2).foregroundStyle(.secondary).lineLimit(1) }
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 4)
        .foregroundStyle(.white)
    }
}

private struct LockScreen: View {
    let kind: Board.Kind, state: Board.ContentState, over: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 9) {
                Mark().frame(width: 24, height: 28)
                Text(state.title).font(.headline)
                Spacer()
                if !state.distance.isEmpty { Text(state.distance).font(.title2.weight(.heavy).width(.condensed)).foregroundStyle(Color.ice).monospacedDigit() }
            }
            HStack(alignment: .lastTextBaseline, spacing: 12) {
                Clock(kind: kind, state: state, over: over).font(.system(size: 54, weight: .heavy).width(.condensed).italic())
                Spacer(minLength: 0)
                if !state.note.isEmpty { Text(state.note).font(.subheadline).foregroundStyle(.secondary).multilineTextAlignment(.trailing).lineLimit(2) }
            }
            Bar(state: state)
        }
        .padding(16)
        .foregroundStyle(.white)
    }
}

/// The system runs these clocks, so they stay right to the second with the app asleep.
private struct Clock: View {
    let kind: Board.Kind, state: Board.ContentState, over: Bool
    var body: some View {
        Group {
            if kind == .rest, over { Text("Go") }
            else if let stopped = state.stopped { Text(Duration.seconds(stopped).formatted(.time(pattern: stopped >= 3600 ? .hourMinuteSecond : .minuteSecond))) }
            else if kind == .rest, let end = state.end { Text(timerInterval: state.start...end, countsDown: true) }
            else { Text(timerInterval: state.start...state.start.addingTimeInterval(86400), countsDown: false) }
        }
        .monospacedDigit()
        .lineLimit(1)
        .minimumScaleFactor(0.6)
    }
}

private struct Bar: View {
    let state: Board.ContentState
    var body: some View {
        if let end = state.end, state.stopped == nil, end > state.start {
            ProgressView(timerInterval: state.start...end, countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() }).tint(.ice)
        }
    }
}

/// The BP sign, from brand/identity.json.
struct Mark: View {
    var body: some View { MarkShape().fill(Color.ice, style: FillStyle(eoFill: true)).shadow(color: Color(red: 0.27, green: 0.57, blue: 1).opacity(0.8), radius: 3).accessibilityHidden(true) }
}

struct MarkShape: Shape {
    static let parts: [[(Double, Double)]] = [
        [(69, 0), (330, 0), (365, 40), (335, 103), (303, 123), (328, 150), (98, 312), (130, 257), (0, 257), (98, 41)],
        [(176, 58), (161, 93), (246, 93), (261, 58)], [(139, 149), (122, 189), (205, 189), (222, 149)],
        [(130, 312), (352, 160), (455, 160), (491, 202), (446, 308), (390, 349), (262, 349), (106, 532), (180, 312)],
        [(307, 229), (286, 279), (371, 279), (392, 229)]
    ]
    func path(in box: CGRect) -> Path {
        let scale = min(box.width / 491, box.height / 532), x = box.midX - 491 * scale / 2, y = box.midY - 532 * scale / 2
        var path = Path()
        for part in Self.parts {
            path.addLines(part.map { CGPoint(x: x + $0.0 * scale, y: y + $0.1 * scale) })
            path.closeSubpath()
        }
        return path
    }
}

extension Color { static let ice = Color(red: 126 / 255, green: 237 / 255, blue: 1) }
