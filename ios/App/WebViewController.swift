import UIKit
import WebKit

/// One full screen page. BothPlates draws everything; this owns the page and answers it.
final class WebViewController: UIViewController {
    private(set) var web: WKWebView!
    private let cover = UIImageView(image: UIImage(named: "LaunchMark"))
    private lazy var bridge = Bridge(host: self)
    private let files = BundleFiles()

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }
    override var prefersHomeIndicatorAutoHidden: Bool { false }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .gym

        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(files, forURLScheme: BundleFiles.scheme)
        setup.allowsInlineMediaPlayback = true
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.websiteDataStore = .default()
        setup.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "bothplates")
        setup.userContentController.addUserScript(WKUserScript(source: Self.shim(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        for script in Samples.scripts() { setup.userContentController.addUserScript(script) }
        #endif

        web = WKWebView(frame: view.bounds, configuration: setup)
        web.translatesAutoresizingMaskIntoConstraints = false
        web.isOpaque = false
        web.backgroundColor = .gym
        web.scrollView.backgroundColor = .gym
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        web.alpha = 0
        web.accessibilityIdentifier = "page"
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        cover.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(cover)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor), web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            cover.centerXAnchor.constraint(equalTo: view.centerXAnchor), cover.centerYAnchor.constraint(equalTo: view.centerYAnchor)
        ])
        bridge.web = web
    }

    /// The page is laid out once, so it waits until the size of the notch and the home bar are known.
    override func viewIsAppearing(_ animated: Bool) {
        super.viewIsAppearing(animated)
        if web.url == nil { web.load(URLRequest(url: BundleFiles.home)) }
    }

    private static func shim() -> String {
        let source = try! String(contentsOf: Bundle.main.url(forResource: "Shim", withExtension: "js")!, encoding: .utf8)
        return source.replacingOccurrences(of: "__BP_INFO__", with: AppInfo.forPage)
    }

    private func reveal() {
        guard web.alpha == 0 else { return }
        UIView.animate(withDuration: 0.22) { self.web.alpha = 1; self.cover.alpha = 0 } completion: { _ in self.cover.removeFromSuperview() }
    }
}

extension WebViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { reveal() }

    /// Only BothPlates itself opens in here. A web address goes to Safari, an email to Mail, and a helpline number to Phone or Messages.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.scheme == BundleFiles.scheme || url.absoluteString == "about:blank" { return decisionHandler(.allow) }
        if ["https", "http", "mailto", "tel", "sms"].contains(url.scheme ?? ""), action.navigationType == .linkActivated || url.scheme == "mailto" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    /// iOS can throw the page away when memory is short. The log is saved as it is typed, so loading again carries on from the same set.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

extension WebViewController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, ["https", "http"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        top.present(box, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        box.addAction(UIAlertAction(title: "Continue", style: .default) { _ in completionHandler(true) })
        top.present(box, animated: true)
    }

    /// 360 scans film inside the page. iOS still asks the person once for the camera itself.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        decisionHandler(type == .camera && origin.protocol == BundleFiles.scheme ? .grant : .deny)
    }
}

extension UIViewController {
    var top: UIViewController { presentedViewController?.top ?? self }
}
