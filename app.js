import { createGame, DECOR_LEVELS, INGREDIENTS, RECIPES, REWARD_TYPES, UPGRADES } from './game.js';
import { createRewardedAds } from './rewarded-ads.js';
import { createBannerAd } from './banner-ads.js';
import { direction, getLocale, matchLocale, number, setLocale, t } from './i18n.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const icon = (name, extra = '') => `<svg class="icon ${extra}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const seconds = (ms) => Math.max(0, Math.ceil(ms / 1000));
const clock = (ms) => t('format.elapsed', { minutes: Math.floor(seconds(ms) / 60), seconds: number(seconds(ms) % 60, true) });
const duration = (ms) => t('format.seconds', { count: seconds(ms) });
const ratio = (first, second) => t('format.ratio', { first, second });
const coin = (value) => `<span class="price">${icon('coin')}<bdi>${number(value)}</bdi></span>`;
const disabled = (value) => value ? ' disabled' : '';
const recipes = Object.fromEntries(RECIPES.map((recipe) => [recipe.id, recipe]));
const ingredients = Object.fromEntries(INGREDIENTS.map((ingredient) => [ingredient.id, ingredient]));
const recipeName = (id) => t(`recipe.${id}.name`);
const ingredientName = (id) => t(`ingredient.${id}`);
const upgradeName = (id) => t(`upgrade.${id}.name`);
const decorName = (level) => t(`decor.${level}.name`);
const attribute = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const saveKey = 'mokeys-restaurant-v1';
const soundKey = 'mokeys-restaurant-sound';
const localeKey = 'mokeys-restaurant-language';
const preferredLanguages = [...(window.mokeysPreferredLanguages ?? []), ...(navigator.languages ?? [navigator.language])];
setLocale(matchLocale(read(localeKey)) ?? preferredLanguages.map(matchLocale).find(Boolean));
const ad = createRewardedAds({ translate: t });
const banner = createBannerAd($('#ad-banner'), { translate: t });
const pages = { kitchen: 'nav.kitchen', upgrades: 'nav.upgrades', recipes: 'nav.recipes' };
const painted = new WeakMap();
const hero = $('#restaurant-hero');
const canvasContainer = $('#restaurant-scene');
const help = $('#help-dialog');

let soundOn = read(soundKey) === true;
let audio;
let view = Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'kitchen';
let scene;
let state;
let rewardPending = false;
let toastTimeout;
let previousMessage = '';
let lastServed = 0;
let lastReady = 0;

const game = createGame({
  save: read(saveKey),
  onChange(next, save) {
    if (save) write(saveKey, save);
    const phaseChanged = state && state.phase !== next.phase;
    if (next.message && next.message !== previousMessage && next.phase === 'active') {
      announce(messageText(next));
    }
    previousMessage = next.message;
    const served = next.shift?.served ?? 0;
    const hot = next.shift?.stations.filter((station) => station.status === 'ready').length ?? 0;
    if (served > lastServed) play('serve');
    else if (hot > lastReady) play('ready');
    state = next;
    if (phaseChanged && next.phase === 'summary') {
      play('closing');
      if (view !== 'kitchen') setView('kitchen');
    }
    lastServed = served;
    lastReady = hot;
    render();
  },
});

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function messageText({ message, messageDetails }) {
  if (!messageDetails) return message;
  const { recipeId, upgradeId, decorLevel, ingredientId, ...args } = messageDetails.args;
  if (recipeId) args.recipe = recipeName(recipeId);
  if (ingredientId) args.ingredient = ingredientName(ingredientId);
  if (upgradeId) args.upgrade = upgradeName(upgradeId);
  if (decorLevel !== undefined) args.renovation = decorName(decorLevel);
  return t(messageDetails.key, args);
}

function renderLocale() {
  document.documentElement.lang = getLocale();
  document.documentElement.dir = direction();
  document.title = t('app.title');
  $('#language-select').value = getLocale();
  for (const element of $$('[data-i18n]')) text(element, t(element.dataset.i18n));
  for (const element of $$('[data-i18n-label]')) element.setAttribute('aria-label', t(element.dataset.i18nLabel));
  for (const element of $$('[data-i18n-content]')) element.setAttribute('content', t(element.dataset.i18nContent));
  text($('#page-name'), t(pages[view]));
  renderSound();
}

