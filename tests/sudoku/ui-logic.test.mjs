import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, hintPath, createRng } from '../../assets/sudoku/js/engine.js';
import { describe } from '../../assets/sudoku/js/hints.js';
import { load, save, streakOf, clearLegacy, DEFAULTS } from '../../assets/sudoku/js/storage.js';

test('her teknik eksiksiz bir Türkçe açıklama üretir', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    for (const level of ['zor', 'uzman']) {
      let { puzzle: values } = generate(level, createRng(seed));
      while (values.includes(0)) {
        const path = hintPath(values);
        for (const step of path) {
          seen.add(step.id);
          const { title, text } = describe(step);
          assert.ok(title && text);
          assert.doesNotMatch(title + text, /undefined|NaN|null/);
        }
        const { cell, digit } = path.at(-1).place;
        values = values.map((v, c) => (c === cell ? digit : v));
      }
    }
  }
  assert.ok(seen.size >= 7, [...seen].join());
});

test('seri: dün biten seri bugün de sürer, boşlukta kesilir', () => {
  const today = new Date(2026, 11, 24);
  assert.equal(streakOf(['2026-12-22', '2026-12-23'], today), 2);
  assert.equal(streakOf(['2026-12-21', '2026-12-23', '2026-12-24'], today), 2);
  assert.equal(streakOf(['2026-12-20'], today), 0);
});

test('bozuk kayıt oyunu çökertmez', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.deepEqual(load(), DEFAULTS);
  save({ ...DEFAULTS, game: { puzzle: [1] } });
  assert.equal(load().game, null);
  data.set('cini-sudoku', '{bozuk');
  assert.deepEqual(load(), DEFAULTS);
});

test('eski sudokunun kayıtları silinir, diğerleri kalır', () => {
  const data = new Map([['savedGame', '{}'], ['bestScore_easy', '90'], ['best2048', '512'], ['cini-sudoku', '{}']]);
  globalThis.localStorage = { removeItem: (k) => data.delete(k) };
  clearLegacy();
  assert.deepEqual([...data.keys()], ['best2048', 'cini-sudoku']);
});
