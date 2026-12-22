import UIKit
import WebKit

#if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
import GoogleMobileAds
import UserMessagingPlatform
#endif

@MainActor
final class NativeAdBridge: NSObject, WKScriptMessageHandlerWithReply {
    var onPrivacyChange: (() -> Void)?
    var onBannerChange: ((UIView?, CGFloat) -> Void)?
    var onBannerLabelChange: ((String) -> Void)?

    var supportsRewarded: Bool {
        #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
        return rewardedUnitID != nil
        #else
        return false
        #endif
    }

    var supportsBanner: Bool {
        #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
        return bannerUnitID != nil
        #else
        return false
        #endif
    }

    #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
    private weak var host: UIViewController?
    private let rewardedUnitID: String?
    private let bannerUnitID: String?
    private var consentUpdate: Task<Void, Never>?
    private var refreshedConsent = false
    private var consentStatusAvailable = false
    private var checkedConsentForm = false
    private var startedSDK = false
    private var showingPrivacyForm = false
    private var ad: RewardedAd?
    private var adReply: ((String) -> Void)?
    private var adRequestID: UUID?
    private var earnedReward = false
    private var wantsBanner = false
    private var bannerWidth: CGFloat = 0
    private var banner: BannerView?

    init?(host: UIViewController) {
        guard let appID = Bundle.main.object(forInfoDictionaryKey: "GADApplicationIdentifier") as? String,
              appID.range(of: #"^ca-app-pub-[0-9]{16}~[0-9]{10}$"#, options: .regularExpression) != nil else { return nil }
        let rewardedUnitID = Self.unitID(for: "MokeysRewardedAdUnitID")
        let bannerUnitID = Self.unitID(for: "MokeysBannerAdUnitID")
        guard rewardedUnitID != nil || bannerUnitID != nil else { return nil }
        self.host = host
        self.rewardedUnitID = rewardedUnitID
        self.bannerUnitID = bannerUnitID
        super.init()
    }

    private static func unitID(for key: String) -> String? {
        guard let unitID = Bundle.main.object(forInfoDictionaryKey: key) as? String,
              unitID.range(of: #"^ca-app-pub-[0-9]{16}/[0-9]{10}$"#, options: .regularExpression) != nil else { return nil }
        return unitID
    }
    #else
    init?(host: UIViewController) { return nil }
    #endif

    func refreshPrivacyStatus() {
        #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
        guard !refreshedConsent else { return }
        refreshedConsent = true
        consentUpdate = Task { [weak self] in
            do {
                try await ConsentInformation.shared.requestConsentInfoUpdate(with: RequestParameters())
            } catch {
                // The SDK can use a previous session's consent if the network request fails.
            }
            guard let self else { return }
            consentStatusAvailable = true
            onPrivacyChange?()
            loadBannerIfPermitted()
        }
        #endif
    }

    func setBannerWidth(_ width: CGFloat) {
        #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
        let wholeWidth = floor(width)
        guard wholeWidth != bannerWidth else { return }
        bannerWidth = wholeWidth
        removeBanner()
        loadBannerIfPermitted()
        #endif
    }

    func setBannerVisible(_ visible: Bool) {
        #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
        guard visible != wantsBanner else { return }
        wantsBanner = visible
        if visible {
            refreshPrivacyStatus()
            loadBannerIfPermitted()
        } else {
            removeBanner()
        }
        #endif
    }

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void
    ) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.securityOrigin.host == GameServer.origin.host,
              message.frameInfo.securityOrigin.port == Int(GameServer.port),
              let body = message.body as? [String: Any] else { return replyHandler("unavailable", nil) }

        #if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
        if message.name == "mokeysBanner" {
            guard supportsBanner, let visible = body["visible"] as? Bool else { return replyHandler("unavailable", nil) }
            if let label = body["label"] as? String, !label.isEmpty, label.count <= 64 {
                onBannerLabelChange?(label)
            }
            setBannerVisible(visible)
            return replyHandler("completed", nil)
        }

        if message.name == "mokeysAdPrivacy" {
            switch body["action"] as? String {
            case "status":
                let required = ConsentInformation.shared.privacyOptionsRequirementStatus == .required
                replyHandler(required ? "required" : "hidden", nil)
            case "show":
                showPrivacyChoices { replyHandler($0, nil) }
            default:
                replyHandler("unavailable", nil)
            }
            return
        }

        guard message.name == "mokeysReward", let placement = body["placement"] as? String,
              ["double-tips", "prep-cook"].contains(placement) else { return replyHandler("unavailable", nil) }
        requestReward { replyHandler($0, nil) }
        #else
        replyHandler("unavailable", nil)
        #endif
    }
}