function put(element, markup) {
  if (painted.get(element) === markup) return;
  const focused = element.contains(document.activeElement) ? document.activeElement : null;
  const attributes = focused ? [...focused.attributes].filter(({ name }) => name.startsWith('data-')) : [];
  const selector = attributes.map(({ name, value }) => `[${name}="${CSS.escape(value)}"]`).join('');
  element.innerHTML = markup;
  painted.set(element, markup);
  if (selector) $(selector, element)?.focus({ preventScroll: true });
}

function text(element, value) {
  if (element.textContent !== String(value)) element.textContent = value;
}

function announce(message) {
  const toast = $('#toast');
  text(toast, message);
  toast.classList.add('is-visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 2100);
}

function play(cue) {
  if (!soundOn) return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    audio ??= new Context();
    void audio.resume().catch(() => {});
    const tones = { serve: [523, 659, 784], ready: [660, 880], closing: [440, 554, 659], tap: [390] };
    tones[cue].forEach((frequency, index) => {
      const when = audio.currentTime + index * .075;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, when);
      gain.gain.exponentialRampToValueAtTime(.085, when + .016);
      gain.gain.exponentialRampToValueAtTime(.0001, when + .115);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(when);
      oscillator.stop(when + .12);
    });
  } catch {}
}

function dishArt(recipe) {
  return `<span class="dish-illustration" data-dish="${recipe.id}" aria-hidden="true">${recipe.id === 'steak' ? `<span class="dish-emoji">${recipe.icon}</span>` : ''}</span>`;
}

function currentPrice(recipe) {
  return recipe.price + state.platePriceBonus;
}

