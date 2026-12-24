// Kayıtlar yalnızca bu tarayıcıda durur.
const KEY = 'cini-sudoku';

export const DEFAULTS = {
  game: null,
  options: { errors: true, clean: true },
  best: {},   // zorluk -> saniye
  played: {}, // zorluk -> biten oyun sayısı
  days: [],   // biten günlük bulmacalar (YYYY-AA-GG)
};

const isGrid = (a) => Array.isArray(a) && a.length === 81 && a.every(Number.isInteger);
const isGame = (g) => g && [g.puzzle, g.solution, g.values, g.notes].every(isGrid) && Number.isFinite(g.seconds);

export function load() {
  try {
    const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    return {
      ...saved,
      options: { ...DEFAULTS.options, ...saved.options },
      days: Array.isArray(saved.days) ? saved.days : [],
      game: isGame(saved.game) ? saved.game : null,
    };
  } catch (error) {
    console.warn('Kayıt okunamadı, yeni oyunla başlanıyor.', error);
    return DEFAULTS;
  }
}

// Önceki sudoku sayfasının bu tarayıcıda bıraktığı kayıtlar.
const LEGACY_KEYS = ['savedGame', ...['easy', 'medium', 'hard', 'expert'].map((d) => `bestScore_${d}`)];

export function clearLegacy() {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    console.warn('Eski kayıtlar silinemedi.', error);
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('Oyun kaydedilemedi.', error);
  }
}

export function streakOf(days, today) {
  const done = new Set(days);
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const back = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
  const start = done.has(key(today)) ? 0 : 1;
  let n = 0;
  while (done.has(key(back(start + n)))) n++;
  return n;
}
