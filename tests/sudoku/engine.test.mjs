import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, UNITS, countSolutions, solve, generate, grade, hintPath, createRng, daily, candidatesOf, findStep } from '../../assets/sudoku/js/engine.js';

const parse = (s) => [...s].map(Number);
const KNOWN = parse('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
const KNOWN_SOLUTION = parse('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
const WANTED = { kolay: 1, orta: 1, zor: 2, uzman: 3 };

test('bilinen bulmacayı doğru çözer', () => {
  assert.deepEqual(solve(KNOWN), KNOWN_SOLUTION);
  assert.deepEqual(grade(KNOWN).values, KNOWN_SOLUTION);
});

test('çelişkili ve çok çözümlü tahtaları ayırt eder', () => {
  assert.equal(countSolutions(parse('55' + '0'.repeat(79))), 0);
  assert.equal(countSolutions(Array(81).fill(0)), 2);
});

test('bilinmeyen zorlukta hata verir', () => assert.throws(() => generate('imkansız'), /Bilinmeyen zorluk/));

for (const level of LEVELS) {
  test(`${level}: tek çözümlü, simetrik ve istenen düzeyde`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { puzzle, solution } = generate(level, createRng(seed));
      assert.equal(countSolutions(puzzle), 1);
      assert.ok(UNITS.every((u) => new Set(u.map((c) => solution[c])).size === 9));
      assert.ok(puzzle.every((v, c) => (v === 0 || v === solution[c]) && !v === !puzzle[80 - c]));
      assert.deepEqual({ solved: grade(puzzle).solved, level: grade(puzzle).level }, { solved: true, level: WANTED[level] });
    }
  });
  test(`${level}: ipuçları baştan sona doğru rakama götürür`, () => {
    for (let seed = 1; seed <= 5; seed++) {
      const { puzzle, solution } = generate(level, createRng(seed));
      let values = puzzle;
      while (values.includes(0)) {
        const path = hintPath(values);
        assert.ok(path, 'ipucu bulunmalı');
        for (const s of path) assert.ok(s.elim.every((e) => solution[e.cell] !== e.digit), `${s.id} doğru rakamı eledi`);
        const { cell, digit } = path.at(-1).place;
        assert.equal(digit, solution[cell]);
        values = values.map((v, c) => (c === cell ? digit : v));
      }
    }
  });
}

test('günün bulmacası aynı gün aynı, ertesi gün farklı', () => {
  assert.deepEqual(daily(new Date(2026, 11, 24, 1)), daily(new Date(2026, 11, 24, 23)));
  assert.notDeepEqual(daily(new Date(2026, 11, 24)).puzzle, daily(new Date(2026, 11, 25)).puzzle);
});

test('dolu tahtada adım yoktur', () => assert.equal(findStep(candidatesOf(KNOWN_SOLUTION)), null));
