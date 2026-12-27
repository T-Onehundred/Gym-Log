import XCTest

/// Uses the app the way a thumb does, with the real permission questions and a real locked screen.
final class FlowTests: XCTestCase {
    private var app: XCUIApplication!
    private let phone = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = false; app = XCUIApplication() }

    private func open(_ args: [String]) { app.launchArguments = args; app.launch(); XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 40), "the page appears") }
    private func button(_ name: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label ==[c] %@ OR label BEGINSWITH[c] %@", name, name + ",")).firstMatch }
    private func tap(_ name: String, wait: Double = 12) { let b = button(name); XCTAssertTrue(b.waitForExistence(timeout: wait), "no button called \(name)"); b.tap() }
    /// One tap has to be enough, however busy the screen was when it came.
    private func on(_ screen: String) { XCTAssertTrue(app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "screen " + screen)).firstMatch.waitForExistence(timeout: 12), "the tap opened \(screen)") }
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
        for (name, screen) in [("Progress", "prog"), ("Plan", "plan"), ("Meals", "meals")] { tap(name); on(screen); sleep(3); shot(name.lowercased()) }
        tap("Today"); on("home")
        tap("Start Push"); on("work"); sleep(4); shot("workout")
        tap("Log set 1"); allow(["Allow"]); sleep(3); shot("resting"); tap("Go"); sleep(1) // nothing left waiting for the Lock Screen pictures
    }

    func test6TheHub() {
        open(["-fresh", "-sample", "-skipstart"])
        sleep(6)
        for (name, tool) in [("hub", ""), ("medals", "Achievements")] {
            let hub = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == 'Hub'")).firstMatch
            XCTAssertTrue(hub.waitForExistence(timeout: 10))
            hub.tap()
            sleep(4)
            if tool.isEmpty { shot(name); tap("Close Hub"); sleep(1); continue }
            tap(tool)
            sleep(5)
            shot(name)
        }
    }

    /// Starts a run, locks the phone for most of a minute while it moves at 3 metres a second (see iphone.yml), unlocks it, and expects the distance to be there.
    func test3ARunGoesOnBehindTheLock() throws {
        // lock and unlock once, so nothing else is waiting on the Lock Screen when its picture is taken
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); sleep(2)
        XCUIDevice.shared.press(.home); sleep(2); XCUIDevice.shared.press(.home); sleep(2)
        // The iOS 18 simulator never passes on a second position, to any app. There the app feeds itself (see Feed.swift): this then proves everything but Apple's own GPS, which needs a real iPhone.
        var args = ["-fresh", "-sample", "-skipstart", "-cardio"]
        if #unavailable(iOS 26) { args.append("-feed") }
        note(args.contains("-feed") ? "iOS 18: MADE-UP positions, not GPS. Check GPS on a real iPhone." : "positions from the simulated GPS", "positions")
        open(args)
        XCTAssertTrue(button("Start").waitForExistence(timeout: 20))
        tap("Start")
        allow(["Allow While Using App"])
        // the simulated phone can take a while to set off
        let end = Date().addingTimeInterval(70)
        var off = false
        while !off && Date() < end { sleep(2); off = try reading().metres >= 15 }
        shot("run")
        let before = try reading()
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        sleep(50)
        XCUIDevice.shared.press(.home)
        sleep(2)
        shot("lock screen")
        // iOS asks once, on the Lock Screen itself, whether BothPlates may show things there
        let live = phone.buttons["Allow"]
        if live.waitForExistence(timeout: 3) { live.tap(); sleep(3) }
        shot("lock screen run")
        XCUIDevice.shared.press(.home)
        sleep(1)
        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        sleep(4)
        shot("run after the lock")
        let after = try reading(), ran = after.seconds - before.seconds, moved = after.metres - before.metres
        note("before \(before), after \(after): \(moved) m in \(ran) s")
        XCTAssertGreaterThan(ran, 45)
        XCTAssertGreaterThan(moved, 60, "it went on counting")
        XCTAssertLessThan(moved, ran * 3 + 35, "and counted nothing twice")
        // Compared from the moment of locking: the phone is already measuring during the 3-2-1, and the page rightly leaves that out.
        XCTAssertEqual(moved, after.witness - before.witness, accuracy: 6, "the page has every metre the phone measured")
    }

    /// The session as the page keeps it.
    private func reading() throws -> (seconds: Double, metres: Double, witness: Double) {
        let saved = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'probe '")).firstMatch
        XCTAssertTrue(saved.waitForExistence(timeout: 10))
        let parts = saved.label.split(separator: " ").compactMap { Double($0) }
        XCTAssertEqual(parts.count, 3, saved.label)
        return parts.count == 3 ? (parts[0], parts[1], parts[2]) : (0, 0, 0)
    }
    private func note(_ text: String, _ name: String = "note") { let a = XCTAttachment(string: text); a.name = name; a.lifetime = .keepAlways; add(a); print("NOTE \(text)") }

    func test4AppleHealth() {
        open(["-fresh", "-sample", "-skipstart", "-health", "-watch"])
        tap("Connect", wait: 20)
        sleep(4)
        shot("health question")
        let all = app.cells["UIA.Health.AuthSheet.AllCategoryButton"].exists ? app.cells["UIA.Health.AuthSheet.AllCategoryButton"] : app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'Turn On All'")).firstMatch
        if all.waitForExistence(timeout: 10) { all.tap() }
        let yes = app.buttons["UIA.Health.Allow.Button"].exists ? app.buttons["UIA.Health.Allow.Button"] : app.buttons["Allow"]
        XCTAssertTrue(yes.waitForExistence(timeout: 10))
        yes.tap()
        let on = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Connected to Apple Health'")).firstMatch
        XCTAssertTrue(on.waitForExistence(timeout: 15), "a switch replaces Connect")
        shot("health on")
        // One copy goes out. The watch's workout joins the sets, its copy is taken back, and saving again doesn't bring it back.
        let said = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'watch true' OR label BEGINSWITH 'watch f'")).firstMatch
        XCTAssertTrue(said.waitForExistence(timeout: 90), "the watch's workouts were read")
        note(said.label)
        XCTAssertEqual(said.label, "watch true copies 1 0 0 lift 120 240 true run 150 true true")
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
        let next = phone.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'set 2'")).firstMatch
        let there = next.waitForExistence(timeout: 30)
        for name in ["Always Allow", "Allow"] { let b = phone.buttons[name]; if b.waitForExistence(timeout: 2) { b.tap(); break } }
        sleep(3)
        shot("rest on the lock screen")
        XCTAssertTrue(there, "the countdown and the next set are on the Lock Screen")
    }
}