function setView(page, updateHash = true) {
  if (!Object.hasOwn(pages, page)) return;
  const changed = page !== view;
  view = page;
  for (const section of $$('[data-page]')) section.hidden = section.dataset.page !== page;
  for (const button of $$('.navigation [data-view]')) {
    if (button.dataset.view === page) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  text($('#page-name'), t(pages[page]));
  if (updateHash && location.hash !== '#' + page) history.replaceState(null, '', '#' + page);
  if (changed) window.scrollTo({ top: 0, behavior: 'instant' });
  if (state) render();
}

function renderHero() {
  const { phase, shift, summary } = state;
  hero.dataset.phase = phase;
  hero.dataset.decor = state.upgrades.decor;
  text($('#scene-caption'), decorName(state.upgrades.decor));
  text($('#opening-status'), t(state.pendingPerk ? 'prep.booked' : state.day === 1 ? 'hero.beforeOpen' : 'hero.ready'));
  $('#opening-hero').hidden = phase !== 'ready';
  $('#active-hero').hidden = phase !== 'active';
  $('#closing-hero').hidden = phase !== 'summary';
  $('#opening-hero [data-action="start"]').disabled = rewardPending;
  if (shift) {
    put($('#active-hero'), `
      <p class="hero-status">${icon(shift.paused ? 'pause' : 'flame')}${t(shift.paused ? 'hero.shiftPaused' : 'hero.serving')}</p>
      <h1>${t(shift.paused ? 'hero.paused' : 'hero.rush')}</h1>
      <p class="hero-description">${t(shift.paused ? 'hero.resumeHint' : 'hero.serveHint')}</p>
      <div class="shift-stats">
        <div class="shift-stat"><strong><bdi id="shift-clock" dir="ltr"></bdi></strong><small>${t('hero.timeLeft')}</small></div>
        <div class="shift-stat"><strong><bdi id="shift-served" dir="ltr"></bdi></strong><small>${t('hero.ordersServed')}</small></div>
        <div class="shift-stat"><strong id="shift-earnings"></strong><small>${t('hero.coinsEarned')}</small></div>
      </div>
      <div class="shift-meter" aria-hidden="true"><i id="shift-meter"></i></div>
      <div class="hero-actions"><button class="button button-white-outline" type="button" data-action="${shift.paused ? 'resume' : 'pause'}">${icon(shift.paused ? 'play' : 'pause')}${t(shift.paused ? 'hero.resume' : 'hero.pause')}</button></div>`);
    text($('#shift-clock'), clock(shift.remaining));
    text($('#shift-served'), ratio(shift.served, shift.goal));
    text($('#shift-earnings'), number(shift.earnings));
    $('#shift-meter').style.setProperty('--progress', shift.remaining / shift.totalTime);
  }
  if (summary) {
    const tipped = summary.tipBonusClaimed;
    const reward = ad.mode !== 'unavailable' && summary.tips > 0 && !tipped;
    put($('#closing-hero'), `
      <p class="hero-status">${icon('sun')} ${t('hero.dayComplete', { day: number(summary.day, true) })}</p>
      <h1>${t('hero.complete')}</h1>
      <div class="closing-stars" role="img" aria-label="${attribute(t('hero.stars', { count: summary.stars }))}">${[1, 2, 3].map((star) => icon('star', summary.stars >= star ? 'filled' : '')).join('')}</div>
      <div class="shift-stats">
        <div class="shift-stat"><strong><bdi dir="ltr">${ratio(summary.served, summary.totalOrders)}</bdi></strong><small>${t('hero.served')}</small></div>
        <div class="shift-stat"><strong>${number(summary.tips + summary.bonusTips)}</strong><small>${t('hero.tips')}</small></div>
        <div class="shift-stat"><strong class="summary-earnings"><bdi dir="ltr">+${number(summary.earnings + summary.bonusTips)}</bdi></strong><small>${t('hero.coinsEarned')}</small></div>
      </div>
      <div class="hero-actions">
        <button class="button button-light" type="button" data-action="next"${disabled(rewardPending)}>${t('hero.nextDay')} ${icon('arrow', 'directional-icon')}</button>
        <button class="button button-white-outline" type="button" data-view="upgrades">${t('nav.upgrades')}</button>
        ${reward ? `<button class="button button-white-outline" type="button" data-action="reward" data-placement="${REWARD_TYPES.TIPS}"${disabled(rewardPending)}>${icon('play')}${t(rewardPending ? 'ad.opening' : 'hero.doubleTips')}<small>· ${t(ad.mode === 'demo' ? 'ad.demo' : 'ad.short')}</small></button>` : ''}
      </div>`);
  }
}

function ingredientList(ids, selected = []) {
  return `<ul class="recipe-ingredients">${ids.map((id) => `
    <li class="${selected.includes(id) ? 'is-picked' : ''}">
      <span aria-hidden="true">${ingredients[id].icon}</span><span>${ingredientName(id)}</span>
      ${selected.includes(id) ? icon('check') : ''}
    </li>`).join('')}</ul>`;
}

function uncoveredOrders(shift, recipeId) {
  const cooking = shift.stations.filter((station) => station.recipeId === recipeId
    && (station.status === 'cooking' || station.status === 'ready')).length;
  return shift.orders.filter((order) => order.recipeId === recipeId).slice(cooking);
}

function renderIngredientPrep(shift) {
  const board = $('#ingredient-prep');
  const prep = shift?.prep;
  board.hidden = !prep;
  $('#menu-area').hidden = Boolean(prep);
  if (!prep) {
    put(board, '');
    return;
  }

  const required = recipes[prep.recipeId].ingredients;
  const ready = required.every((id) => prep.selected.includes(id));
  const progress = ready ? t('ingredients.ready') : t('ingredients.progress', { selected: prep.selected.length, total: required.length });
  put(board, `
    <div class="prep-heading">
      <img src="assets/mokeys-logo.webp" alt="" width="44" height="44">
      <div class="prep-heading-copy">
        <span>${t('ingredients.title')}</span>
        <h3 id="prep-dish-title">${recipeName(prep.recipeId)}</h3>
      </div>
      <span class="prep-timer" aria-label="${attribute(t('hero.timeLeft'))}">${icon('clock')}<bdi id="prep-ticket-time"></bdi></span>
    </div>
    <div class="prep-recipe">
      <h4>${t('ingredients.recipe')}</h4>
      ${ingredientList(required, prep.selected)}
    </div>
    <div class="prep-pantry">
      <div class="prep-pantry-heading">
        <h4 id="prep-pantry-title">${t('ingredients.pantry')}</h4>
        <span class="prep-progress${ready ? ' is-ready' : ''}">${ready ? icon('check') : ''}${progress}</span>
      </div>
      <div class="prep-options" role="group" aria-labelledby="prep-pantry-title">
        ${prep.choices.map((id) => {
          const picked = prep.selected.includes(id);
          return `<button type="button" class="ingredient-option" data-action="ingredient" data-ingredient="${id}" aria-pressed="${picked}"${disabled(shift.paused)}>
            <span class="ingredient-option-icon" aria-hidden="true">${ingredients[id].icon}</span>
            <span>${ingredientName(id)}</span>
            ${picked ? icon('check', 'ingredient-option-check') : ''}
          </button>`;
        }).join('')}
      </div>
      <p class="prep-hint">${t('ingredients.hint')}</p>
    </div>
    <div class="prep-actions">
      <button type="button" class="button button-green" data-action="begin-cooking"${disabled(!ready || shift.paused)}>${icon('flame')}${t('ingredients.start')}</button>
      <button type="button" class="text-button" data-action="cancel-prep"${disabled(shift.paused)}>${t('ingredients.cancel')}</button>
    </div>`);

  const [order] = uncoveredOrders(shift, prep.recipeId);
  if (order) {
    const timer = $('#prep-ticket-time');
    text(timer, duration(order.remaining));
    timer.parentElement.classList.toggle('is-urgent', order.remaining <= 10_000);
  }
}

function renderKitchen() {
  const { phase, shift, unlockedRecipes } = state;
  const inService = phase === 'active';
  const prepEnabled = inService && !shift.paused && !shift.prep && shift.stations.some((station) => station.status === 'empty');
  const dishNeeded = (id) => shift && uncoveredOrders(shift, id).length > 0;

  $('#workbench').classList.toggle('is-active', inService);
  $('#kitchen-description').hidden = Boolean(shift?.prep);
  text($('#kitchen-description'), t(inService ? 'kitchen.cookHint' : 'kitchen.description'));
  text($('#ticket-description'), t(inService ? 'tickets.waiterHint' : 'tickets.description'));
  text($('#menu-count'), t('kitchen.dishCount', { count: unlockedRecipes.length }));
  put($('#menu'), unlockedRecipes.map((id) => {
    const recipe = recipes[id];
    const needed = dishNeeded(id);
    const name = recipeName(id);
    return `<button class="dish-card dish-button${needed ? ' is-needed' : ''}" type="button" data-action="prep" data-recipe="${id}" aria-label="${attribute(t('kitchen.prepDish', { recipe: name }))}"${disabled(!prepEnabled || !needed)}>
      ${dishArt(recipe)}<span class="dish-info"><strong class="dish-name">${name}</strong><span class="dish-meta"><span>${icon('clock')}${duration(recipe.cookTime)}</span>${coin(currentPrice(recipe))}</span></span>
    </button>`;
  }).join(''));
  renderIngredientPrep(shift);

  const stations = shift?.stations ?? Array.from({ length: state.upgrades.stove + 1 }, () => ({ status: 'empty' }));
  text($('#station-count'), t(stations.length === 1 ? 'kitchen.stoveOne' : 'kitchen.stoveCount', { count: stations.length }));
  put($('#stations'), stations.map((station, index) => {
    const canServe = station.status === 'ready' && shift.orders.some((order) => order.recipeId === station.recipeId);
    const label = station.status === 'empty' ? 'kitchen.available' : station.status === 'cooking' ? 'kitchen.cooking' : canServe ? 'kitchen.tapServe' : 'kitchen.tapClear';
    const canAct = inService && !shift.paused && ['burned', 'ready'].includes(station.status);
    return `<button class="station" type="button" data-action="station" data-station="${index}" data-state="${station.status}"${disabled(!canAct)}>
      ${icon(station.status === 'empty' ? 'stove' : station.status === 'ready' ? 'tray' : 'flame')}
      <span><strong>${station.recipeId ? recipeName(station.recipeId) : t('kitchen.stove', { number: index + 1 })}</strong><small>${t(label)}<span data-station-seconds="${index}"></span></small></span><i class="station-meter" aria-hidden="true"></i>
    </button>`;
  }).join(''));
  stations.forEach((station, index) => {
    const timer = $(`[data-station-seconds="${index}"]`);
    const progress = station.totalTime > 0 ? station.remaining / station.totalTime : 0;
    timer.closest('.station').style.setProperty('--progress', progress);
    text(timer, station.remaining > 0 ? ` · ${duration(station.remaining)}` : '');
  });

  renderTickets();
  const prep = state.pendingPerk
    ? `<div class="perk-card"><div class="perk-top">${icon('check')}<div><strong>${t('prep.booked')}</strong><small>${t('prep.fasterNext')}</small></div></div></div>`
    : `<div class="perk-card"><div class="perk-top">${icon('light')}<div><strong>${t('prep.get')}</strong><small>${t('prep.fasterOne')}</small></div></div>
      <button class="button button-light" type="button" data-action="reward" data-placement="${REWARD_TYPES.PREP}"${disabled(rewardPending)}>${icon('play')}${t(rewardPending ? 'ad.opening' : ad.mode === 'demo' ? 'ad.watchDemo' : 'ad.watch')}</button></div>`;
  put($('#prep-perk'), phase === 'ready' && (state.pendingPerk || ad.mode !== 'unavailable') ? prep : '');
}

function renderTickets() {
  const { shift, phase } = state;
  const tickets = $('#tickets');
  const empty = (title, copy) => `<div class="ticket-empty"><span class="ticket-stamp">${icon('ticket')}</span><strong>${t(title)}</strong><p>${t(copy)}</p></div>`;
  if (!shift) {
    put(tickets, phase === 'summary'
      ? empty('tickets.closed', 'tickets.reopen')
      : empty('tickets.empty', 'tickets.firstGuests'));
    return;
  }
  if (!shift.waiting.length && !shift.orders.length) {
    put(tickets, empty('tickets.clear', 'tickets.nextOrder'));
    return;
  }
  const entries = [
    ...shift.orders.map((order) => ({ order, waiting: false })),
    ...shift.waiting.map((order) => ({ order, waiting: true })),
  ];
  put(tickets, `<div class="ticket-list">${entries.map(({ order, waiting }) => {
    const recipe = recipes[order.recipeId];
    const taking = waiting && shift.waiter?.orderId === order.id;
    const canServe = !waiting && !shift.paused && shift.stations.some((station) => station.status === 'ready' && station.recipeId === order.recipeId);
    return `<button class="ticket${canServe ? ' serveable' : ''}${waiting ? ' ticket-waiting' : ''}" type="button" data-action="serve" data-order="${order.id}"${disabled(!canServe)}>
      <span class="ticket-icon" aria-hidden="true">${waiting ? order.avatar : recipe.icon}</span>
      <span class="ticket-detail"><strong>${waiting ? `<bdi>${order.customer}</bdi>` : recipeName(order.recipeId)}</strong><small>${waiting ? t(taking ? 'tickets.taking' : 'tickets.waiting') : `<bdi>${order.customer}</bdi>`}</small></span>
      <span class="ticket-time">${canServe ? t('tickets.serve') : '<span data-ticket-time></span>'}</span><i class="ticket-meter" aria-hidden="true"></i>
    </button>`;
  }).join('')}</div>`);
  for (const { order } of entries) {
    const ticket = $(`[data-order="${order.id}"]`, tickets);
    ticket.style.setProperty('--progress', order.remaining / order.patience);
    ticket.classList.toggle('is-urgent', order.remaining < 10_000);
    const timer = $('[data-ticket-time]', ticket);
    if (timer) text(timer, duration(order.remaining));
  }
}

function renderUpgrades() {
  const { phase, upgrades, coins } = state;
  const inService = phase === 'active';
  const renovation = UPGRADES.find((item) => item.id === 'decor');
  const level = upgrades.decor;
  const next = DECOR_LEVELS[level + 1];
  const rent = renovation.cost[level];
  const steps = DECOR_LEVELS.map(({ priceBonus }, index) =>
    `<li class="decor-step${index === level ? ' is-current' : index === level + 1 ? ' is-next' : ''}">${icon(index <= level ? 'check' : 'lock')}<span>${decorName(index)}</span><span class="decor-price">${priceBonus ? t('upgrades.perPlate', { count: priceBonus }) : t('upgrades.basePrices')}</span></li>`).join('');
  const featured = `<article class="panel renovation">
    <div class="renovation-info"><span class="catalog-icon">${icon('upgrades')}</span><h2>${t('upgrades.renovate')}</h2>
    <p>${next ? `${t(`decor.${level + 1}.description`)} ${t('upgrades.bonus', { count: next.priceBonus })}` : t('upgrades.finished', { count: DECOR_LEVELS[level].priceBonus })}</p>
    ${next ? `<button class="button button-green" type="button" data-action="buy" data-upgrade="decor"${disabled(inService || coins < rent)}>${decorName(level + 1)} · ${icon('coin')} <bdi>${number(rent)}</bdi></button>` : ''}
    ${next && (inService || coins < rent) ? `<p class="phase-note">${inService ? t('upgrades.betweenShifts') : t('upgrades.moreCoins', { count: rent - coins })}</p>` : ''}
    </div><div class="renovation-details"><ol class="decor-steps" aria-label="${attribute(t('upgrades.renovations'))}">${steps}</ol></div></article>`;
  const upgradeIcons = { stove: 'stove', server: 'tray', menu: 'book' };
  const cards = UPGRADES.filter(({ id }) => id !== 'decor').map((upgrade) => {
    const current = upgrades[upgrade.id];
    const cost = upgrade.cost[current];
    return `<article class="panel catalog-card">
      <div class="catalog-card-head"><span class="catalog-icon">${icon(upgradeIcons[upgrade.id])}</span><span class="quiet-badge">${t('upgrades.level', { current, max: upgrade.maxLevel })}</span></div>
      <h2>${upgradeName(upgrade.id)}</h2><p>${t(`upgrade.${upgrade.id}.description`)}</p>
      <button class="button button-green" type="button" data-action="buy" data-upgrade="${upgrade.id}"${disabled(inService || !cost || coins < cost)}>${cost ? `${t('upgrades.upgrade')} ${icon('coin')} <bdi>${number(cost)}</bdi>` : t('upgrades.max')}</button>
    </article>`;
  }).join('');
  put($('#upgrade-grid'), featured + cards);
}

function renderRecipeBook() {
  put($('#recipe-grid'), RECIPES.map((recipe) => {
    const unlocked = state.unlockedRecipes.includes(recipe.id);
    const requirement = recipe.menuLevel ? t('recipes.level', { level: recipe.menuLevel }) : t('format.day', { day: recipe.unlockDay });
    return `<article class="panel catalog-card${unlocked ? '' : ' is-locked'}">${dishArt(recipe)}
      <div class="catalog-card-head"><h2>${recipeName(recipe.id)}</h2><span class="quiet-badge">${unlocked ? t('recipes.onMenu') : requirement}</span></div>
      <p>${t(`recipe.${recipe.id}.description`)}</p>
      ${ingredientList(recipe.ingredients)}
      <div class="catalog-card-foot"><span>${icon('clock')} ${duration(recipe.cookTime)}</span>${coin(currentPrice(recipe))}</div>
    </article>`;
  }).join(''));
}

function render() {
  text($('#day-counter'), t('format.day', { day: number(state.day, true) }));
  text($('#coin-counter'), number(state.coins));
  if (view === 'kitchen') {
    renderHero();
    renderKitchen();
  } else if (view === 'upgrades') {
    renderUpgrades();
  } else {
    renderRecipeBook();
  }
  banner.update(view === 'kitchen' && state.phase !== 'active');
  scene?.update(state);
}

function renderSound() {
  const label = t(soundOn ? 'nav.soundOn' : 'nav.soundOff');
  for (const button of $$('[data-action="sound"]')) {
    button.setAttribute('aria-pressed', String(soundOn));
    button.setAttribute('aria-label', label);
    $('use', button).setAttribute('href', soundOn ? '#i-sound' : '#i-muted');
    if ($('span', button)) text($('span', button), label);
  }
}

async function showReward(placement) {
  if (rewardPending || !game.canClaimReward(placement)) return;
  const { day } = state;
  rewardPending = true;
  render();
  try {
    const result = await ad.request(placement);
    if (result.status === 'completed' && game.claimReward(placement, day)) {
      announce(messageText(game.getState()));
      play('serve');
    } else if (result.status === 'unavailable') {
      announce(t('ad.unavailable'));
    }
  } catch {
    announce(t('ad.unavailable'));
  } finally {
    rewardPending = false;
    render();
  }
}

function actOnStation(index) {
  const station = state.shift?.stations[index];
  if (station?.status === 'ready') {
    if (state.shift.orders.some((order) => order.recipeId === station.recipeId)) game.serve(index);
    else game.clearStation(index);
  }
  else if (station?.status === 'burned') game.clearStation(index);
}

function openPrep(recipe) {
  if (!game.startPrep(recipe)) return;
  play('tap');
  const board = $('#ingredient-prep');
  $('[data-action="ingredient"]', board)?.focus({ preventScroll: true });
  board.scrollIntoView({ block: 'nearest' });
}

function closePrep(cookDish) {
  const recipe = state.shift?.prep?.recipeId;
  const changed = cookDish ? game.cookPrepared() : game.cancelPrep();
  if (!changed) return;
  if (cookDish) play('tap');
  const dish = $(`#menu [data-recipe="${recipe}"]:enabled`);
  (dish ?? $('#kitchen-title')).focus({ preventScroll: true });
}

async function refreshPrivacy() {
  $('[data-action="ad-privacy"]').hidden = !(await ad.needsPrivacyChoices());
}

document.addEventListener('click', (event) => {
  const brand = event.target.closest('a[href="#kitchen"]');
  if (brand) {
    event.preventDefault();
    setView('kitchen');
    return;
  }
  const button = event.target.closest('button[data-action], button[data-view]');
  if (!button || button.disabled) return;
  const { action, placement, recipe, ingredient, station, order, upgrade, view: target } = button.dataset;
  if (target) {
    if (target !== 'kitchen') game.pauseShift();
    setView(target);
    return;
  }
  switch (action) {
    case 'start': if (!rewardPending && game.startShift()) play('tap'); break;
    case 'prep': openPrep(recipe); break;
    case 'ingredient': if (game.toggleIngredient(ingredient)) play('tap'); break;
    case 'begin-cooking': closePrep(true); break;
    case 'cancel-prep': closePrep(false); break;
    case 'serve': game.serveOrder(order); break;
    case 'station': actOnStation(Number(station)); break;
    case 'pause': game.pauseShift(); break;
    case 'resume': game.resumeShift(); break;
    case 'next': if (!rewardPending) game.continueToNextDay(); break;
    case 'buy':
      if (game.buyUpgrade(upgrade)) {
        announce(messageText(game.getState()));
        play('serve');
      }
      break;
    case 'reward': void showReward(placement); break;
    case 'help':
      game.pauseShift();
      help.showModal();
      void refreshPrivacy();
      break;
    case 'close-help': help.close(); break;
    case 'ad-privacy': void ad.showPrivacyChoices(); break;
    case 'sound':
      soundOn = !soundOn;
      write(soundKey, soundOn);
      renderSound();
      play('tap');
      break;
  }
});

window.addEventListener('hashchange', () => {
  const page = location.hash.slice(1);
  if (page !== 'kitchen') game.pauseShift();
  setView(Object.hasOwn(pages, page) ? page : 'kitchen', false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.pauseShift();
});
window.addEventListener('pagehide', () => game.pauseShift());
window.addEventListener('mokeys:native-privacy-change', () => void refreshPrivacy());
$('#language-select').addEventListener('change', (event) => {
  const selected = setLocale(event.target.value);
  write(localeKey, selected);
  $('#toast').classList.remove('is-visible');
  renderLocale();
  render();
});

state = game.getState();
if (state.phase === 'active') game.pauseShift();
renderLocale();
setView(view, false);
setInterval(() => game.tick(), 160);

import('./scene.js').then(({ createRestaurantScene }) => {
  scene = createRestaurantScene(canvasContainer, { onStation: actOnStation, onOrder: (id) => game.serveOrder(id) });
  scene.update(state);
}).catch(() => {});

if ('serviceWorker' in navigator && !window.mokeysNativeAdsMode) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
