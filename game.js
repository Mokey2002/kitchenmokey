export const SHIFT_DURATION = 180_000;

export const REWARD_TYPES = Object.freeze({
  TIPS: 'double-tips',
  PREP: 'prep-cook',
});

export const INGREDIENTS = [
  { id: 'bun', icon: '🍞' }, { id: 'beef', icon: '🥩' },
  { id: 'lettuce', icon: '🥬' }, { id: 'tomato', icon: '🍅' },
  { id: 'cucumber', icon: '🥒' }, { id: 'dressing', icon: '🫙' },
  { id: 'basil', icon: '🌿' }, { id: 'cream', icon: '🥛' },
  { id: 'potato', icon: '🥔' }, { id: 'oil', icon: '🫗' }, { id: 'salt', icon: '🧂' },
  { id: 'batter', icon: '🥣' }, { id: 'berries', icon: '🫐' }, { id: 'syrup', icon: '🍯' },
  { id: 'pasta', icon: '🍝' }, { id: 'mushroom', icon: '🍄' },
  { id: 'steak', icon: '🥩' }, { id: 'herb-butter', icon: '🧈' },
];

export const RECIPES = [
  { id: 'burger', name: 'House Burger', icon: '🍔', cookTime: 6_000, price: 18, unlockDay: 1, description: 'A griddled patty with lettuce, tomato, and house sauce.', ingredients: ['bun', 'beef', 'lettuce', 'tomato'] },
  { id: 'salad', name: 'Garden Salad', icon: '🥗', cookTime: 4_000, price: 14, unlockDay: 1, description: 'Crisp greens and vegetables tossed in a bright vinaigrette.', ingredients: ['lettuce', 'tomato', 'cucumber', 'dressing'] },
  { id: 'soup', name: 'Tomato Soup', icon: '🍅', cookTime: 5_000, price: 16, unlockDay: 1, description: 'Roasted tomatoes simmered with basil and cream.', ingredients: ['tomato', 'basil', 'cream'] },
  { id: 'fries', name: 'Crispy Fries', icon: '🍟', cookTime: 5_000, price: 20, unlockDay: 1, menuLevel: 1, description: 'Golden fries finished with a pinch of flaky salt.', ingredients: ['potato', 'oil', 'salt'] },
  { id: 'pancakes', name: 'Berry Pancakes', icon: '🥞', cookTime: 7_000, price: 23, unlockDay: 3, description: 'A fluffy stack with berries and maple syrup.', ingredients: ['batter', 'berries', 'syrup'] },
  { id: 'pasta', name: 'Mushroom Pasta', icon: '🍝', cookTime: 8_000, price: 26, unlockDay: 1, menuLevel: 2, description: 'Ribbon pasta and sautéed mushrooms in a silky sauce.', ingredients: ['pasta', 'mushroom', 'cream'] },
  { id: 'steak', name: 'Steak Frites', icon: '🥩', cookTime: 9_000, price: 30, unlockDay: 5, description: 'A seared steak with fries and herb butter.', ingredients: ['steak', 'potato', 'herb-butter'] },
];

export const DECOR_LEVELS = [
  { name: 'Neighborhood Diner', priceBonus: 0, description: 'Open the doors with a simple, welcoming dining room.' },
  { name: 'Fresh Paint', priceBonus: 3, description: 'Repaint the facade and add a cheerful new awning.' },
  { name: 'Patio Seating', priceBonus: 6, description: 'Set out outdoor tables, planters, and umbrellas.' },
  { name: 'Evening Lights', priceBonus: 10, description: 'Hang warm string lights and add a glowing front sign.' },
  { name: 'Signature Bistro', priceBonus: 15, description: 'Finish the dining room with rich upholstery and brass fixtures.' },
];

export const UPGRADES = [
  { id: 'decor', name: 'Restaurant Renovation', icon: '🪴', cost: [120, 240, 390, 600], maxLevel: DECOR_LEVELS.length - 1, description: 'Improve your dining room and charge more for every plate.' },
  { id: 'stove', name: 'Extra Stove', icon: '🔥', cost: [110, 235], maxLevel: 2, description: 'Adds a cooking station so you can make more dishes at once.' },
  { id: 'server', name: 'Hire a Server', icon: '🛎️', cost: [85, 175], maxLevel: 2, description: 'Tickets reach the kitchen faster, and guests wait 12 seconds longer per level.' },
  { id: 'menu', name: 'Menu Expansion', icon: '📖', cost: [95, 195], maxLevel: 2, description: 'Adds Crispy Fries, then Mushroom Pasta, to your menu.' },
];

