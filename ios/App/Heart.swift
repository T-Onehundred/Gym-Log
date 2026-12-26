import CoreBluetooth
import OSLog

/// Live heart rate from a chest strap, or from a watch that broadcasts it, such as a Garmin. Both speak the standard Bluetooth heart rate service.
/// iOS wakes the app for each reading behind a locked screen. Readings wait here until the page is awake, each with the time it came.
@MainActor
final class Heart: NSObject {
    /// {beats: [[ms, bpm]]}, or {state, name, id, found: [{id, name}]}
    var onNews: (([String: Any]) -> Void)?
    private static let service = CBUUID(string: "180D"), reading = CBUUID(string: "2A37")
    private var central: CBCentralManager?
    private var asked: [CheckedContinuation<Void, Never>] = []
    private var seen: [UUID: CBPeripheral] = [:]
    private var chosen: CBPeripheral?
    /// The name of a sensor to take as soon as it turns up. A watch may use a new Bluetooth identity each day, but keeps its name.
    private var hoped = ""
    private var state = "off"
    private var waiting: [[Double]] = []
    private let log = Logger(subsystem: "com.bothplates.app", category: "heart")

    // MARK: What the page asks for

    /// Looks for sensors. iOS asks the person about Bluetooth the first time.
    func scan() async -> [String: Any] {
        if let problem = await ready() { return ["problem": problem] }
        seen = [:]
        look()
        return ["ok": true]
    }

    func stopScan() { if hoped.isEmpty, central?.state == .poweredOn { central?.stopScan() } }

    func connect(_ id: String) -> Bool {
        guard let id = UUID(uuidString: id), let sensor = seen[id] else { return false }
        take(sensor)
        return true
    }

    /// The sensor used last time, whenever it starts broadcasting. A request to connect never times out on iOS.
    func resume(_ id: String, _ name: String) async -> [String: Any] {
        if chosen != nil { return status() }
        if let problem = await ready() { return ["problem": problem] }
        guard chosen == nil, let central else { return status() }
        hoped = name
        if let id = UUID(uuidString: id), let known = central.retrievePeripherals(withIdentifiers: [id]).first { hold(known); central.connect(known) }
        state = "looking"
        look()
        return status()
    }

    func off() {
        hoped = ""
        waiting = []
        state = "off"
        if central?.state == .poweredOn {
            central?.stopScan()
            if let chosen { central?.cancelPeripheralConnection(chosen) }
        }
        chosen = nil
        seen = [:]
    }

    func status() -> [String: Any] { ["state": state, "name": chosen?.name ?? "", "id": chosen?.identifier.uuidString ?? "",
                                      "found": seen.values.map { ["id": $0.identifier.uuidString, "name": $0.name ?? ""] }] }
    func take() -> [[Double]] { defer { waiting = [] }; return waiting }
    func taken(upTo time: Double) { waiting.removeAll { $0[0] <= time } }

    // MARK: Inside

    /// nil once Bluetooth can be used, or why it can't.
    private func ready() async -> String? {
        if central == nil { central = CBCentralManager(delegate: self, queue: nil) }
        if central?.state == .unknown || central?.state == .resetting { await withCheckedContinuation { asked.append($0) } }
        switch central?.state {
        case .poweredOn: return nil
        case .poweredOff: return "off"
        case .unauthorized: return "denied"
        default: return "none"
        }
    }

    private func look() {
        guard let central, central.state == .poweredOn else { return }
        // A watch that is already connected to this iPhone, for example through Garmin Connect, may not show up in a scan.
        central.retrieveConnectedPeripherals(withServices: [Self.service]).forEach(found)
        central.scanForPeripherals(withServices: [Self.service])
    }

    private func found(_ sensor: CBPeripheral) {
        let name = sensor.name ?? ""
        if !hoped.isEmpty, name == hoped, state != "on" { take(sensor); return }
        guard seen.updateValue(sensor, forKey: sensor.identifier) == nil else { return }
        onNews?(status())
    }

    private func hold(_ sensor: CBPeripheral) { chosen = sensor; sensor.delegate = self }

    private func take(_ sensor: CBPeripheral) {
        guard let central else { return }
        if let chosen, chosen.identifier != sensor.identifier { central.cancelPeripheralConnection(chosen) }
        central.stopScan()
        hold(sensor)
        set("looking")
        central.connect(sensor)
    }

