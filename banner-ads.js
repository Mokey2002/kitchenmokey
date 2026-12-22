const adScriptUrl = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const demoCopy = {
  'ad.bannerLabel': 'Advertisement',
  'ad.bannerDemoTitle': 'Demo banner',
  'ad.bannerDemoBody': 'A live ad will appear here when connected.',
};

function demoBanner(container, translate) {
  const label = document.createElement('span');
  const content = document.createElement('div');
  const title = document.createElement('strong');
  const copy = document.createElement('span');

  label.className = 'ad-banner__label';
  label.setAttribute('aria-hidden', 'true');
  content.className = 'ad-banner__content';
  title.className = 'ad-banner__title';
  copy.className = 'ad-banner__copy';

  content.append(title, copy);
  container.append(label, content);

  return {
    mode: 'demo',
    update(visible) {
      container.hidden = !visible;
      if (!visible) return;

      const bannerLabel = translate('ad.bannerLabel');
      const bannerTitle = translate('ad.bannerDemoTitle');
      const bannerCopy = translate('ad.bannerDemoBody');
      container.setAttribute('aria-label', bannerLabel);
      if (label.textContent !== bannerLabel) label.textContent = bannerLabel;
      if (title.textContent !== bannerTitle) title.textContent = bannerTitle;
      if (copy.textContent !== bannerCopy) copy.textContent = bannerCopy;
    },
  };
}

function nativeBanner(handler, translate) {
  let lastVisibility;
  let lastLabel;

  return {
    mode: 'live',
    update(visible) {
      const nextVisibility = Boolean(visible);
      const label = translate('ad.bannerLabel');
      if (nextVisibility === lastVisibility && label === lastLabel) return;
      lastVisibility = nextVisibility;
      lastLabel = label;
      try {
        Promise.resolve(handler.postMessage({ visible: nextVisibility, label })).catch(() => {});
      } catch {
        // The native view may have closed before this message could be delivered.
      }
    },
  };
}

function displayAdScript(publisherId) {
  const existing = document.querySelector(`script[src^="${adScriptUrl}"]`);
  if (existing) return existing;

  const script = document.createElement('script');
  script.src = `${adScriptUrl}?client=${publisherId}`;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.adClient = publisherId;
  document.head.append(script);
  return script;
}

function webBanner(container, publisherId, slotId) {
  const slot = document.createElement('ins');
  slot.className = 'adsbygoogle ad-banner__live';
  slot.style.display = 'block';
  slot.dataset.adClient = publisherId;
  slot.dataset.adSlot = slotId;
  slot.dataset.adFormat = 'horizontal';
  slot.dataset.fullWidthResponsive = 'true';
  container.append(slot);

  let requested = false;
  let failed = false;
  let timer;
  let observer;

  function fail() {
    failed = true;
    container.hidden = true;
    clearTimeout(timer);
    observer?.disconnect();
  }

  function requestAd() {
    if (container.hidden || requested || failed) return;
    requested = true;

    try {
      observer = new MutationObserver(() => {
        if (slot.dataset.adStatus === 'unfilled') fail();
        if (slot.dataset.adStatus === 'filled') {
          clearTimeout(timer);
          observer.disconnect();
        }
      });
      observer.observe(slot, { attributes: true, attributeFilter: ['data-ad-status'] });
      timer = setTimeout(fail, 20_000);
      displayAdScript(publisherId).addEventListener('error', fail, { once: true });
      window.adsbygoogle ??= [];
      window.adsbygoogle.push({});
    } catch {
      fail();
    }
  }

  return {
    mode: 'live',
    update(visible) {
      container.hidden = failed || !visible;
      if (visible && !requested) requestAnimationFrame(requestAd);
    },
  };
}

export function createBannerAd(container, { translate = (key) => demoCopy[key] } = {}) {
  container.hidden = true;
  container.setAttribute('aria-label', translate('ad.bannerLabel'));

  const nativeMode = window.mokeysNativeAdsMode;
  const handler = window.webkit?.messageHandlers?.mokeysBanner;
  if (nativeMode === 'demo') return demoBanner(container, translate);
  if (handler) return nativeBanner(handler, translate);

  if (!nativeMode) {
    const publisherId = document.querySelector('meta[name="adsense-publisher"]')?.content.trim();
    const slotId = document.querySelector('meta[name="adsense-banner-slot"]')?.content.trim();
    if (!publisherId) return demoBanner(container, translate);
    if (/^ca-pub-\d{16}$/.test(publisherId) && /^\d+$/.test(slotId)) {
      return webBanner(container, publisherId, slotId);
    }
  }

  return { mode: 'unavailable', update() {} };
}