const CUSTOMERS = [
  { name: 'Maya', avatar: '👩🏽‍🦱' },
  { name: 'Theo', avatar: '👨🏻' },
  { name: 'Nina', avatar: '👩🏻‍🦰' },
  { name: 'Jules', avatar: '🧑🏼‍🦱' },
  { name: 'Andre', avatar: '👨🏾' },
  { name: 'Sofia', avatar: '👩🏻' },
  { name: 'Sam', avatar: '🧑🏻' },
  { name: 'Ari', avatar: '👩🏾‍🦱' },
];
const FIRST_ORDERS = [0, 0, 15_000, 33_000, 52_000, 55_000, 80_000, 104_000, 124_000, 147_000];
const RECIPE_ORDER = [0, 1, 2, 0, 1, 2, 3, 1, 4, 0, 5, 2, 6, 3, 4, 0, 5, 1, 6];
const READY_DURATION = 23_000;
const SUMMARY_NUMBERS = ['served', 'missed', 'goal', 'totalOrders', 'sales', 'earnings', 'tips', 'bestCombo', 'stars', 'bonusTips'];
const PREP_DISTRACTORS = {
  burger: ['cucumber', 'dressing', 'herb-butter'],
  salad: ['basil', 'cream', 'salt'],
  soup: ['oil', 'mushroom', 'herb-butter'],
  fries: ['herb-butter', 'cream', 'batter'],
  pancakes: ['bun', 'cream', 'herb-butter'],
  pasta: ['basil', 'tomato', 'herb-butter'],
  steak: ['beef', 'oil', 'salt'],
};

const recipeById = Object.fromEntries(RECIPES.map((recipe) => [recipe.id, recipe]));
const upgradeById = Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, upgrade]));

