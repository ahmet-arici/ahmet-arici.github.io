// Bulmaca motoru: üretme, tek çözüm denetimi ve insan mantığıyla çözme.
// Tahta 81 elemanlı dizidir (0 = boş). Adaylar 9 bitlik maskedir (bit 0 = rakam 1).

export const LEVELS = ['kolay', 'orta', 'zor', 'uzman'];

const ALL = 0x1ff;
const EASY_CLUES = 38;
const MAX_ATTEMPTS = 600;

const range = (n) => Array.from({ length: n }, (_, i) => i);
export const rowOf = (c) => Math.floor(c / 9);
export const colOf = (c) => c % 9;
export const boxOf = (c) => Math.floor(rowOf(c) / 3) * 3 + Math.floor(colOf(c) / 3);

// 0-8 satırlar, 9-17 sütunlar, 18-26 kutular
export const UNITS = [rowOf, colOf, boxOf].flatMap((key) =>
  range(9).map((u) => range(81).filter((c) => key(c) === u)));
export const PEERS = range(81).map((c) =>
  range(81).filter((p) => p !== c && (rowOf(p) === rowOf(c) || colOf(p) === colOf(c) || boxOf(p) === boxOf(c))));

const bit = (d) => 1 << (d - 1);
const popcount = (m) => { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; };
export const digitsOf = (m) => range(9).filter((i) => m & (1 << i)).map((i) => i + 1);

export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// En az adaylı hücreden başlayan geri izleme. `limit` kadar çözüm bulunca durur.
function search(values, limit, rng) {
  const grid = [...values];
  const rows = Array(9).fill(0), cols = Array(9).fill(0), boxes = Array(9).fill(0);
  for (let c = 0; c < 81; c++) {
    if (!grid[c]) continue;
    const b = bit(grid[c]);
    if ((rows[rowOf(c)] | cols[colOf(c)] | boxes[boxOf(c)]) & b) return [];
    rows[rowOf(c)] |= b; cols[colOf(c)] |= b; boxes[boxOf(c)] |= b;
  }
  const found = [];
  const step = () => {
    let best = -1, bestMask = 0, bestCount = 10;
    for (let c = 0; c < 81 && bestCount > 1; c++) {
      if (grid[c]) continue;
      const mask = ALL & ~(rows[rowOf(c)] | cols[colOf(c)] | boxes[boxOf(c)]);
      const n = popcount(mask);
      if (n === 0) return;
      if (n < bestCount) { best = c; bestMask = mask; bestCount = n; }
    }
    if (best < 0) { found.push([...grid]); return; }
    const r = rowOf(best), k = colOf(best), x = boxOf(best);
    const options = rng ? shuffled(digitsOf(bestMask), rng) : digitsOf(bestMask);
    for (const d of options) {
      const b = bit(d);
      grid[best] = d; rows[r] |= b; cols[k] |= b; boxes[x] |= b;
      step();
      grid[best] = 0; rows[r] ^= b; cols[k] ^= b; boxes[x] ^= b;
      if (found.length >= limit) return;
    }
  };
  step();
  return found;
}

export const countSolutions = (values, limit = 2) => search(values, limit).length;
export const solve = (values) => search(values, 1)[0] ?? null;

export function candidatesOf(values) {
  return values.map((v, c) => (v ? 0 : PEERS[c].reduce((m, p) => (values[p] ? m & ~bit(values[p]) : m), ALL)));
}

function combinations(list, n) {
  if (n === 0) return [[]];
  return list.flatMap((x, i) => combinations(list.slice(i + 1), n - 1).map((rest) => [x, ...rest]));
}

const eliminations = (cands, cells, mask) =>
  cells.flatMap((cell) => digitsOf(cands[cell] & mask).map((digit) => ({ cell, digit })));

/* ---- Teknikler: her biri bir adım ya da null döndürür ---- */

function hiddenSingle(cands) {
  for (const u of [...range(9).map((i) => i + 18), ...range(18)]) {
    for (let d = 1; d <= 9; d++) {
      const spots = UNITS[u].filter((c) => cands[c] & bit(d));
      if (spots.length === 1) {
        return { id: 'gizli-tek', level: 1, unit: u, cells: spots, digits: [d], place: { cell: spots[0], digit: d }, elim: [] };
      }
    }
  }
  return null;
}

