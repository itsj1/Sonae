import UIKit
import WebKit

/// Affiche l'interface Sonae (la PWA) et fait le lien avec l'iPhone :
/// l'interface envoie ses commandes via window.webkit.messageHandlers.sonae.postMessage(...).
final class WebViewController: UIViewController, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    // Toujours à la verticale sur iPhone.
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        UIDevice.current.userInterfaceIdiom == .phone ? .portrait : .all
    }
    override var preferredInterfaceOrientationForPresentation: UIInterfaceOrientation { .portrait }

    private var webView: WKWebView!
    private let player = NativePlayer()
    private let systemVolume = SystemVolume()
    private let network = NetworkWatch()
    private let startURL: URL = {
        let value = Bundle.main.object(forInfoDictionaryKey: "SonaeURL") as? String ?? "https://itsj1.github.io/Sonae/"
        return URL(string: value)!
    }()

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        let controller = WKUserContentController()
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "sonae")
        config.userContentController = controller

        webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = Theme.background
        webView.scrollView.backgroundColor = Theme.background
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsBackForwardNavigationGestures = true
        webView.navigationDelegate = self
        webView.uiDelegate = self
        if #available(iOS 16.4, *) { webView.isInspectable = true }
        view = webView

        player.onEvent = { [weak self] event in self?.send(event) }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        systemVolume.attach(to: view)
        network.onChange = { [weak self] in
            self?.player.networkChanged()
            self?.send(["type": "network"])
        }
        network.start()
        systemVolume.onChange = { [weak self] value in self?.send(["type": "sysvolume", "value": value]) }
        webView.load(URLRequest(url: startURL))
    }

    // MARK: - Pont JavaScript → iPhone

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void
    ) {
        guard let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else {
            replyHandler(nil, "Commande invalide")
            return
        }
        let items = { (body["items"] as? [[String: Any]] ?? []).compactMap(NativePlayer.Item.init) }
        let number = { (key: String) in (body[key] as? NSNumber)?.doubleValue ?? 0 }

        switch cmd {
        case "innertube":
            let endpoint = body["endpoint"] as? String ?? ""
            let payload = (body["body"] as? String ?? "{}").data(using: .utf8) ?? Data()
            Task {
                do {
                    let data = try await InnerTube.post(endpoint, body: payload, headers: ["X-YouTube-Client-Name": "67"])
                    let text = String(data: data, encoding: .utf8) ?? "{}"
                    await MainActor.run { replyHandler(text, nil) }
                } catch {
                    await MainActor.run { replyHandler(nil, error.localizedDescription) }
                }
            }
            return
        case "load":
            player.load(items: items(), index: Int(number("index")), start: number("start"),
                        play: body["play"] as? Bool ?? true, repeatMode: body["repeat"] as? String ?? "off")
        case "updateQueue":
            player.update(items: items(), index: Int(number("index")))
        case "play": player.play()
        case "pause": player.pause()
        case "seek": player.seek(number("time"))
        case "next": player.next()
        case "prev": player.previous()
        case "repeat": player.setRepeat(body["mode"] as? String ?? "off")
        case "volume": player.setVolume(Float(number("value")))
        case "sysVolumeGet":
            replyHandler(systemVolume.current, nil)
            return
        case "sysVolumeSet": systemVolume.set(Float(number("value")))
        case "signing":
            replyHandler(Signing.info(), nil)
            return
        case "share":
            shareFile(name: body["name"] as? String ?? "sonae.json", text: body["text"] as? String ?? "", reply: replyHandler)
            return
        default:
            replyHandler(nil, "Commande inconnue : \(cmd)")
            return
        }
        replyHandler(true, nil)
    }

    /// iPhone → interface : window.__sonaeEvent({...}).
    /// Feuille de partage iOS (Enregistrer dans Fichiers, AirDrop, Messages…) pour un fichier texte.
    private func shareFile(name: String, text: String, reply: @escaping (Any?, String?) -> Void) {
        let safeName = name.replacingOccurrences(of: "/", with: "-")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(safeName)
        do {
            try text.data(using: .utf8)?.write(to: url, options: .atomic)
        } catch {
            return reply(nil, error.localizedDescription)
        }
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
        sheet.popoverPresentationController?.permittedArrowDirections = []
        sheet.completionWithItemsHandler = { _, completed, _, _ in
            try? FileManager.default.removeItem(at: url)
            reply(completed, nil)
        }
        present(sheet, animated: true)
    }

    private func send(_ event: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: event),
              let json = String(data: data, encoding: .utf8) else { return }
        webView.evaluateJavaScript("window.__sonaeEvent && window.__sonaeEvent(\(json))", completionHandler: nil)
    }

    // MARK: - Navigation

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // Les liens vers d'autres sites (partage, GitHub…) s'ouvrent dans Safari.
        if navigationAction.targetFrame?.isMainFrame ?? true,
           let url = navigationAction.request.url,
           let host = url.host, host != startURL.host,
           url.scheme == "http" || url.scheme == "https" {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { showOffline(error) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { showOffline(error) }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    // Boîtes de dialogue de la page (confirm / prompt : nom de playlist, suppression…).
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Annuler", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        alert.addTextField { $0.text = defaultText }
        alert.addAction(UIAlertAction(title: "Annuler", style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(alert.textFields?.first?.text) })
        present(alert, animated: true)
    }

    private func showOffline(_ error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        let alert = UIAlertController(title: "Connexion impossible", message: "Vérifiez votre connexion Internet.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Réessayer", style: .default) { [weak self] _ in
            guard let self else { return }
            self.webView.load(URLRequest(url: self.startURL))
        })
        present(alert, animated: true)
    }
}
