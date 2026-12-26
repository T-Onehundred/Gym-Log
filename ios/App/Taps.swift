import CoreHaptics
import UIKit

/// The page asks for vibration the way a website does: a list of milliseconds, on then off. This plays it as real taps and rumbles.
@MainActor
final class Taps {
    static let shared = Taps()
    private var engine: CHHapticEngine?
    private let light = UIImpactFeedbackGenerator(style: .light), solid = UIImpactFeedbackGenerator(style: .rigid)

    func play(_ pattern: [Double]) {
        guard let first = pattern.first, first > 0 else { return }
        if pattern.count == 1, first <= 20 { (first < 10 ? light : solid).impactOccurred(intensity: first < 10 ? 0.7 : 0.9); return }
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
        var events: [CHHapticEvent] = [], at = 0.0
        for (i, ms) in pattern.prefix(24).enumerated() {
            let length = min(ms, 1500) / 1000
            if i % 2 == 0 {
                let strong = CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(1, 0.55 + length * 3)))
                let sharp = CHHapticEventParameter(parameterID: .hapticSharpness, value: length < 0.05 ? 0.75 : 0.35)
                events.append(length < 0.05 ? CHHapticEvent(eventType: .hapticTransient, parameters: [strong, sharp], relativeTime: at)
                                            : CHHapticEvent(eventType: .hapticContinuous, parameters: [strong, sharp], relativeTime: at, duration: length))
            }
            at += length
        }
        do {
            if engine == nil {
                engine = try CHHapticEngine()
                engine?.isAutoShutdownEnabled = true
                engine?.resetHandler = { [weak self] in Task { @MainActor in self?.engine = nil } }
            }
            try engine?.start()
            try engine?.makePlayer(with: CHHapticPattern(events: events, parameters: [])).start(atTime: CHHapticTimeImmediate)
        } catch { engine = nil }
    }
}