function nakedSingle(cands) {
  const cell = cands.findIndex((m) => popcount(m) === 1);
  if (cell < 0) return null;
  const digit = digitsOf(cands[cell])[0];
  return { id: 'tek-aday', level: 1, unit: null, cells: [cell], digits: [digit], place: { cell, digit }, elim: [] };
}

function lockedCandidates(cands) {
  for (let u = 0; u < 27; u++) {
    for (let d = 1; d <= 9; d++) {
      const spots = UNITS[u].filter((c) => cands[c] & bit(d));
      if (spots.length < 2 || spots.length > 3) continue;
      const others = u >= 18 ? [rowOf, (c) => colOf(c) + 9] : [(c) => boxOf(c) + 18];
      for (const key of others) {
        const target = key(spots[0]);
        if (!spots.every((c) => key(c) === target)) continue;
        const elim = eliminations(cands, UNITS[target].filter((c) => !spots.includes(c)), bit(d));
        if (elim.length) return { id: 'kilitli', level: 2, unit: u, target, cells: spots, digits: [d], place: null, elim };
      }
    }
  }
  return null;
}

const nakedSet = (n, level) => (cands) => {
  for (let u = 0; u < 27; u++) {
    const open = UNITS[u].filter((c) => cands[c]);
    if (open.length <= n) continue;
    for (const cells of combinations(open.filter((c) => popcount(cands[c]) <= n), n)) {
      const mask = cells.reduce((m, c) => m | cands[c], 0);
      if (popcount(mask) !== n) continue;
      const elim = eliminations(cands, open.filter((c) => !cells.includes(c)), mask);
      if (elim.length) return { id: `acik-${n}`, level, unit: u, cells, digits: digitsOf(mask), place: null, elim };
    }
  }
  return null;
};

const hiddenSet = (n, level) => (cands) => {
  for (let u = 0; u < 27; u++) {
    const open = UNITS[u].filter((c) => cands[c]);
    if (open.length <= n) continue;
    const digits = range(9).map((i) => i + 1).filter((d) => {
      const k = open.filter((c) => cands[c] & bit(d)).length;
      return k >= 2 && k <= n;
    });
    for (const set of combinations(digits, n)) {
      const mask = set.reduce((m, d) => m | bit(d), 0);
      const cells = open.filter((c) => cands[c] & mask);
      if (cells.length !== n) continue;
      const elim = eliminations(cands, cells, ALL & ~mask);
      if (elim.length) return { id: `gizli-${n}`, level, unit: u, cells, digits: set, place: null, elim };
    }
  }
  return null;
};

const fish = (n) => (cands) => {
  for (const [base, across, offset] of [[0, colOf, 9], [9, rowOf, 0]]) {
    for (let d = 1; d <= 9; d++) {
      const lines = range(9)
        .map((i) => UNITS[base + i].filter((c) => cands[c] & bit(d)))
        .filter((s) => s.length >= 2 && s.length <= n);
      for (const combo of combinations(lines, n)) {
        const cells = combo.flat();
        const covers = [...new Set(cells.map(across))];
        if (covers.length !== n) continue;
        const elim = eliminations(cands, covers.flatMap((k) => UNITS[offset + k]).filter((c) => !cells.includes(c)), bit(d));
        if (elim.length) {
          return { id: n === 2 ? 'x-kanat' : 'kilic-baligi', level: 3, unit: null, byRow: base === 0, cells, digits: [d], place: null, elim };
        }
      }
    }
  }
  return null;
};

function xyWing(cands) {
  const pairs = range(81).filter((c) => popcount(cands[c]) === 2);
  for (const pivot of pairs) {
    const wings = pairs.filter((c) => PEERS[pivot].includes(c) && popcount(cands[c] & cands[pivot]) === 1);
    for (const [a, b] of combinations(wings, 2)) {
      const z = cands[a] & cands[b] & ~cands[pivot];
      if (popcount(z) !== 1 || (cands[a] & cands[pivot]) === (cands[b] & cands[pivot])) continue;
      const elim = eliminations(cands, PEERS[a].filter((c) => c !== pivot && PEERS[b].includes(c)), z);
      if (elim.length) return { id: 'xy-kanat', level: 3, unit: null, cells: [pivot, a, b], digits: digitsOf(z), place: null, elim };
    }
  }
  return null;
}

const TECHNIQUES = [
  hiddenSingle, nakedSingle,
  lockedCandidates, nakedSet(2, 2), hiddenSet(2, 2),
  nakedSet(3, 3), hiddenSet(3, 3), fish(2), xyWing, fish(3),
];

