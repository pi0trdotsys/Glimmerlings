const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'index.html'), 'utf8');

// The start screen's own script: the only inline script right after its markup.
const start = html.indexOf('<script>', html.indexOf('<div id="splash"')) + '<script>'.length;
const script = html.slice(start, html.indexOf('</script>', start));

// Runs that script against a minimal page.
function open({ storage = new Map(), blocked = false, reduced = false } = {}) {
  const listeners = { splash: {}, window: {} };
  const splash = {
    shown: false,
    removed: false,
    classList: { add: (name) => { if (name === 'on') splash.shown = true; } },
    remove: () => { splash.removed = true; },
    addEventListener: (type, fn) => { listeners.splash[type] = fn; },
  };
  const page = {
    document: { getElementById: (id) => (id === 'splash' ? splash : null) },
    matchMedia: () => ({ matches: reduced }),
    addEventListener: (type, fn) => { listeners.window[type] = fn; },
    removeEventListener: (type, fn) => { if (listeners.window[type] === fn) delete listeners.window[type]; },
  };
  Object.defineProperty(page, 'sessionStorage', {
    get() {
      if (blocked) throw new Error('storage is blocked');
      return {
        getItem: (key) => (storage.has(key) ? storage.get(key) : null),
        setItem: (key, value) => storage.set(key, String(value)),
      };
    },
  });
  vm.runInNewContext(script, page);
  return { splash, listeners };
}

test('the start screen appears once per tab, under its own key', () => {
  const storage = new Map();
  const first = open({ storage }).splash;
  assert.ok(first.shown && !first.removed);
  // Other pages can share the origin, so the key has to name this app.
  assert.deepEqual([...storage.keys()], ['glimmerlings.splash']);

  const second = open({ storage }).splash;
  assert.ok(second.removed && !second.shown);
});

test('blocked session storage does not break the start screen', () => {
  const { splash } = open({ blocked: true });
  assert.ok(splash.shown && !splash.removed);
});

test('reduced motion skips the start screen', () => {
  const { splash } = open({ reduced: true });
  assert.ok(splash.removed && !splash.shown);
});

test('a click, a key or the end of its own animation closes it', () => {
  for (const close of [
    ({ listeners }) => listeners.splash.click(),
    ({ listeners }) => listeners.window.keydown(),
    ({ listeners, splash }) => listeners.splash.animationend({ target: splash }),
  ]) {
    const page = open();
    close(page);
    assert.ok(page.splash.removed);
    assert.equal(page.listeners.window.keydown, undefined);
  }

  // Animations of the parts inside bubble up and must not end it early.
  const page = open();
  page.listeners.splash.animationend({ target: {} });
  assert.ok(!page.splash.removed);
});

test('CSS alone hides the start screen, within 0.9 s', () => {
  const rule = /#splash\s*\{([^}]*)\}/.exec(html);
  assert.ok(rule, 'no #splash rule');
  assert.match(rule[1], /display:\s*none/);

  const [, duration, delay] = /animation:\s*splash-out\s+([\d.]+)s\s+([\d.]+)s[^;]*\bboth\b/.exec(rule[1]);
  assert.ok(Number(duration) + Number(delay) <= 0.9 + 1e-9);
  assert.match(html, /@keyframes splash-out\s*\{\s*to\s*\{[^}]*visibility:\s*hidden/);
});
