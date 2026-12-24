import { LEVELS, PEERS, UNITS, rowOf, colOf, candidatesOf, hintPath, dateKey } from './engine.js';
import { tileSvg } from './motif.js';
import { describe, cellName } from './hints.js';
import { load, save, streakOf, clearLegacy } from './storage.js';
import { printGames } from './print.js';

const $ = (id) => document.getElementById(id);
const LABELS = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor', uzman: 'Uzman' };
const HISTORY_LIMIT = 300;
const bit = (d) => 1 << (d - 1);
const format = (s) => {
  const parts = [Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0'));
  return (s >= 3600 ? [Math.floor(s / 3600), ...parts] : parts).join(':');
};

let store = load();
let ui = { selected: 40, notes: false, paused: false, busy: false, hint: null, hintIndex: 0, reveal: false, history: [] };
const cells = [];

/* ---- Arka planda bulmaca üretimi ---- */
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const waiting = new Map();
let requestId = 0;
const settle = ({ id, result, error }) => {
  const promise = waiting.get(id);
  waiting.delete(id);
  if (error) promise?.reject(new Error(error)); else promise?.resolve(result);
};
worker.onmessage = ({ data }) => settle(data);
worker.onerror = () => [...waiting.keys()].forEach((id) => settle({ id, error: 'Bulmaca üretici başlatılamadı' }));
const request = (message) => new Promise((resolve, reject) => {
  waiting.set(++requestId, { resolve, reject });
  worker.postMessage({ ...message, id: requestId });
});

/* ---- Durum ---- */
const game = () => store.game;
const isDone = () => Boolean(game()?.done);
const canPlay = () => game() && !isDone() && !ui.paused && !ui.busy;
const setUi = (patch) => { ui = { ...ui, ...patch }; render(); };
const setStore = (patch) => { store = { ...store, ...patch }; save(store); };
const setGame = (patch) => setStore({ game: { ...game(), ...patch } });

async function startGame(kind) {
  setUi({ busy: true, hint: null, paused: false, history: [], reveal: false });
  try {
    const made = await request(kind === 'daily' ? { kind, time: Date.now() } : { kind: 'level', level: kind });
    setStore({ game: { ...made, date: made.date ?? null, values: made.puzzle, notes: Array(81).fill(0), seconds: 0, mistakes: 0, hints: 0, done: false } });
    setUi({ busy: false, selected: made.puzzle.indexOf(0) });
    say(`Yeni oyun hazır: ${gameName()}`);
  } catch (error) {
    console.error(error);
    setUi({ busy: false });
    $('levelName').textContent = 'Bulmaca hazırlanamadı. Sayfayı yenileyip tekrar dene.';
  }
}

async function askNewGame(kind) {
  if (ui.busy) return;
  const started = game() && !isDone() && game().values.some((v, c) => v !== game().puzzle[c]);
  if (started) {
    $('confirmDlg').returnValue = 'no';
    $('confirmDlg').showModal();
    await new Promise((r) => $('confirmDlg').addEventListener('close', r, { once: true }));
    if ($('confirmDlg').returnValue !== 'yes') return;
  }
  startGame(kind);
}

function commit(values, notes, extra = {}) {
  const { values: oldValues, notes: oldNotes } = game();
  ui = { ...ui, hint: null, history: [...ui.history, { values: oldValues, notes: oldNotes }].slice(-HISTORY_LIMIT) };
  setGame({ values, notes, ...extra });
  if (values.every((v, c) => v === game().solution[c])) finish();
  render();
}

function place(cell, digit, extra = {}) {
  const { puzzle, solution, values, notes, mistakes } = game();
  if (puzzle[cell]) return;
  const next = values[cell] === digit ? 0 : digit;
  const wrong = next && next !== solution[cell];
  const cleaned = notes.map((m, c) =>
    (c === cell ? 0 : next && !wrong && store.options.clean && PEERS[cell].includes(c) ? m & ~bit(next) : m));
  if (wrong && store.options.errors) say(`${next} buraya uymuyor`);
  commit(values.map((v, c) => (c === cell ? next : v)), cleaned, { mistakes: mistakes + (wrong ? 1 : 0), ...extra });
}

function enter(digit) {
  if (!canPlay()) return;
  const { puzzle, values, notes } = game();
  const cell = ui.selected;
  if (puzzle[cell]) return;
  if (!ui.notes) { place(cell, digit); return; }
  if (!values[cell]) commit(values, notes.map((m, c) => (c === cell ? m ^ bit(digit) : m)));
}

function erase() {
  if (!canPlay()) return;
  const { puzzle, values, notes } = game();
  const cell = ui.selected;
  if (puzzle[cell] || (!values[cell] && !notes[cell])) return;
  commit(values.map((v, c) => (c === cell ? 0 : v)), notes.map((m, c) => (c === cell ? 0 : m)));
}

function undo() {
  if (!canPlay() || !ui.history.length) return;
  setGame(ui.history.at(-1));
  setUi({ history: ui.history.slice(0, -1), hint: null });
}

function autoNotes() {
  if (canPlay()) commit(game().values, candidatesOf(game().values));
}

function finish() {
  const { level, seconds, date, hints } = game();
  // İpucuyla biten oyun en iyi süre sayılmaz.
  const isRecord = hints === 0 && (store.best[level] === undefined || seconds < store.best[level]);
  setStore({
    game: { ...game(), done: true, isRecord },
    best: isRecord ? { ...store.best, [level]: seconds } : store.best,
    played: { ...store.played, [level]: (store.played[level] ?? 0) + 1 },
    days: date && !store.days.includes(date) ? [...store.days, date] : store.days,
  });
  say(`Bulmaca tamamlandı. Süre ${format(seconds)}`);
}

/* ---- İpucu ---- */
function openHint() {
  if (!canPlay() || ui.hint) return;
  const { values, solution, hints } = game();
  const wrong = values.flatMap((v, c) => (v && v !== solution[c] ? [c] : []));
  const views = wrong.length
    ? [{ title: 'Önce bunu düzelt', text: wrong.length === 1 ? 'Kırmızı hücredeki rakam yanlış.' : `Kırmızı ${wrong.length} hücredeki rakamlar yanlış.`, focus: [], cut: wrong, zone: [], clear: wrong }]
    : hintPath(values).map((step) => ({ ...describe(step), place: step.place }));
  setGame({ hints: hints + 1 });
  setUi({ hint: views, hintIndex: 0 });
}

function advanceHint() {
  const view = ui.hint?.[ui.hintIndex];
  if (!view || !canPlay()) return;
  if (view.clear) {
    commit(game().values.map((v, c) => (view.clear.includes(c) ? 0 : v)), game().notes);
  } else if (view.place) {
    ui = { ...ui, selected: view.place.cell };
    place(view.place.cell, view.place.digit);
  } else {
    setUi({ hintIndex: ui.hintIndex + 1 });
  }
}

/* ---- Çizim ---- */
const gameName = () => (game()?.date ? `Günün bulmacası, ${LABELS[game().level]}` : LABELS[game()?.level] ?? '');
const say = (text) => { $('live').textContent = text; };

function buildBoard() {
  for (let b = 0; b < 9; b++) {
    const box = document.createElement('div');
    box.className = 'box';
    box.style.setProperty('--b', b);
    box.innerHTML = tileSvg();
    for (const c of UNITS[18 + b]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.dataset.cell = c;
      button.innerHTML = `<span class="val"></span><span class="notes">${'<i></i>'.repeat(9)}</span>`;
      cells[c] = button;
      box.append(button);
    }
    $('board').append(box);
  }
  $('pad').innerHTML = Array.from({ length: 9 }, (_, i) => `<button type="button" data-digit="${i + 1}"><b>${i + 1}</b><small></small></button>`).join('');
  $('levels').innerHTML = `<button type="button" data-kind="daily">Bugün</button>${LEVELS.map((l) => `<button type="button" data-kind="${l}">${LABELS[l]}</button>`).join('')}`;
  $('printLevel').innerHTML = LEVELS.map((l) => `<option value="${l}">${LABELS[l]}</option>`).join('');
}

function renderCell(c, view) {
  const { puzzle, solution, values, notes } = game();
  const sel = ui.selected;
  const value = values[c];
  const active = !isDone() && !ui.hint;
  const wrong = value && value !== solution[c] && (store.options.errors || view?.cut.includes(c));
  const el = cells[c];
  const set = (name, on) => el.classList.toggle(name, Boolean(on));
  set('given', puzzle[c]);
  set('wrong', wrong);
  set('selected', active && c === sel);
  set('peer', active && PEERS[sel].includes(c));
  set('same', active && value && value === values[sel] && c !== sel);
  set('zone', view?.zone.includes(c));
  set('focus', view?.focus.includes(c));
  set('cut', view?.cut.includes(c));
  el.tabIndex = c === sel ? 0 : -1;
  el.firstChild.textContent = value || '';
  const mask = value ? 0 : notes[c];
  [...el.lastChild.children].forEach((n, i) => {
    n.textContent = mask & (1 << i) ? i + 1 : '';
    n.classList.toggle('hit', active && values[sel] === i + 1);
  });
  const state = value ? `${value}${puzzle[c] ? ', verilen' : ''}${wrong ? ', yanlış' : ''}` : 'boş';
  el.setAttribute('aria-label', `${cellName(c)}, ${state}`);
}

function renderPad() {
  const { values } = game();
  for (const button of $('pad').children) {
    const digit = Number(button.dataset.digit);
    const left = Math.max(0, 9 - values.filter((v) => v === digit).length);
    button.disabled = !canPlay() || (left === 0 && !ui.notes);
    button.lastChild.textContent = left || '';
    button.setAttribute('aria-label', `${digit}, ${left} tane kaldı`);
  }
}

function renderHint(view) {
  $('hint').hidden = !view;
  if (!view) return;
  const steps = ui.hint.length;
  $('hintTitle').textContent = steps > 1 ? `${view.title} (${ui.hintIndex + 1}/${steps})` : view.title;
  $('hintText').textContent = view.text;
  $('hintNext').textContent = view.clear ? 'Yanlışları sil' : view.place ? `${view.place.digit} yaz` : 'Sonraki adım';
}

function renderWon() {
  $('won').hidden = !isDone();
  if (!isDone()) return;
  const { seconds, mistakes, hints, isRecord } = game();
  const extras = [mistakes ? `${mistakes} hata` : 'hatasız', hints ? `${hints} ipucu` : 'ipucusuz'].join(', ');
  $('wonText').textContent = `Süre ${format(seconds)}, ${extras}.${isRecord ? ' Bu zorlukta en iyi süren.' : ''}`;
  $('revealBtn').textContent = ui.reveal ? 'Panoyu göster' : 'Rakamları göster';
}

function render() {
  const current = game();
  document.body.classList.toggle('busy', ui.busy);
  document.body.classList.toggle('paused', ui.paused);
  document.body.classList.toggle('done', isDone() && !ui.reveal && !ui.busy);
  $('themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? 'Açık' : 'Koyu';
  $('optErrors').checked = store.options.errors;
  $('optClean').checked = store.options.clean;
  $('levelName').textContent = ui.busy ? 'Bulmaca hazırlanıyor…' : gameName();
  $('veil').hidden = !ui.paused;
  if (!current) return;

  const view = ui.hint?.[ui.hintIndex];
  cells.forEach((_, c) => renderCell(c, view));
  [...$('board').children].forEach((box, b) =>
    box.classList.toggle('glazed', UNITS[18 + b].every((c) => current.values[c] === current.solution[c])));
  renderPad();
  renderHint(view);
  renderWon();
  renderClock();
  $('mistakes').textContent = store.options.errors && current.mistakes ? `${current.mistakes} hata` : '';
  $('veilText').textContent = `${gameName()}, ${format(current.seconds)}`;
  $('undoBtn').disabled = !canPlay() || !ui.history.length;
  for (const id of ['eraseBtn', 'notesBtn', 'hintBtn', 'autoNotesBtn']) $(id).disabled = !canPlay();
  $('pauseBtn').disabled = isDone() || ui.busy;
  $('pauseLabel').textContent = ui.paused ? 'Devam et' : 'Duraklat';
  $('notesBtn').setAttribute('aria-pressed', ui.notes);
  $('pad').classList.toggle('noting', ui.notes);
  for (const b of $('levels').children) {
    b.setAttribute('aria-pressed', current.date ? b.dataset.kind === 'daily' : b.dataset.kind === current.level);
    b.disabled = ui.busy;
  }
}

const renderClock = () => { $('clock').textContent = format(game()?.seconds ?? 0); };

function renderStats() {
  const rows = LEVELS.map((l) => `<tr><th scope="row">${LABELS[l]}</th><td>${Number(store.played[l]) || 0}</td><td>${store.best[l] === undefined ? '–' : format(Number(store.best[l]))}</td></tr>`);
  $('statsTable').innerHTML = `<thead><tr><th scope="col">Zorluk</th><th scope="col">Biten</th><th scope="col">En iyi süre</th></tr></thead><tbody>${rows.join('')}</tbody>`;
  const n = streakOf(store.days, new Date());
  $('streak').textContent = n ? `Günün bulmacasını ${n} gündür üst üste çözüyorsun.` : 'Günün bulmacasını her gün çözerek seri başlatabilirsin.';
}

/* ---- Olaylar ---- */
function select(cell) {
  if (ui.paused || ui.busy) return;
  setUi({ selected: cell });
  cells[cell].focus({ preventScroll: true });
}

const MOVES = {
  ArrowUp: (c) => (c + 72) % 81,
  ArrowDown: (c) => (c + 9) % 81,
  ArrowLeft: (c) => rowOf(c) * 9 + ((colOf(c) + 8) % 9),
  ArrowRight: (c) => rowOf(c) * 9 + ((colOf(c) + 1) % 9),
};
const toggleNotes = () => { if (canPlay()) setUi({ notes: !ui.notes }); };
const togglePause = (paused = !ui.paused) => { if (game() && !isDone() && !ui.busy) setUi({ paused }); };
const SHORTCUTS = { n: toggleNotes, h: openHint, p: () => togglePause(), backspace: erase, delete: erase, 0: erase };

function onKey(event) {
  if (document.querySelector('dialog[open]') || event.target.matches('input, select, summary')) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && key === 'z') { event.preventDefault(); undo(); return; }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (MOVES[event.key]) { event.preventDefault(); select(MOVES[event.key](ui.selected)); return; }
  if (/^[1-9]$/.test(key)) { event.preventDefault(); enter(Number(key)); return; }
  if (key === 'escape' && ui.hint) { setUi({ hint: null }); return; }
  if (SHORTCUTS[key]) { event.preventDefault(); SHORTCUTS[key](); }
}

async function onPrint() {
  if ($('printDlg').returnValue !== 'print') return;
  const level = $('printLevel').value;
  $('printBtn').disabled = true;
  $('printBtn').textContent = 'Hazırlanıyor…';
  try {
    const games = await Promise.all(Array.from({ length: Number($('printCount').value) }, () => request({ kind: 'level', level })));
    printGames($('sheet'), games, LABELS[level].toLocaleLowerCase('tr'), $('printSolutions').checked);
  } catch (error) {
    console.error(error);
    say('Yazdırma hazırlanamadı');
  } finally {
    $('printBtn').disabled = false;
    $('printBtn').textContent = 'Yazdır';
  }
}

function bind() {
  const on = (id, fn, type = 'click') => $(id).addEventListener(type, fn);
  on('board', (e) => { const el = e.target.closest('.cell'); if (el) select(Number(el.dataset.cell)); });
  on('pad', (e) => { const el = e.target.closest('button'); if (el) enter(Number(el.dataset.digit)); });
  on('levels', (e) => { const el = e.target.closest('button'); if (el) askNewGame(el.dataset.kind); });
  on('undoBtn', undo);
  on('eraseBtn', erase);
  on('notesBtn', toggleNotes);
  on('hintBtn', openHint);
  on('hintNext', advanceHint);
  on('hintClose', () => setUi({ hint: null }));
  on('autoNotesBtn', autoNotes);
  on('pauseBtn', () => togglePause());
  on('resumeBtn', () => togglePause(false));
  on('againBtn', () => startGame(game().level));
  on('revealBtn', () => setUi({ reveal: !ui.reveal }));
  on('statsBtn', () => { renderStats(); $('statsDlg').showModal(); });
  on('printBtn', () => { $('printDlg').returnValue = 'no'; $('printDlg').showModal(); });
  on('printDlg', onPrint, 'close');
  on('optErrors', (e) => { setStore({ options: { ...store.options, errors: e.target.checked } }); render(); }, 'change');
  on('optClean', (e) => { setStore({ options: { ...store.options, clean: e.target.checked } }); render(); }, 'change');
  on('themeBtn', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('tema', theme); } catch (error) { console.warn('Tema kaydedilemedi.', error); }
    render();
  });
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
  setInterval(() => {
    if (!canPlay() || document.querySelector('dialog[open]')) return;
    setGame({ seconds: game().seconds + 1 });
    renderClock();
  }, 1000);
}

clearLegacy();
buildBoard();
bind();
const staleDaily = game()?.date && game().date !== dateKey(new Date());
if (game() && !staleDaily) setUi({ selected: Math.max(0, game().values.indexOf(0)) });
else startGame('kolay');
