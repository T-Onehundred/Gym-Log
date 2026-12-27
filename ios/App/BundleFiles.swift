import Foundation
import UniformTypeIdentifiers
import WebKit

/// Serves BothPlates to the web view from inside the app, at bothplates://app/. Nothing is fetched from the website, so the app opens with no signal
/// and the version Apple reviewed is the version people run.
final class BundleFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "bothplates"
    static let home = URL(string: "bothplates://app/index.html")!

    private let root = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true).standardizedFileURL
    private var open: [ObjectIdentifier: URLSessionDataTask?] = [:]
    /// Streets behind a route map, from OpenFreeMap, which asks apps to say who they are. What has been fetched is kept, so a map seen before needs no signal.
    private lazy var streets: URLSession = {
        let setup = URLSessionConfiguration.default
        setup.urlCache = URLCache(memoryCapacity: 8 << 20, diskCapacity: 60 << 20)
        setup.timeoutIntervalForRequest = 15
        setup.httpAdditionalHeaders = ["User-Agent": "BothPlates/\(AppInfo.version) (iPhone app; +\(AppInfo.site))"]
        return URLSession(configuration: setup)
    }()

    /// What the page may load. If hostile code ever got in, this stops it loading more or sending the log anywhere.
    private static let policy = "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' bothplates:; worker-src bothplates: blob:; style-src 'unsafe-inline'; font-src bothplates:; img-src bothplates: data: blob:; media-src bothplates: blob:; connect-src bothplates: blob: data:; base-uri 'none'; form-action 'none'"

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let key = ObjectIdentifier(task)
        open[key] = .some(nil)
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        if path.hasPrefix("/barcode/") { product(String(path.dropFirst(9)), task, key); return }
        if path.hasPrefix("/tiles/") { street(String(path.dropFirst(7)), task, key); return }
        let file = root.appendingPathComponent(path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            answer(task, key, status: 404, type: "text/plain", data: Data()); return
        }
        answer(task, key, status: 200, type: Self.type(file.pathExtension), data: data)
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        if let running = open.removeValue(forKey: ObjectIdentifier(task)) { running?.cancel() }
    }

    /// Only the three kinds of file a map is made of: the list of what there is, squares of streets, and letters for the names.
    private static let street = /planet|planet\/[A-Za-z0-9_]+\/\d{1,2}\/\d{1,8}\/\d{1,8}\.pbf|fonts\/[A-Za-z ]+\/\d{1,5}-\d{1,5}\.pbf/

    private func street(_ file: String, _ task: WKURLSchemeTask, _ key: ObjectIdentifier) {
        guard file.wholeMatch(of: Self.street) != nil, let path = file.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed),
              let url = URL(string: "https://tiles.openfreemap.org/" + path) else {
            answer(task, key, status: 404, type: "text/plain", data: Data()); return
        }
        // The list names this week's squares, so it follows the server's own rules. If it can't be reached, the last one does.
        let list = file == "planet"
        let request = URLRequest(url: url, cachePolicy: list ? .useProtocolCachePolicy : .returnCacheDataElseLoad)
        let running = streets.dataTask(with: request) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                let status = (response as? HTTPURLResponse)?.statusCode
                let kept = list && status != 200 ? self?.streets.configuration.urlCache?.cachedResponse(for: request)?.data : nil
                let found = status == 200 ? data : kept
                self?.answer(task, key, status: found == nil ? 504 : 200, type: list ? "application/json" : "application/x-protobuf", data: found ?? Data())
            }
        }
        open[key] = running
        running.resume()
    }

    /// One product by its barcode, from Open Food Facts, which asks apps to say who they are. The number is all that is sent.
    private func product(_ code: String, _ task: WKURLSchemeTask, _ key: ObjectIdentifier) {
        let fields = "product_name,product_name_en,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutrition_data_per,nutriments"
        guard code.wholeMatch(of: /[0-9]{8,14}/) != nil, let url = URL(string: "https://world.openfoodfacts.org/api/v2/product/\(code).json?fields=\(fields)") else {
            answer(task, key, status: 400, type: "text/plain", data: Data()); return
        }
        let running = streets.dataTask(with: url) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                // 404 means they don't have it, which the page tells apart from no signal.
                let status = (response as? HTTPURLResponse)?.statusCode ?? 504
                self?.answer(task, key, status: status, type: "application/json", data: data ?? Data())
            }
        }
        open[key] = running
        running.resume()
    }

    /// A task that was stopped must not be answered: WebKit raises an exception.
    private func answer(_ task: WKURLSchemeTask, _ key: ObjectIdentifier, status: Int, type: String, data: Data) {
        guard open.removeValue(forKey: key) != nil, let url = task.request.url else { return }
        var headers = ["Content-Type": type, "Content-Length": String(data.count), "Cache-Control": "no-cache"]
        if type.hasPrefix("text/html") { headers["Content-Security-Policy"] = Self.policy }
        task.didReceive(HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    private static func type(_ ending: String) -> String {
        switch ending.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "json", "webmanifest": return "application/json"
        case "txt": return "text/plain; charset=utf-8"
        case "woff2": return "font/woff2"
        case "webp": return "image/webp"
        case "wasm": return "application/wasm"
        default: return UTType(filenameExtension: ending)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
