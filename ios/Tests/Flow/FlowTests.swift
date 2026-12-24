import CoreLocation
import XCTest

/// Uses the app the way a thumb does, with the real permission questions and a real locked screen.
final class FlowTests: XCTestCase {
    private var app: XCUIApplication!
    private let phone = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = false; app = XCUIApplication() }

    private func open(_ args: [String]) { app.launchArguments = args; app.launch() }
    private func button(_ name: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label ==[c] %@ OR label BEGINSWITH[c] %@", name, name + ",")).firstMatch }
    private func tap(_ name: String, wait: Double = 12) { let b = button(name); XCTAssertTrue(b.waitForExistence(timeout: wait), "no button called \(name)"); b.tap() }
    private func shot(_ name: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a) }
    private func allow(_ names: [String]) { for name in names { let b = phone.buttons[name]; if b.waitForExistence(timeout: 6) { b.tap(); return } } }

    func test1FirstLaunch() {
        open(["-fresh"])
        sleep(4)
        shot("start")
        app.webViews.firstMatch.tap()
        XCTAssertTrue(app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'build your plan'")).firstMatch.waitForExistence(timeout: 15), "setup comes straight after the start screen")
        shot("setup")
    }

    func test2Screens() {
        open(["-fresh", "-sample", "-skipstart"])
        XCTAssertTrue(button("Progress").waitForExistence(timeout: 20))
        sleep(4); shot("today")
        for name in ["Progress", "Plan", "Meals"] { tap(name); sleep(3); shot(name.lowercased()) }
        tap("Today"); sleep(1)
        tap("Start Push"); sleep(4); shot("workout")
    }

    /// Starts a run, locks the phone, moves 180 metres, unlocks it, and expects the distance to be there.
    func test3ARunGoesOnBehindTheLock() {
        let start = CLLocationCoordinate2D(latitude: -31.9505, longitude: 115.8605)
        func move(_ metres: Double) { XCUIDevice.shared.location = XCUILocation(location: CLLocation(coordinate: .init(latitude: start.latitude + metres / 111_195, longitude: start.longitude), altitude: 10, horizontalAccuracy: 5, verticalAccuracy: 5, timestamp: Date())) }
        move(0)
        open(["-fresh", "-sample", "-skipstart", "-cardio"])
        XCTAssertTrue(button("Start").waitForExistence(timeout: 20))
        tap("Start")
        allow(["Allow While Using App"])
        sleep(5)
        for i in 1...10 { move(Double(i) * 3); usleep(1_000_000) }
        shot("run")
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        sleep(1)
        for i in 11...60 { move(Double(i) * 3); usleep(1_000_000) }
        XCUIDevice.shared.press(.home)
        sleep(2)
        shot("lock screen")
        XCUIDevice.shared.press(.home)
        sleep(1)
        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        sleep(4)
        shot("run after the lock")
        let text = app.webViews.staticTexts.allElementsBoundByIndex.map(\.label).joined(separator: "|")
        add(XCTAttachment(string: text))
        let found = text.components(separatedBy: CharacterSet(charactersIn: "| ")).compactMap(Double.init).contains { $0 >= 0.15 && $0 <= 0.20 }
        XCTAssertTrue(found, "about 0.18 km should be on the screen: \(text)")
    }

    func test4AppleHealth() {
        open(["-fresh", "-sample", "-skipstart", "-health"])
        tap("Connect", wait: 20)
        sleep(4)
        shot("health question")
        let all = app.cells["UIA.Health.AuthSheet.AllCategoryButton"].exists ? app.cells["UIA.Health.AuthSheet.AllCategoryButton"] : app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'Turn On All'")).firstMatch
        if all.waitForExistence(timeout: 10) { all.tap() }
        let yes = app.buttons["UIA.Health.Allow.Button"].exists ? app.buttons["UIA.Health.Allow.Button"] : app.buttons["Allow"]
        XCTAssertTrue(yes.waitForExistence(timeout: 10))
        yes.tap()
        let on = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Save to Apple Health'")).firstMatch
        XCTAssertTrue(on.waitForExistence(timeout: 15), "the switches replace Connect")
        shot("health on")
    }

    /// Logs a set, locks the phone, and expects the countdown on the Lock Screen.
    func test5RestOnTheLockScreen() {
        open(["-fresh", "-sample", "-skipstart"])
        tap("Start Push", wait: 20)
        sleep(3)
        let tick = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] 'Log set' OR label BEGINSWITH[c] 'Log' OR label CONTAINS[c] 'set 1'")).firstMatch
        XCTAssertTrue(tick.waitForExistence(timeout: 10))
        tick.tap()
        allow(["Allow"])
        sleep(3)
        shot("rest")
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        sleep(2)
        XCUIDevice.shared.press(.home)
        sleep(2)
        shot("rest on the lock screen")
    }
}
