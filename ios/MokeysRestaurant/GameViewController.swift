import UIKit
import WebKit

final class GameViewController: UIViewController, WKNavigationDelegate {
    private let paper = UIColor(red: 250 / 255, green: 246 / 255, blue: 235 / 255, alpha: 1)
    private let spinner = UIActivityIndicatorView(style: .large)
    private let errorLabel = UILabel()
    private let bannerRegion = UIView()
    private let bannerLabel = UILabel()
    private var server: GameServer?
    private var webView: WKWebView!
    private var ads: NativeAdBridge?
    private var bannerView: UIView?
    private var bannerHeight: NSLayoutConstraint!
    private var webBottom: NSLayoutConstraint!
    private var webBottomWithBanner: NSLayoutConstraint!

    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = paper

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        let content = config.userContentController

        ads = NativeAdBridge(host: self)
        let mode = ads == nil ? "demo" : "live"
        let preferredLanguages = Bundle.main.preferredLocalizations + Locale.preferredLanguages
        let languageJSON = (try? JSONEncoder().encode(preferredLanguages))
            .flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
        content.addUserScript(WKUserScript(
            source: """
            window.mokeysNativeAdsMode = '\(mode)';
            window.mokeysPreferredLanguages = \(languageJSON);
            """,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
        if let ads {
            if ads.supportsRewarded {
                content.addScriptMessageHandler(ads, contentWorld: .page, name: "mokeysReward")
            }
            if ads.supportsBanner {
                content.addScriptMessageHandler(ads, contentWorld: .page, name: "mokeysBanner")
                ads.onBannerChange = { [weak self] banner, height in self?.showBanner(banner, height: height) }
                ads.onBannerLabelChange = { [weak self] label in self?.bannerLabel.text = label }
            }
            content.addScriptMessageHandler(ads, contentWorld: .page, name: "mokeysAdPrivacy")
            ads.onPrivacyChange = { [weak self] in
                self?.webView.evaluateJavaScript("window.dispatchEvent(new Event('mokeys:native-privacy-change'));")
            }
        }

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = paper
        webView.scrollView.backgroundColor = paper
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.keyboardDismissMode = .onDrag
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        webBottom = webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        webBottomWithBanner = webView.bottomAnchor.constraint(equalTo: bannerRegion.topAnchor)
        configureBannerRegion()

        spinner.isAccessibilityElement = true
        spinner.accessibilityLabel = NSLocalizedString("game.loading", value: "Opening the restaurant…", comment: "Game startup indicator")
        spinner.startAnimating()
        spinner.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(spinner)

        errorLabel.numberOfLines = 0
        errorLabel.textAlignment = .center
        errorLabel.textColor = .label
        errorLabel.font = .preferredFont(forTextStyle: .headline)
        errorLabel.adjustsFontForContentSizeCategory = true
        errorLabel.isHidden = true
        errorLabel.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(errorLabel)

        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webBottom,
            spinner.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            errorLabel.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 24),
            errorLabel.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -24),
            errorLabel.centerYAnchor.constraint(equalTo: view.centerYAnchor)
        ])

        do {
            server = try GameServer()
            server?.start(ready: { [weak self] in
                guard let self, self.webView.url == nil else { return }
                self.errorLabel.isHidden = true
                self.spinner.startAnimating()
                self.webView.load(URLRequest(url: GameServer.origin))
            }, failed: { [weak self] error in self?.showLoadError(error, stage: "Listener") })
        } catch {
            showLoadError(error, stage: "Setup")
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        ads?.refreshPrivacyStatus()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        ads?.setBannerWidth(view.safeAreaLayoutGuide.layoutFrame.width)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.scheme == "http", url.host == GameServer.origin.host, url.port == Int(GameServer.port) {
            decisionHandler(.allow)
            return
        }

        if action.navigationType == .linkActivated, url.scheme == "https" {
            UIApplication.shared.open(url)
        }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        spinner.stopAnimating()
        errorLabel.isHidden = true
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor response: WKNavigationResponse,
        decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
    ) {
        if response.isForMainFrame, let http = response.response as? HTTPURLResponse, http.statusCode >= 400 {
            showLoadError(NSError(domain: "HTTP", code: http.statusCode), stage: "Game files")
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        ads?.setBannerVisible(false)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        reportNavigationError(error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        reportNavigationError(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ads?.setBannerVisible(false)
        webView.reload()
    }

    private func configureBannerRegion() {
        bannerLabel.font = .preferredFont(forTextStyle: .caption2)
        bannerLabel.adjustsFontForContentSizeCategory = true
        bannerLabel.textColor = .darkGray
        bannerLabel.text = NSLocalizedString("ads.bannerLabel", value: "Advertisement", comment: "Label above the banner ad")
        bannerLabel.translatesAutoresizingMaskIntoConstraints = false
        bannerRegion.addSubview(bannerLabel)
        bannerRegion.isHidden = true
        bannerRegion.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(bannerRegion)

        bannerHeight = bannerRegion.heightAnchor.constraint(equalToConstant: 0)
        NSLayoutConstraint.activate([
            bannerHeight,
            bannerRegion.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bannerRegion.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bannerRegion.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            bannerLabel.topAnchor.constraint(equalTo: bannerRegion.topAnchor, constant: 1),
            bannerLabel.centerXAnchor.constraint(equalTo: bannerRegion.centerXAnchor)
        ])
    }

    private func showBanner(_ banner: UIView?, height: CGFloat) {
        guard banner !== bannerView else { return }
        bannerView?.removeFromSuperview()
        bannerView = banner
        if let banner {
            banner.translatesAutoresizingMaskIntoConstraints = false
            bannerRegion.addSubview(banner)
            NSLayoutConstraint.activate([
                banner.centerXAnchor.constraint(equalTo: view.safeAreaLayoutGuide.centerXAnchor),
                banner.bottomAnchor.constraint(equalTo: bannerRegion.bottomAnchor)
            ])
            bannerHeight.constant = height + bannerLabel.intrinsicContentSize.height + 4
            webBottom.isActive = false
            webBottomWithBanner.isActive = true
            bannerRegion.isHidden = false
        } else {
            bannerRegion.isHidden = true
            webBottomWithBanner.isActive = false
            webBottom.isActive = true
            bannerHeight.constant = 0
        }
    }

    private func reportNavigationError(_ error: Error) {
        let issue = error as NSError
        guard issue.domain != NSURLErrorDomain || issue.code != NSURLErrorCancelled else { return }
        showLoadError(issue, stage: "WebKit")
    }

    private func showLoadError(_ error: Error, stage: String) {
        let issue = error as NSError
        let message = NSLocalizedString(
            "game.loadError",
            value: "The restaurant couldn’t open. Close the app and try again.",
            comment: "Game startup failure"
        )
        let detail = "\(stage) · \(issue.domain) \(issue.code)"
        NSLog("Mokeys Restaurant launch error: %@", detail)
        ads?.setBannerVisible(false)
        spinner.stopAnimating()
        errorLabel.text = "\(message)\n\n\(detail)"
        errorLabel.isHidden = false
    }
}
