import MessageUI
import PhotosUI
import UIKit
import UniformTypeIdentifiers
import WebKit

/// Share sheet, Save to Files, copy, Mail, printing and Instagram's story editor.
@MainActor
final class Sharing: NSObject {
    private var mailDone: CheckedContinuation<Bool, Never>?
    private var picked: CheckedContinuation<UIImage??, Never>?
    private let folder = FileManager.default.temporaryDirectory.appendingPathComponent("share", isDirectory: true)

    // MARK: Share sheet

    func share(_ data: [String: Any], from host: UIViewController) async -> Bool {
        var items: [Any] = []
        for file in data["files"] as? [[String: Any]] ?? [] { if let url = locate(file) { items.append(url) } }
        if let text = data["text"] as? String, !text.isEmpty { items.append(text) }
        if let url = URL(string: data["url"] as? String ?? ""), url.scheme == "https" { items.append(url) }
        return items.isEmpty ? false : await sheet(items, subject: data["title"] as? String, from: host)
    }

    func save(_ data: [String: Any], from host: UIViewController) async -> Bool {
        guard let url = locate(data) else { return false }
        return await sheet([url], subject: nil, from: host)
    }

    /// One piece of a file too big for a single message. The first one starts the file, the rest go on the end.
    func part(_ data: [String: Any]) -> Bool {
        guard let bytes = data.bytes("data") else { return false }
        if data["first"] as? Bool == true { return store(bytes, as: data["name"] as? String) != nil }
        guard let end = try? FileHandle(forWritingTo: place(data["name"] as? String)) else { return false }
        defer { try? end.close() }
        do { try end.seekToEnd(); try end.write(contentsOf: bytes); return true } catch { return false }
    }

    /// The file a message is about: already here in pieces, or inside the message.
    func locate(_ file: [String: Any]) -> URL? {
        let name = file["name"] as? String
        if file["parts"] as? Bool == true { return FileManager.default.fileExists(atPath: place(name).path) ? place(name) : nil }
        return file.bytes("data").flatMap { store($0, as: name) }
    }

    private func place(_ name: String?) -> URL {
        folder.appendingPathComponent((name ?? "BothPlates").components(separatedBy: CharacterSet(charactersIn: "/\\:")).joined(separator: "-"))
    }

    private func store(_ bytes: Data, as name: String?) -> URL? {
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let url = place(name)
        do { try bytes.write(to: url, options: .atomic); return url } catch { return nil }
    }

    private func sheet(_ items: [Any], subject: String?, from host: UIViewController) async -> Bool {
        let done: Bool = await withCheckedContinuation { finish in
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let subject, !subject.isEmpty { sheet.setValue(subject, forKey: "subject") }
            var answered = false
            sheet.completionWithItemsHandler = { activity, completed, _, _ in
                // Picking an app inside the sheet and backing out leaves the sheet open, and calls this again when it closes.
                if !completed, activity != nil { return }
                if !answered { answered = true; finish.resume(returning: completed) }
            }
            sheet.popoverPresentationController?.sourceView = host.view
            host.top.present(sheet, animated: true)
        }
        try? FileManager.default.removeItem(at: folder)
        return done
    }

    // MARK: Copy

    func copy(_ data: [String: Any]) {
        if let png = data.bytes("image") { UIPasteboard.general.setData(png, forPasteboardType: UTType.png.identifier) } else { UIPasteboard.general.string = data["text"] as? String ?? "" }
    }

    // MARK: Instagram stories: the card as a sticker, on a photo they pick