export function findStep(cands) {
  for (const technique of TECHNIQUES) {
    const step = technique(cands);
    if (step) return step;
  }
  return null;
}

function applyStep(values, cands, step) {
  if (step.place) {
    const { cell, digit } = step.place;
    return {
      values: values.map((v, c) => (c === cell ? digit : v)),
      cands: cands.map((m, c) => (c === cell ? 0 : PEERS[cell].includes(c) ? m & ~bit(digit) : m)),
    };
  }
  const cut = step.elim.reduce((map, e) => map.set(e.cell, (map.get(e.cell) ?? 0) | bit(e.digit)), new Map());
  return { values, cands: cands.map((m, c) => m & ~(cut.get(c) ?? 0)) };
}

// Bulmacayı yalnızca mantıkla çözer; gereken en zor tekniğin düzeyini verir.
export function grade(puzzle) {
  let state = { values: puzzle, cands: candidatesOf(puzzle) };
  let level = 0;
  while (state.values.includes(0)) {
    const step = findStep(state.cands);
    if (!step) return { solved: false, level, values: state.values };
    level = Math.max(level, step.level);
    state = applyStep(state.values, state.cands, step);
  }
  return { solved: true, level, values: state.values };
}

// Bir sonraki rakama götüren adımlar. Son adım her zaman bir yerleştirmedir.
export function hintPath(values) {
  let state = { values, cands: candidatesOf(values) };
  const steps = [];
  for (;;) {
    const step = findStep(state.cands);
    if (!step) return null;
    steps.push(step);
    if (step.place) return pruned(steps, values);
    state = applyStep(state.values, state.cands, step);
  }
}

// Sonuca katkısı olmayan elemeleri atar; kalan zincir baştan doğrulanır.
function pruned(steps, values) {
  const last = steps.at(-1);
  const holds = (chain) => {
    const end = chain.reduce((s, x) => applyStep(s.values, s.cands, x), { values, cands: candidatesOf(values) });
    const { cell, digit } = last.place;
    if (last.id === 'tek-aday') return end.cands[cell] === bit(digit);
    return UNITS[last.unit].every((c) => c === cell || !(end.cands[c] & bit(digit)));
  };
  let chain = steps.slice(0, -1);
  if (holds([])) return [last];
  for (const step of [...chain].reverse()) {
    const without = chain.filter((s) => s !== step);
    if (holds(without) && replays(without, values)) chain = without;
  }
  return [...chain, last];
}

// Kalan her elemenin, önceki adımlardan sonra hâlâ bulunabildiğini denetler.
function replays(chain, values) {
  let state = { values, cands: candidatesOf(values) };
  for (const step of chain) {
    const again = TECHNIQUES.map((t) => t(state.cands)).filter(Boolean)
      .some((s) => s.id === step.id && s.cells.join() === step.cells.join());
    if (!again) return false;
    state = applyStep(state.values, state.cands, step);
  }
  return true;
}

function carve(solution, rng, minClues) {
  let puzzle = solution;
  let clues = 81;
  for (const c of shuffled(range(41), rng)) {
    const pair = c === 40 ? [40] : [c, 80 - c];
    if (clues - pair.length < minClues) continue;
    const next = puzzle.map((v, i) => (pair.includes(i) ? 0 : v));
    if (countSolutions(next) === 1) { puzzle = next; clues -= pair.length; }
  }
  return puzzle;
}

const WANTED = { kolay: 1, orta: 1, zor: 2, uzman: 3 };

export function generate(level, rng = Math.random) {
  if (!LEVELS.includes(level)) throw new Error(`Bilinmeyen zorluk: ${level}`);
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const solution = search(Array(81).fill(0), 1, rng)[0];
    const puzzle = carve(solution, rng, level === 'kolay' ? EASY_CLUES : 17);
    const result = grade(puzzle);
    if (result.solved && result.level === WANTED[level]) return { level, puzzle, solution };
  }
  throw new Error('Bulmaca üretilemedi');
}

/* ---- Günün bulmacası ---- */

const WEEK = ['uzman', 'kolay', 'kolay', 'orta', 'orta', 'zor', 'zor']; // pazar = 0

export const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function daily(date) {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return { ...generate(WEEK[date.getDay()], createRng(seed)), date: dateKey(date) };
}
