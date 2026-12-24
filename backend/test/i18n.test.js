const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const frontend = path.join(__dirname, '..', '..', 'frontend');
const read = (name) => fs.readFileSync(path.join(frontend, name), 'utf8');
const { TEXTS, pickLanguage, translate, formatNumber } = require(path.join(frontend, 'i18n.js'));

const forms = (text) => (typeof text === 'object' ? Object.values(text) : [text]);
const params = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const pages = ['index.html', '404.html'];

test('both languages have the same texts, none empty, with the same parameters', () => {
  assert.deepEqual(Object.keys(TEXTS.pl).sort(), Object.keys(TEXTS.en).sort());
  for (const [key, english] of Object.entries(TEXTS.en)) {
    const polish = TEXTS.pl[key];
    assert.equal(typeof polish, typeof english, key);
    for (const form of [...forms(english), ...forms(polish)]) {
      assert.ok(form.trim(), `${key} is empty`);
      assert.deepEqual(params(form), params(forms(english)[0]), key);
    }
  }
});

test('every plural text has all the forms its language needs', () => {
  for (const lang of Object.keys(TEXTS)) {
    const needed = new Intl.PluralRules(lang).resolvedOptions().pluralCategories.slice().sort();
    for (const [key, text] of Object.entries(TEXTS[lang])) {
      if (typeof text === 'object') assert.deepEqual(Object.keys(text).sort(), needed, `${lang}.${key}`);
    }
  }
});

/** The page without everything between `start` and `end`; only for reading our own files in this test. */
function without(html, start, end) {
  const [before, ...rest] = html.split(start);
  return before + rest.map((part) => part.slice(part.indexOf(end) + end.length)).join('');
}

test('the pages carry the English texts, and no text without a key', () => {
  // Names stay the same in every language; the values are filled in by viewer.js.
  const names = new Set(['NullPointer Studio', 'Polski', 'English', '/config', '●', '⚙', '–']);
  for (const page of pages) {
    let html = read(page);
    for (const [start, end] of [['<!--', '-->'], ['<style', '</style>'], ['<script', '</script>'], ['<svg', '</svg>']]) {
      html = without(html, start, end);
    }
    for (const [, tag, text] of html.matchAll(/<([^<>]+)>([^<>]+)/g)) {
      const shown = text.trim().replaceAll('&amp;', '&');
      if (!shown || names.has(shown)) continue;
      const key = /data-i18n="(\w+)"/.exec(tag)?.[1];
      assert.ok(key, `${page}: "${shown}" has no data-i18n`);
      assert.equal(TEXTS.en[key], shown, `${page}: ${key}`);
    }
    for (const [tag] of html.matchAll(/<[^<>]*\b(?:aria-label|title|alt|placeholder)="[^<>]*>/g)) {
      const key = /data-i18n-label="(\w+)"/.exec(tag)?.[1];
      assert.equal(/aria-label="([^"]*)"/.exec(tag)?.[1], TEXTS.en[key], `${page}: ${tag}`);
    }
  }
});

test('every used text exists and every text is used', () => {
  const code = pages.map(read).join('') + read('viewer.js');
  const used = new Set([...code.matchAll(/data-i18n(?:-label)?="(\w+)"|(?:\btr|setStatus)\('(\w+)'/g)].map((m) => m[1] ?? m[2]));
  assert.deepEqual([...used].sort(), Object.keys(TEXTS.en).sort());
});

test('no Polish text outside the dictionary', () => {
  for (const file of [...pages, 'viewer.js']) assert.doesNotMatch(read(file), /[ąćęłńóśźż]/i, file);
});

test('the browser language decides until the visitor picks one', () => {
  assert.equal(pickLanguage(null, 'pl-PL'), 'pl');
  assert.equal(pickLanguage(null, 'pl'), 'pl');
  assert.equal(pickLanguage(null, 'en-US'), 'en');
  assert.equal(pickLanguage(null, 'de-DE'), 'en');
  assert.equal(pickLanguage(null, undefined), 'en');
  assert.equal(pickLanguage('en', 'pl-PL'), 'en');
  assert.equal(pickLanguage('pl', 'en-US'), 'pl');
  assert.equal(pickLanguage('toString', 'pl-PL'), 'pl');
});

test('plural forms and numbers follow the language', () => {
  assert.equal(translate('en', 'weights', { n: 1 }), '1 weight');
  assert.equal(translate('en', 'weights', { n: 68 }), '68 weights');
  assert.equal(translate('pl', 'weights', { n: 1 }), '1 waga');
  assert.equal(translate('pl', 'weights', { n: 23 }), '23 wagi');
  assert.equal(translate('pl', 'weights', { n: 68 }), '68 wag');
  assert.equal(translate('pl', 'speed_value', { n: 2.2 }), '2,2/krok');
  assert.equal(translate('en', 'speed_value', { n: 2.2 }), '2.2/tick');
  assert.equal(formatNumber('pl', 2, 1), '2,0');
  assert.equal(formatNumber('en', 24680), '24680');
});
