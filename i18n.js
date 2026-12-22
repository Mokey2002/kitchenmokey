import en from './assets/locale-en.js';
import zhHans from './assets/locale-zh-Hans.js';
import hi from './assets/locale-hi.js';
import es from './assets/locale-es.js';
import ar from './assets/locale-ar.js';
import fr from './assets/locale-fr.js';
import ptBR from './assets/locale-pt-BR.js';

const dictionaries = { en, 'zh-Hans': zhHans, hi, es, ar, fr, 'pt-BR': ptBR };
const byPrimaryLanguage = { en: 'en', zh: 'zh-Hans', hi: 'hi', es: 'es', ar: 'ar', fr: 'fr', pt: 'pt-BR' };

let locale = 'en';
let counts;
let counters;

export function matchLocale(value) {
  if (typeof value !== 'string') return null;
  const primary = value.toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(byPrimaryLanguage, primary) ? byPrimaryLanguage[primary] : null;
}

export function setLocale(value) {
  locale = matchLocale(value) ?? 'en';
  counts = new Intl.NumberFormat(locale);
  counters = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return locale;
}

export function getLocale() {
  return locale;
}

export function direction() {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function number(value, padded = false) {
  return (padded ? counters : counts).format(value);
}

export function t(key, args = {}) {
  const translation = dictionaries[locale][key] ?? en[key] ?? key;
  return translation.replace(/\{(\w+)\}/g, (placeholder, name) => {
    if (!Object.hasOwn(args, name)) return placeholder;
    const value = args[name];
    return typeof value === 'number' ? number(value) : value;
  });
}

setLocale('en');
