// All texts of the page in Polish and English, and the choice between them.
// The page follows the browser: Polish for Polish, English for any other
// language. A choice made in the footer is remembered in this browser.
// index.html carries the English texts, so it reads fine without JavaScript.
// \u00a0 is a space that does not break the line.

const TEXTS = {
  en: {
    title: 'Glimmerlings — a living ecosystem',
    language: 'Language',
    language_auto: 'System default',
    live: 'GLIMMERLINGS · LIVE',

    connecting: 'connecting…',
    connected: 'connected',
    disconnected: 'disconnected — retrying in 2s…',

    tick: 'tick',
    population: 'population',
    food: 'food',
    best_gen: 'best gen',
    avg_gen: 'avg gen',
    avg_energy: 'avg energy',
    avg_age: 'avg age',
    born: 'born',
    died: 'died',
    world_age: 'world age',
    chart_window: '~3 min window',
    age_hours: '{h}h {m}m',
    age_minutes: '{m}m {s}s',
    age_seconds: '{s}s',

    parameters: 'system parameters',
    parameters_source: 'static — read once from',
    network: 'neural network (the genome)',
    architecture: 'architecture',
    genome_size: 'genome size',
    weights: { one: '{n} weight', other: '{n} weights' },
    mutation_rate: 'mutation rate',
    per_weight: '{n}% / weight',
    mutation_strength: 'mutation strength',

    world_and_population: 'world & population',
    world_size: 'world size',
    tick_interval: 'tick interval',
    tick_interval_value: '{ms}ms (~{rate}/s)',
    population_bounds: 'population bounds',
    max_speed: 'max speed',
    speed_value: '{n}/tick',

    metabolism: 'metabolism & reproduction',
    start_energy: 'start energy',
    decay: 'decay / tick',
    gain_on_eat: 'gain on eat',
    eat_radius: 'eat radius',
    pixels: '{n}px',
    reproduce_at: 'reproduce at',
    energy_value: '{n} energy',
    reproduce_cost: 'reproduce cost',
    reproduce_chance: 'reproduce chance',
    per_tick: '{n}% / tick',

    food_cap: 'cap',
    food_initial: 'initial seed',
    food_spawn: 'spawn chance',

    missing_title: 'Page not found — Glimmerlings',
    missing: 'Nothing lives at this address.',
    missing_link: 'Back to the meadow',
  },
  pl: {
    title: 'Glimmerlings — żyjący ekosystem',
    language: 'Język',
    language_auto: 'Jak w systemie',
    live: 'GLIMMERLINGS · NA ŻYWO',

    connecting: 'łączenie…',
    connected: 'połączono',
    disconnected: 'rozłączono — kolejna próba za 2\u00a0s…',

    tick: 'krok',
    population: 'populacja',
    food: 'jedzenie',
    best_gen: 'maks. pokolenie',
    avg_gen: 'śr. pokolenie',
    avg_energy: 'śr. energia',
    avg_age: 'śr. wiek',
    born: 'narodziny',
    died: 'śmierci',
    world_age: 'wiek świata',
    chart_window: 'ostatnie ~3 min',
    age_hours: '{h}\u00a0godz. {m}\u00a0min',
    age_minutes: '{m}\u00a0min {s}\u00a0s',
    age_seconds: '{s}\u00a0s',

    parameters: 'parametry systemu',
    parameters_source: 'stałe — odczytane raz z',
    network: 'sieć neuronowa (genom)',
    architecture: 'budowa',
    genome_size: 'rozmiar genomu',
    weights: { one: '{n} waga', few: '{n} wagi', many: '{n} wag', other: '{n} wagi' },
    mutation_rate: 'częstość mutacji',
    per_weight: '{n}% na\u00a0wagę',
    mutation_strength: 'siła mutacji',

    world_and_population: 'świat i populacja',
    world_size: 'rozmiar świata',
    tick_interval: 'czas kroku',
    tick_interval_value: '{ms}\u00a0ms (~{rate}/s)',
    population_bounds: 'zakres populacji',
    max_speed: 'maks. prędkość',
    speed_value: '{n}/krok',

    metabolism: 'metabolizm i rozmnażanie',
    start_energy: 'energia na start',
    decay: 'ubytek / krok',
    gain_on_eat: 'zysk z jedzenia',
    eat_radius: 'zasięg jedzenia',
    pixels: '{n}\u00a0px',
    reproduce_at: 'próg rozmnażania',
    energy_value: '{n} energii',
    reproduce_cost: 'koszt rozmnażania',
    reproduce_chance: 'szansa rozmnażania',
    per_tick: '{n}% na\u00a0krok',

    food_cap: 'limit',
    food_initial: 'na start',
    food_spawn: 'szansa na nowe',

    missing_title: 'Nie ma takiej strony — Glimmerlings',
    missing: 'Pod tym adresem nic nie żyje.',
    missing_link: 'Wróć na łąkę',
  },
};

const LANGUAGE_KEY = 'glimmerlings.lang';

// `choice` is what the visitor picked, `preferred` what the browser asks for.
function pickLanguage(choice, preferred) {
  if (Object.hasOwn(TEXTS, choice ?? '')) return choice;
  return /^pl\b/i.test(preferred ?? '') ? 'pl' : 'en';
}

function translate(lang, key, params = {}) {
  let text = TEXTS[lang][key];
  if (typeof text === 'object') text = text[new Intl.PluralRules(lang).select(params.n)];
  return text.replace(/\{(\w+)\}/g, (_, name) =>
    typeof params[name] === 'number' ? formatNumber(lang, params[name]) : params[name]);
}

// Formatters are kept, because the statistics are written on every frame.
const formatters = new Map();
function formatNumber(lang, value, digits) {
  const id = `${lang}/${digits}`;
  if (!formatters.has(id)) {
    formatters.set(id, new Intl.NumberFormat(lang, {
      useGrouping: false, minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 3,
    }));
  }
  return formatters.get(id).format(value);
}

if (typeof module !== 'undefined') {
  module.exports = { TEXTS, pickLanguage, translate, formatNumber };
} else {
  let choice = null;
  try { choice = localStorage.getItem(LANGUAGE_KEY); } catch { /* storage is blocked: follow the browser */ }
  let lang;

  const apply = () => {
    lang = pickLanguage(choice, navigator.language);
    document.documentElement.lang = lang;
    for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = translate(lang, node.dataset.i18n);
    for (const node of document.querySelectorAll('[data-i18n-label]')) node.setAttribute('aria-label', translate(lang, node.dataset.i18nLabel));
    dispatchEvent(new Event('glimmerlings:language'));
  };

  window.tr = (key, params) => translate(lang, key, params);
  window.num = (value, digits) => formatNumber(lang, value, digits);

  const select = document.getElementById('language');
  if (select) {
    select.value = Object.hasOwn(TEXTS, choice ?? '') ? choice : 'auto';
    select.addEventListener('change', () => {
      choice = select.value === 'auto' ? null : select.value;
      try {
        if (choice) localStorage.setItem(LANGUAGE_KEY, choice);
        else localStorage.removeItem(LANGUAGE_KEY);
      } catch { /* storage is blocked: the choice lasts until the page is closed */ }
      apply();
    });
  }
  addEventListener('languagechange', apply);
  apply();
}
