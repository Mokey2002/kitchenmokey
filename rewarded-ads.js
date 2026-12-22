const offers = Object.freeze({
  'double-tips': { key: 'ad.offer.tips', text: 'Double your tips from this shift.' },
  'prep-cook': { key: 'ad.offer.prep', text: 'Bring in a prep cook for your next shift.' },
});

const resultStatuses = new Set(['completed', 'skipped', 'unavailable', 'busy']);
const adTimeoutMs = 180_000;
let googleAds;

function dialogElement(tag, className, content) {
  const element = document.createElement(tag);
  element.className = `reward-dialog__${className}`;
  if (content) element.textContent = content;
  return element;
}

function showDemo(placement, translate) {
  function labelFor(key, fallback, args) {
    const label = translate?.(key, args);
    return typeof label === 'string' && label && label !== key ? label : fallback;
  }

  function countdownLabel(count) {
    const key = count === 1 ? 'ad.countdownOne' : 'ad.countdown';
    return labelFor(key, `Ready in ${count} ${count === 1 ? 'second' : 'seconds'}`, { count });
  }

  return new Promise((resolve, reject) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'reward-dialog';
    dialog.setAttribute('aria-labelledby', 'reward-demo-title');
    dialog.setAttribute('aria-describedby', 'reward-demo-copy');

    const offer = offers[placement];
    let seconds = 3;
    const label = dialogElement('p', 'label', labelFor('ad.demo', 'Demo ad'));
    const title = dialogElement('h2', 'title', labelFor('ad.title', 'Your reward is almost ready'));
    const copy = dialogElement('p', 'copy', labelFor(offer.key, offer.text));
    const countdown = dialogElement('p', 'countdown', countdownLabel(seconds));
    const actions = dialogElement('div', 'actions');
    const skip = dialogElement('button', 'skip', labelFor('ad.skip', 'Skip'));
    const claim = dialogElement('button', 'claim', labelFor('ad.claim', 'Claim demo reward'));

    title.id = 'reward-demo-title';
    copy.id = 'reward-demo-copy';
    countdown.setAttribute('role', 'status');
    skip.type = 'button';
    skip.autofocus = true;
    claim.type = 'button';
    claim.disabled = true;
    actions.append(skip, claim);
    dialog.append(label, title, copy, countdown, actions);

    let timer;
    dialog.addEventListener('close', () => {
      clearInterval(timer);
      dialog.remove();
      resolve(dialog.returnValue === 'completed');
    }, { once: true });
    skip.addEventListener('click', () => dialog.close('skipped'));
    claim.addEventListener('click', () => dialog.close('completed'));

    document.body.append(dialog);
    try {
      dialog.showModal();
      timer = setInterval(() => {
        seconds -= 1;
        if (seconds > 0) {
          countdown.textContent = countdownLabel(seconds);
          return;
        }
        clearInterval(timer);
        countdown.textContent = labelFor('ad.ready', 'Reward ready');
        claim.disabled = false;
      }, 1000);
    } catch (error) {
      dialog.remove();
      reject(error);
    }
  });
}

function configureGoogle(publisherId) {
  if (!/^ca-pub-\d{16}$/.test(publisherId)) return null;
  if (googleAds) return googleAds.publisherId === publisherId ? googleAds : null;

  const provider = {
    publisherId,
    ready: false,
    busy: false,
    push(config) { window.adsbygoogle.push(config); },
  };
  googleAds = provider;

  try {
    window.adsbygoogle ??= [];
    const script = document.createElement('script');
    script.async = true;
    script.dataset.adClient = publisherId;
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    script.addEventListener('error', () => {
      provider.ready = false;
    }, { once: true });
    provider.push({
      preloadAdBreaks: 'on',
      sound: 'off',
      onReady() {
        provider.ready = true;
      },
    });
    document.head.append(script);
  } catch {
    googleAds = undefined;
    return null;
  }

  return provider;
}

function requestGoogleReward(provider, placement) {
  if (!provider.ready) return 'unavailable';
  if (provider.busy) return 'busy';

  return new Promise((resolve) => {
    let done = false;
    let showRequested = false;
    let viewed = false;
    let dismissed = false;
    provider.busy = true;
    const timer = setTimeout(() => finish('unavailable'), adTimeoutMs);

    function finish(status) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      provider.busy = false;
      resolve(status);
    }

    try {
      provider.push({
        type: 'reward',
        name: placement,
        beforeReward(showAd) {
          if (done || showRequested) return;
          showRequested = true;
          try {
            showAd();
          } catch {
            finish('unavailable');
          }
        },
        adViewed() { viewed = true; },
        adDismissed() { dismissed = true; },
        adBreakDone(placementInfo) {
          const breakStatus = placementInfo?.breakStatus;
          if (dismissed || breakStatus === 'dismissed') {
            finish('skipped');
          } else if (showRequested && (breakStatus === 'viewed' || (!breakStatus && viewed))) {
            finish('completed');
          } else {
            finish('unavailable');
          }
        },
      });
    } catch {
      finish('unavailable');
    }
  });
}

async function requestNative(handler, payload) {
  if (!handler) return 'unavailable';

  let response;
  try {
    response = handler.postMessage(payload);
  } catch {
    return 'unavailable';
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('unavailable'), adTimeoutMs);
    Promise.resolve(response).then(resolve, () => resolve('unavailable'))
      .finally(() => clearTimeout(timer));
  });
}

export function createRewardedAds({
  publisherId = globalThis.document?.querySelector('meta[name="adsense-publisher"]')?.content,
  demo = !publisherId,
  translate,
  onDemo = (placement) => showDemo(placement, translate),
} = {}) {
  const nativeMode = globalThis.window?.mokeysNativeAdsMode;
  const nativeHandler = globalThis.window?.webkit?.messageHandlers?.mokeysReward;
  const privacyHandler = globalThis.window?.webkit?.messageHandlers?.mokeysAdPrivacy;
  let mode = 'unavailable';
  let show = () => 'unavailable';

  if (nativeHandler) {
    mode = 'live';
    show = (placement) => requestNative(nativeHandler, { placement });
  } else if (nativeMode === 'demo' || (!nativeMode && demo)) {
    mode = 'demo';
    show = async (placement) => await onDemo(placement) === true ? 'completed' : 'skipped';
  } else if (!nativeMode) {
    const provider = configureGoogle(publisherId);
    if (provider) {
      mode = 'live';
      show = (placement) => requestGoogleReward(provider, placement);
    }
  }

  let active = false;
  return {
    mode,
    async needsPrivacyChoices() {
      return await requestNative(privacyHandler, { action: 'status' }) === 'required';
    },
    async showPrivacyChoices() {
      const status = await requestNative(privacyHandler, { action: 'show' });
      return { status: status === 'completed' ? 'completed' : 'unavailable' };
    },
    async request(placement) {
      if (!Object.hasOwn(offers, placement)) return { status: 'unavailable' };
      if (active) return { status: 'busy' };
      active = true;
      try {
        const status = await show(placement);
        return { status: resultStatuses.has(status) ? status : 'unavailable' };
      } catch {
        return { status: 'unavailable' };
      } finally {
        active = false;
      }
    },
  };
}