    func story(_ data: [String: Any], from host: UIViewController) async -> String {
        guard AppInfo.canOpenStories, let card = data.bytes("image") else { return "none" }
        let choice: Bool? = await withCheckedContinuation { finish in
            let ask = UIAlertController(title: "Add to your story", message: nil, preferredStyle: .actionSheet)
            ask.addAction(UIAlertAction(title: "Pick a photo to put it on", style: .default) { _ in finish.resume(returning: true) })
            ask.addAction(UIAlertAction(title: "Plain dark background", style: .default) { _ in finish.resume(returning: false) })
            ask.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in finish.resume(returning: nil) })
            host.top.present(ask, animated: true)
        }
        guard let choice else { return "cancelled" }
        var item: [String: Any] = ["com.instagram.sharedSticker.stickerImage": card]
        if choice {
            guard let photo = await pick(from: host) else { return "cancelled" }
            guard let photo, let filled = Self.fill(photo) else { return "failed" }
            item["com.instagram.sharedSticker.backgroundImage"] = filled
        } else {
            item["com.instagram.sharedSticker.backgroundTopColor"] = "#0A1A33"
            item["com.instagram.sharedSticker.backgroundBottomColor"] = "#050606"
        }
        UIPasteboard.general.setItems([item], options: [.expirationDate: Date().addingTimeInterval(300)])
        return await UIApplication.shared.open(URL(string: "instagram-stories://share?source_application=\(AppInfo.instagram)")!) ? "opened" : "failed"
    }

    /// The picker runs outside the app, so BothPlates never sees anything but the one photo. nil: they backed out. A nil inside: it would not load.
    private func pick(from host: UIViewController) async -> UIImage?? {
        var setup = PHPickerConfiguration()
        setup.filter = .images
        setup.selectionLimit = 1
        let picker = PHPickerViewController(configuration: setup)
        picker.delegate = self
        picker.isModalInPresentation = true
        return await withCheckedContinuation { picked = $0; host.top.present(picker, animated: true) }
    }

    /// Fills a story, 1080 by 1920, cropping what hangs over.
    static func fill(_ photo: UIImage) -> Data? {
        guard photo.size.width > 0, photo.size.height > 0 else { return nil }
        let size = CGSize(width: 1080, height: 1920), scale = max(size.width / photo.size.width, size.height / photo.size.height)
        let drawn = CGSize(width: photo.size.width * scale, height: photo.size.height * scale), format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.9) { _ in
            photo.draw(in: CGRect(x: (size.width - drawn.width) / 2, y: (size.height - drawn.height) / 2, width: drawn.width, height: drawn.height))
        }
    }

    // MARK: Mail and print

    func mail(_ data: [String: Any], from host: UIViewController) async -> Bool {
        let to = data["to"] as? String ?? "", subject = data["subject"] as? String ?? "", body = data["body"] as? String ?? ""
        guard MFMailComposeViewController.canSendMail() else {
            var link = URLComponents()
            link.scheme = "mailto"
            link.path = to
            link.queryItems = [URLQueryItem(name: "subject", value: subject), URLQueryItem(name: "body", value: body)]
            guard let url = link.url, UIApplication.shared.canOpenURL(url) else { return await sheet([body], subject: subject, from: host) }
            return await UIApplication.shared.open(url)
        }
        let mail = MFMailComposeViewController()
        mail.mailComposeDelegate = self
        mail.setToRecipients([to])
        mail.setSubject(subject)
        mail.setMessageBody(body, isHTML: false)
        if let picture = data.bytes("pic") { mail.addAttachmentData(picture, mimeType: "image/png", fileName: "screenshot.png") }
        return await withCheckedContinuation { mailDone = $0; host.top.present(mail, animated: true) }
    }

    func print(_ web: WKWebView) {
        let job = UIPrintInteractionController.shared, info = UIPrintInfo(dictionary: nil)
        info.jobName = "BothPlates"
        job.printInfo = info
        job.printFormatter = web.viewPrintFormatter()
        job.present(animated: true)
    }
}

extension Sharing: MFMailComposeViewControllerDelegate {
    nonisolated func mailComposeController(_ controller: MFMailComposeViewController, didFinishWith result: MFMailComposeResult, error: Error?) {
        MainActor.assumeIsolated {
            controller.dismiss(animated: true)
            mailDone?.resume(returning: result == .sent || result == .saved)
            mailDone = nil
        }
    }
}

extension Sharing: PHPickerViewControllerDelegate {
    nonisolated func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        MainActor.assumeIsolated {
            picker.dismiss(animated: true)
            guard let photo = results.first?.itemProvider else { picked?.resume(returning: nil); picked = nil; return }
            guard photo.canLoadObject(ofClass: UIImage.self) else { picked?.resume(returning: .some(nil)); picked = nil; return }
            photo.loadObject(ofClass: UIImage.self) { image, _ in
                let image = image as? UIImage
                Task { @MainActor in self.picked?.resume(returning: .some(image)); self.picked = nil }
            }
        }
    }
}