#if canImport(GoogleMobileAds) && canImport(UserMessagingPlatform)
extension NativeAdBridge: FullScreenContentDelegate, BannerViewDelegate {
    private func requestReward(reply: @escaping (String) -> Void) {
        guard adReply == nil, !showingPrivacyForm else { return reply("busy") }
        guard let rewardedUnitID, let host, host.viewIfLoaded?.window != nil, host.presentedViewController == nil else {
            return reply("unavailable")
        }
        let requestID = UUID()
        adRequestID = requestID
        adReply = reply
        earnedReward = false
        refreshPrivacyStatus()

        Task { [weak self] in
            try? await Task.sleep(nanoseconds: 30_000_000_000)
            guard let self, adRequestID == requestID, ad == nil else { return }
            finishAd("unavailable")
        }

        Task { [weak self] in
            guard let self else { return reply("unavailable") }
            await consentUpdate?.value
            guard adRequestID == requestID else { return }
            do {
                if !checkedConsentForm {
                    try await ConsentForm.loadAndPresentIfRequired(from: host)
                    checkedConsentForm = true
                    onPrivacyChange?()
                }
                guard adRequestID == requestID else { return }
                guard startSDKIfPermitted() else { return finishAd("unavailable") }

                let ad = try await RewardedAd.load(with: rewardedUnitID, request: makeAdRequest())
                guard adRequestID == requestID else { return }
                guard host.viewIfLoaded?.window != nil, host.presentedViewController == nil else {
                    return finishAd("unavailable")
                }
                self.ad = ad
                ad.fullScreenContentDelegate = self
                ad.present(from: host) { [weak self] in self?.earnedReward = true }
            } catch {
                if adRequestID == requestID { finishAd("unavailable") }
            }
        }
    }

    private func showPrivacyChoices(reply: @escaping (String) -> Void) {
        guard adReply == nil, !showingPrivacyForm, let host,
              ConsentInformation.shared.privacyOptionsRequirementStatus == .required else { return reply("unavailable") }
        showingPrivacyForm = true
        removeBanner()
        Task {
            defer {
                showingPrivacyForm = false
                onPrivacyChange?()
                loadBannerIfPermitted()
            }
            do {
                if checkedConsentForm {
                    try await ConsentForm.presentPrivacyOptionsForm(from: host)
                } else {
                    try await ConsentForm.loadAndPresentIfRequired(from: host)
                    checkedConsentForm = true
                }
                reply("completed")
            } catch {
                reply("unavailable")
            }
        }
    }

    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) {
        finishAd(earnedReward ? "completed" : "skipped")
    }

    func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) {
        finishAd("unavailable")
    }

    private func finishAd(_ status: String) {
        let reply = adReply
        adReply = nil
        adRequestID = nil
        ad = nil
        earnedReward = false
        reply?(status)
        loadBannerIfPermitted()
    }

    private func startSDKIfPermitted() -> Bool {
        guard ConsentInformation.shared.canRequestAds else { return false }
        if !startedSDK {
            MobileAds.shared.start()
            startedSDK = true
        }
        return true
    }

    private func makeAdRequest() -> Request {
        let request = Request()
        let extras = Extras()
        extras.additionalParameters = ["npa": "1"]
        request.register(extras)
        return request
    }

    private func loadBannerIfPermitted() {
        guard wantsBanner, banner == nil, bannerWidth >= 320, consentStatusAvailable,
              adReply == nil, !showingPrivacyForm, let bannerUnitID, let host,
              host.viewIfLoaded?.window != nil, startSDKIfPermitted() else { return }

        let adSize = currentOrientationAnchoredAdaptiveBanner(width: bannerWidth)
        let banner = BannerView(adSize: adSize)
        banner.adUnitID = bannerUnitID
        banner.delegate = self
        banner.rootViewController = host
        self.banner = banner
        banner.load(makeAdRequest())
    }

    private func removeBanner() {
        guard let banner else { return }
        banner.delegate = nil
        self.banner = nil
        onBannerChange?(nil, 0)
    }

    func bannerViewDidReceiveAd(_ bannerView: BannerView) {
        guard wantsBanner, banner === bannerView else { return }
        onBannerChange?(bannerView, bannerView.adSize.size.height)
    }
}
#endif