    private func set(_ new: String) {
        guard new != state else { return }
        state = new
        log.notice("\(new)")
        onNews?(status())
    }

    /// One reading, as the Bluetooth heart rate profile lays it out. nil when the sensor says it isn't touching skin.
    nonisolated static func beats(in data: Data) -> Int? {
        let bytes = [UInt8](data)
        guard bytes.count >= 2 else { return nil }
        let flags = bytes[0]
        if flags & 0b110 == 0b100 { return nil }
        if flags & 1 == 0 { return Int(bytes[1]) }
        return bytes.count >= 3 ? Int(bytes[1]) | Int(bytes[2]) << 8 : nil
    }

    func hear(_ data: Data) {
        guard let bpm = Self.beats(in: data), (30...240).contains(bpm) else { return }
        let beat = [(Date().timeIntervalSince1970 * 1000).rounded(), Double(bpm)]
        waiting.append(beat)
        if waiting.count > 43_200 { waiting.removeFirst(3600) }
        onNews?(["beats": waiting])
    }

    #if DEBUG
    /// A sensor that isn't there. The simulator has no Bluetooth, so the tests speak for one.
    func pretend(_ bytes: [UInt8]) { set("on"); hear(Data(bytes)) }
    #endif
}

extension Heart: CBCentralManagerDelegate, CBPeripheralDelegate {
    nonisolated func centralManagerDidUpdateState(_ central: CBCentralManager) {
        MainActor.assumeIsolated {
            guard central.state != .unknown, central.state != .resetting else { return }
            asked.forEach { $0.resume() }
            asked = []
            // Bluetooth was switched off and on again. Every connection is gone by then, so ask for the same sensor once more.
            if central.state != .poweredOn { if state == "on" { set("lost") } } else if state == "lost", let chosen { central.connect(chosen) }
        }
    }

    nonisolated func centralManager(_ central: CBCentralManager, didDiscover sensor: CBPeripheral, advertisementData: [String: Any], rssi: NSNumber) {
        MainActor.assumeIsolated { found(sensor) }
    }

    nonisolated func centralManager(_ central: CBCentralManager, didConnect sensor: CBPeripheral) {
        MainActor.assumeIsolated {
            guard sensor.identifier == chosen?.identifier else { central.cancelPeripheralConnection(sensor); return }
            central.stopScan()
            hoped = ""
            sensor.discoverServices([Self.service])
        }
    }

    nonisolated func centralManager(_ central: CBCentralManager, didFailToConnect sensor: CBPeripheral, error: Error?) {
        MainActor.assumeIsolated { again(sensor) }
    }

    nonisolated func centralManager(_ central: CBCentralManager, didDisconnectPeripheral sensor: CBPeripheral, error: Error?) {
        MainActor.assumeIsolated { again(sensor) }
    }

    /// Out of range, or the watch stopped broadcasting. The request stays open, so it carries on by itself when the sensor is back.
    private func again(_ sensor: CBPeripheral) {
        guard sensor.identifier == chosen?.identifier, let central, central.state == .poweredOn else { return }
        set("lost")
        central.connect(sensor)
    }

    nonisolated func peripheral(_ sensor: CBPeripheral, didDiscoverServices error: Error?) {
        MainActor.assumeIsolated {
            guard let service = sensor.services?.first(where: { $0.uuid == Self.service }) else { set("silent"); return }
            sensor.discoverCharacteristics([Self.reading], for: service)
        }
    }

    nonisolated func peripheral(_ sensor: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        MainActor.assumeIsolated {
            guard let reading = service.characteristics?.first(where: { $0.uuid == Self.reading }) else { set("silent"); return }
            sensor.setNotifyValue(true, for: reading)
        }
    }

    nonisolated func peripheral(_ sensor: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
        MainActor.assumeIsolated { if sensor.identifier == chosen?.identifier { set(error == nil && characteristic.isNotifying ? "on" : "silent") } }
    }

    nonisolated func peripheral(_ sensor: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        guard characteristic.uuid == CBUUID(string: "2A37"), let data = characteristic.value else { return }
        MainActor.assumeIsolated { if sensor.identifier == chosen?.identifier { set("on"); hear(data) } }
    }
}