function wholeNumber(value, fallback = 0) {
  return Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

function emptyStation() {
  return { status: 'empty', recipeId: null, readyAt: 0, burnAt: 0, cookTime: 0 };
}

function hasUncoveredTicket(shift, recipeId) {
  const tickets = shift.orders.filter((order) => order.recipeId === recipeId).length;
  const dishes = shift.stations.filter((station) => station.recipeId === recipeId
    && (station.status === 'cooking' || station.status === 'ready')).length;
  return tickets > dishes;
}

function makePrep(recipe, stationIndex, selected = []) {
  return {
    recipeId: recipe.id,
    selected: [...new Set(selected.filter((id) => recipe.ingredients.includes(id)))],
    choices: [...recipe.ingredients, ...PREP_DISTRACTORS[recipe.id]].sort(),
    stationIndex,
  };
}

function copyPrep(prep) {
  return prep ? { ...prep, selected: [...prep.selected], choices: [...prep.choices] } : null;
}

function availableRecipes(day, upgrades) {
  return RECIPES.filter((recipe) => day >= recipe.unlockDay && upgrades.menu >= (recipe.menuLevel ?? 0))
    .map((recipe) => recipe.id);
}

function orderSchedule(day, upgrades) {
  const recipes = availableRecipes(day, upgrades);
  const count = Math.min(19, 10 + Math.ceil((day - 1) * 1.5));
  const offsets = day === 1 ? FIRST_ORDERS : Array.from({ length: count }, (_, index) => {
    if (index < 2) return 0;
    const step = 147_000 / (count - 2);
    const burst = index % 4 === 1 ? Math.min(8_000, step - 2_000) : 0;
    return Math.round((index - 1) * step - burst);
  });
  const patience = Math.max(30_000, 44_000 - (day - 1) * 2_000) + upgrades.server * 12_000;
  const relayTime = 2_400 - upgrades.server * 400;
  let relayAt = 0;

  return offsets.map((offset, index) => {
    const customer = CUSTOMERS[(index + (day - 1) * 3) % CUSTOMERS.length];
    const recipeIndex = (RECIPE_ORDER[index] + day - 1) % recipes.length;
    relayAt = Math.max(relayAt, offset) + relayTime;
    return {
      id: `${day}-${index + 1}`,
      recipeId: recipes[recipeIndex],
      offset,
      patience,
      relayAt,
      relayTime,
      customer: customer.name,
      avatar: customer.avatar,
    };
  });
}

function makeShift(day, upgrades, startsAt, prepCook) {
  const schedule = orderSchedule(day, upgrades);
  return {
    startsAt,
    pausedAt: null,
    schedule,
    arrived: 0,
    waiting: [],
    orders: [],
    stations: Array.from({ length: 1 + upgrades.stove }, emptyStation),
    prep: null,
    served: 0,
    missed: 0,
    goal: Math.ceil(schedule.length * 0.75),
    combo: 0,
    bestCombo: 0,
    sales: 0,
    tips: 0,
    prepCook,
  };
}

function validStation(station) {
  if (station?.status === 'empty') return true;
  return ['cooking', 'ready', 'burned'].includes(station?.status)
    && Object.hasOwn(recipeById, station.recipeId)
    && [station.readyAt, station.burnAt, station.cookTime].every(Number.isFinite);
}

function restoreShift(data, day, upgrades) {
  if (!data || !Number.isFinite(data.startsAt) || !Array.isArray(data.orders)
      || !Array.isArray(data.stations) || data.stations.length !== upgrades.stove + 1
      || !data.stations.every(validStation)) return null;

  const shift = makeShift(day, upgrades, data.startsAt, data.prepCook === true);
  shift.pausedAt = Number.isFinite(data.pausedAt) ? Math.max(data.startsAt, data.pausedAt) : null;
  shift.arrived = Math.min(wholeNumber(data.arrived), shift.schedule.length);
  const arrived = shift.schedule.slice(0, shift.arrived);
  shift.orders = arrived.filter((order) => data.orders.includes(order.id));
  if (Array.isArray(data.waiting)) {
    shift.waiting = arrived.filter((order) => data.waiting.includes(order.id) && !data.orders.includes(order.id));
  }
  shift.stations = data.stations.map((station) => ({ ...station }));
  const { recipeId, stationIndex, selected } = data.prep ?? {};
  if (Object.hasOwn(recipeById, recipeId) && Number.isInteger(stationIndex)
      && shift.stations[stationIndex]?.status === 'empty'
      && Array.isArray(selected) && hasUncoveredTicket(shift, recipeId)) {
    shift.prep = makePrep(recipeById[recipeId], stationIndex, selected);
  }
  for (const field of ['served', 'missed', 'combo', 'bestCombo', 'sales', 'tips']) {
    shift[field] = wholeNumber(data[field]);
  }
  const accountedFor = shift.served + shift.missed + shift.orders.length + shift.waiting.length;
  return accountedFor === shift.arrived ? shift : null;
}

function restoreSummary(data, day) {
  if (data?.day !== day || !SUMMARY_NUMBERS.every((field) => wholeNumber(data[field], -1) >= 0)) return null;
  return { ...data, tipBonusClaimed: data.tipBonusClaimed === true };
}

function guestView({ id, customer, avatar, offset, patience }, elapsed) {
  return { id, customer, avatar, patience, remaining: Math.max(0, offset + patience - elapsed) };
}

export function createGame({ save, onChange = () => {}, now = Date.now } = {}) {
  const previous = save?.version === 1 ? save : {};
  let day = Math.max(1, wholeNumber(previous.day, 1));
  let coins = wholeNumber(previous.coins, 35);
  let bestCombo = wholeNumber(previous.bestCombo);
  const upgrades = Object.fromEntries(UPGRADES.map(({ id, maxLevel }) => [id, Math.min(wholeNumber(previous.upgrades?.[id]), maxLevel)]));
  let pendingPerk = previous.pendingPerk === true;
  let shift = restoreShift(previous.shift, day, upgrades);
  let summary = restoreSummary(previous.summary, day);
  let phase = shift ? 'active' : summary ? 'summary' : 'ready';
  let message = null;
  let time = now();

  function setMessage(key, text, args = {}) {
    message = { key, text, args };
  }

  function getState() {
    const decorLevel = DECOR_LEVELS[upgrades.decor];
    let shiftView = null;
    if (shift) {
      const shiftTime = shift.pausedAt ?? time;
      const elapsed = Math.max(0, shiftTime - shift.startsAt);
      const nextGuest = shift.waiting[0];
      const nextOrder = nextGuest ?? shift.schedule[shift.arrived];
      shiftView = {
        remaining: Math.max(0, SHIFT_DURATION - elapsed),
        totalTime: SHIFT_DURATION,
        paused: shift.pausedAt !== null,
        nextOrderIn: nextOrder ? Math.max(0, nextOrder.relayAt - elapsed) : null,
        waiting: shift.waiting.map((guest) => guestView(guest, elapsed)),
        waiter: nextGuest ? {
          orderId: nextGuest.id,
          remaining: Math.max(0, nextGuest.relayAt - elapsed),
          totalTime: nextGuest.relayTime,
        } : null,
        orders: shift.orders.map((order) => ({ ...guestView(order, elapsed), recipeId: order.recipeId })),
        stations: shift.stations.map(({ status, recipeId, readyAt, burnAt, cookTime }) => ({
          status,
          recipeId,
          remaining: status === 'cooking' ? Math.max(0, readyAt - shiftTime) : status === 'ready' ? Math.max(0, burnAt - shiftTime) : 0,
          totalTime: status === 'ready' ? READY_DURATION : cookTime,
        })),
        served: shift.served,
        missed: shift.missed,
        goal: shift.goal,
        combo: shift.combo,
        bestCombo: shift.bestCombo,
        sales: shift.sales,
        tips: shift.tips,
        earnings: shift.sales + shift.tips,
        arrived: shift.arrived,
        totalOrders: shift.schedule.length,
        prepCook: shift.prepCook,
        prep: copyPrep(shift.prep),
      };
    }
    return {
      phase,
      day,
      coins,
      bestCombo,
      upgrades: { ...upgrades },
      decorLevel: { ...decorLevel },
      platePriceBonus: decorLevel.priceBonus,
      unlockedRecipes: availableRecipes(day, upgrades),
      pendingPerk,
      shift: shiftView,
      summary: summary ? { ...summary } : null,
      message: message?.text ?? '',
      messageDetails: message ? { key: message.key, args: { ...message.args } } : null,
    };
  }

  function getSave() {
    let shiftSave = null;
    if (shift) {
      const { schedule, orders, waiting, stations, prep, ...details } = shift;
      shiftSave = {
        ...details,
        orders: orders.map(({ id }) => id),
        waiting: waiting.map(({ id }) => id),
        stations: stations.map((station) => ({ ...station })),
        prep: copyPrep(prep),
      };
    }
    return {
      version: 1,
      day,
      coins,
      bestCombo,
      upgrades: { ...upgrades },
      pendingPerk,
      shift: shiftSave,
      summary: summary ? { ...summary } : null,
    };
  }

  function publish(changed) {
    onChange(getState(), changed ? getSave() : null);
  }

  function finishShift() {
    const earnings = shift.sales + shift.tips;
    const totalOrders = shift.schedule.length;
    summary = {
      day,
      served: shift.served,
      missed: totalOrders - shift.served,
      goal: shift.goal,
      totalOrders,
      sales: shift.sales,
      earnings,
      tips: shift.tips,
      bestCombo: shift.bestCombo,
      stars: shift.served === totalOrders ? 3 : shift.served >= shift.goal ? 2 : shift.served > 0 ? 1 : 0,
      tipBonusClaimed: false,
      bonusTips: 0,
    };
    coins += earnings;
    bestCombo = Math.max(bestCombo, shift.bestCombo);
    shift = null;
    message = null;
    phase = 'summary';
  }

  function allGuestsHandled() {
    return shift.arrived === shift.schedule.length && shift.waiting.length === 0 && shift.orders.length === 0;
  }

  function advance() {
    time = Math.max(time, now());
    if (!shift || shift.pausedAt !== null) return false;

    let changed = false;
    const elapsed = time - shift.startsAt;
    if (elapsed >= SHIFT_DURATION) {
      finishShift();
      return true;
    }

    while (shift.arrived < shift.schedule.length && shift.schedule[shift.arrived].offset <= elapsed) {
      shift.waiting.push(shift.schedule[shift.arrived]);
      shift.arrived += 1;
      changed = true;
    }

    const waiting = [];
    let expired = 0;
    for (const guest of shift.waiting) {
      if (guest.offset + guest.patience <= elapsed) {
        expired += 1;
      } else if (guest.relayAt <= elapsed) {
        shift.orders.push(guest);
        setMessage('game.waiterOrder', `The waiter brought ${guest.customer}’s order.`, { customer: guest.customer });
        changed = true;
      } else {
        waiting.push(guest);
      }
    }
    shift.waiting = waiting;

    const activeOrders = shift.orders.filter((order) => order.offset + order.patience > elapsed);
    expired += shift.orders.length - activeOrders.length;
    if (expired) {
      shift.orders = activeOrders;
      shift.missed += expired;
      shift.combo = 0;
      if (expired === 1) {
        setMessage('game.guestLeft', 'A guest left before their order was ready.');
      } else {
        setMessage('game.guestsLeft', `${expired} guests left before their orders were ready.`, { count: expired });
      }
      changed = true;
    }

    for (const station of shift.stations) {
      if (station.status === 'cooking' && time >= station.readyAt) {
        station.status = 'ready';
        changed = true;
      }
      if (station.status === 'ready' && time >= station.burnAt) {
        station.status = 'burned';
        setMessage('game.burned', 'A dish burned. Clear its station to cook again.');
        changed = true;
      }
    }

    if (allGuestsHandled()) {
      finishShift();
      return true;
    }
    if (shift.prep && !hasUncoveredTicket(shift, shift.prep.recipeId)) {
      shift.prep = null;
      changed = true;
    }
    return changed;
  }

  function tick() {
    if (shift?.pausedAt === null) publish(advance());
  }

  function startShift() {
    if (phase !== 'ready') return false;
    time = Math.max(time, now());
    shift = makeShift(day, upgrades, time, pendingPerk);
    pendingPerk = false;
    phase = 'active';
    message = null;
    advance();
    publish(true);
    return true;
  }

  function startPrep(recipeId, stationIndex) {
    const changed = advance();
    if (!shift || shift.pausedAt !== null || shift.prep || !Object.hasOwn(recipeById, recipeId)) {
      if (changed) publish(true);
      return false;
    }

    if (!hasUncoveredTicket(shift, recipeId)) {
      setMessage('game.noTicket', 'There’s no matching ticket for this dish.');
      publish(changed);
      return false;
    }

    const index = stationIndex === undefined
      ? shift.stations.findIndex(({ status }) => status === 'empty')
      : stationIndex;
    if (!Number.isInteger(index) || shift.stations[index]?.status !== 'empty') {
      setMessage('game.emptyStation', 'Choose an empty cooking station.');
      publish(changed);
      return false;
    }

    shift.prep = makePrep(recipeById[recipeId], index);
    message = null;
    publish(true);
    return true;
  }

  function toggleIngredient(ingredientId) {
    const changed = advance();
    if (!shift?.prep || shift.pausedAt !== null || !shift.prep.choices.includes(ingredientId)) {
      if (changed) publish(true);
      return false;
    }

    const recipe = recipeById[shift.prep.recipeId];
    if (!recipe.ingredients.includes(ingredientId)) {
      setMessage('game.wrongIngredient', `This dish doesn’t use ${ingredientId.replaceAll('-', ' ')}.`, { ingredientId });
      publish(changed);
      return false;
    }

    const { selected } = shift.prep;
    const index = selected.indexOf(ingredientId);
    if (index >= 0) selected.splice(index, 1);
    else selected.push(ingredientId);
    if (message?.key === 'game.wrongIngredient') message = null;
    publish(true);
    return true;
  }

  function cookPrepared() {
    const changed = advance();
    if (!shift?.prep || shift.pausedAt !== null) {
      if (changed) publish(true);
      return false;
    }

    const { recipeId, selected, stationIndex } = shift.prep;
    const recipe = recipeById[recipeId];
    const station = shift.stations[stationIndex];
    if (selected.length !== recipe.ingredients.length || station.status !== 'empty') {
      if (changed) publish(true);
      return false;
    }

    const cookTime = Math.round(recipe.cookTime * (shift.prepCook ? 0.7 : 1));
    Object.assign(station, { status: 'cooking', recipeId, cookTime, readyAt: time + cookTime, burnAt: time + cookTime + READY_DURATION });
    shift.prep = null;
    setMessage('game.cooking', `Cooking ${recipe.name}.`, { recipeId });
    publish(true);
    return true;
  }

  function cancelPrep() {
    const changed = advance();
    if (!shift?.prep) {
      if (changed) publish(true);
      return false;
    }
    shift.prep = null;
    if (message?.key === 'game.wrongIngredient') message = null;
    publish(true);
    return true;
  }

  function serve(stationIndex, orderId) {
    const changed = advance();
    const station = shift?.stations[stationIndex];
    if (station?.status !== 'ready' || shift.pausedAt !== null) {
      if (changed) publish(true);
      return false;
    }

    const orderIndex = shift.orders.findIndex((order) => order.recipeId === station.recipeId && (orderId === undefined || orderId === order.id));
    if (orderIndex === -1) {
      setMessage('game.noTicket', 'There’s no matching ticket for this dish.');
      publish(changed);
      return false;
    }

    const [order] = shift.orders.splice(orderIndex, 1);
    const patienceLeft = (order.offset + order.patience - (time - shift.startsAt)) / order.patience;
    const tip = Math.max(1, Math.round(patienceLeft * 6)) + Math.min(3, Math.floor(shift.combo / 3));
    shift.sales += recipeById[order.recipeId].price + DECOR_LEVELS[upgrades.decor].priceBonus;
    shift.tips += tip;
    shift.served += 1;
    shift.combo += 1;
    shift.bestCombo = Math.max(shift.bestCombo, shift.combo);
    bestCombo = Math.max(bestCombo, shift.combo);
    shift.stations[stationIndex] = emptyStation();
    setMessage('game.served', `Served ${order.customer}. +${tip} in tips.`, { customer: order.customer, tip });
    if (allGuestsHandled()) finishShift();
    publish(true);
    return true;
  }

  function serveOrder(orderId) {
    const changed = advance();
    const order = shift?.orders.find(({ id }) => id === orderId);
    const stationIndex = order ? shift.stations.findIndex(({ status, recipeId }) => status === 'ready' && recipeId === order.recipeId) : -1;
    if (stationIndex >= 0) return serve(stationIndex, orderId);
    if (changed) publish(true);
    return false;
  }

  function clearStation(stationIndex) {
    const changed = advance();
    const station = Number.isInteger(stationIndex) ? shift?.stations[stationIndex] : null;
    if (!station || station.status === 'empty' || shift.pausedAt !== null) {
      if (changed) publish(true);
      return false;
    }
    shift.stations[stationIndex] = emptyStation();
    setMessage('game.cleared', 'Cooking station cleared.');
    publish(true);
    return true;
  }

  function pauseShift() {
    const changed = advance();
    if (!shift || shift.pausedAt !== null) {
      if (changed) publish(true);
      return false;
    }
    shift.pausedAt = time;
    publish(true);
    return true;
  }

  function resumeShift() {
    if (!shift || shift.pausedAt === null) return false;
    time = Math.max(time, now());
    const pauseDuration = Math.max(0, time - shift.pausedAt);
    shift.startsAt += pauseDuration;
    for (const station of shift.stations) {
      if (station.status === 'cooking' || station.status === 'ready') {
        station.readyAt += pauseDuration;
        station.burnAt += pauseDuration;
      }
    }
    shift.pausedAt = null;
    publish(true);
    return true;
  }

  function buyUpgrade(id) {
    if (phase === 'active' || !Object.hasOwn(upgradeById, id)) return false;
    const upgrade = upgradeById[id];
    const level = upgrades[id];
    if (level >= upgrade.maxLevel || upgrade.cost[level] > coins) return false;

    coins -= upgrade.cost[level];
    upgrades[id] += 1;
    if (id === 'decor') {
      const decorLevel = upgrades.decor;
      setMessage('game.decorComplete', `${DECOR_LEVELS[decorLevel].name} is complete.`, { decorLevel });
    } else {
      setMessage('game.upgradeComplete', `${upgrade.name} upgraded.`, { upgradeId: id });
    }
    publish(true);
    return true;
  }

  function continueToNextDay() {
    if (phase !== 'summary') return false;
    day += 1;
    phase = 'ready';
    summary = null;
    message = null;
    publish(true);
    return true;
  }

  function canClaimReward(type) {
    if (type === REWARD_TYPES.PREP) return phase === 'ready' && !pendingPerk;
    return type === REWARD_TYPES.TIPS && phase === 'summary' && !summary.tipBonusClaimed && summary.tips > 0;
  }

  function claimReward(type, expectedDay = day) {
    if (day !== expectedDay || !canClaimReward(type)) return false;
    if (type === REWARD_TYPES.PREP) {
      pendingPerk = true;
      setMessage('game.prepActive', 'A prep cook will help next shift.');
    } else {
      summary.tipBonusClaimed = true;
      summary.bonusTips = summary.tips;
      summary.earnings += summary.bonusTips;
      coins += summary.bonusTips;
      setMessage('game.tipsAdded', 'Double tips added to your balance.');
    }
    publish(true);
    return true;
  }

  const changed = advance();
  return {
    getState, getSave, startShift, tick, cook: startPrep, startPrep, toggleIngredient, cookPrepared, cancelPrep,
    serve, serveOrder, clearStation, pauseShift, resumeShift,
    buyUpgrade, continueToNextDay, canClaimReward, claimReward,
    restoredChanges: changed,
  };
}
