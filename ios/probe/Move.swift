import CoreLocation
import XCTest
/// Moves the phone through the test system instead of simctl.
final class Move: XCTestCase {
    func testMove() {
        let app = XCUIApplication(); app.launch(); sleep(3)
        for i in 1...25 { XCUIDevice.shared.location = XCUILocation(location: CLLocation(latitude: 31.95 + Double(i) * 3 / 111195, longitude: 115.8605)); sleep(1) }
        sleep(2)
    }
}
