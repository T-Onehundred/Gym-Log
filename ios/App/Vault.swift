import Foundation

/// A second copy of the log, beside the one the page keeps in web storage. Left out of iCloud, because the log can hold workouts read from Apple Health.
final class Vault {
    private let file: URL = {
        let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder.appendingPathComponent("log.json")
    }()
    private let queue = DispatchQueue(label: "vault")

    func put(_ log: String) {
        guard !log.isEmpty else { return }
        queue.async { [file] in
            try? Data(log.utf8).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            var url = file, notes = URLResourceValues()
            notes.isExcludedFromBackup = true
            try? url.setResourceValues(notes)
        }
    }

    func get() -> String? { queue.sync { (try? Data(contentsOf: file)).flatMap { String(data: $0, encoding: .utf8) } } }
}
