// Motorun bulduğu adımı Türkçe anlatır.
import { UNITS, rowOf, colOf } from './engine.js';

const unitName = (u) => (u < 9 ? `${u + 1}. satır` : u < 18 ? `${u - 8}. sütun` : `${u - 17}. kutu`);
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} ve ${list.at(-1)}`);
const COUNT = { 2: 'iki', 3: 'üç' };
const SET = { 2: 'ikili', 3: 'üçlü' };

const WRITERS = {
  'gizli-tek': (s) => ['Tek yer', `Bölge: ${unitName(s.unit)}. Burada ${s.digits[0]} yazılabilecek tek hücre işaretli olan.`],
  'tek-aday': (s) => ['Tek aday', `İşaretli hücreye ${s.digits[0]} dışında yazılabilecek rakam kalmadı.`],
  kilitli: (s) => ['Kilitli aday', `Bölge: ${unitName(s.unit)}. Burada ${s.digits[0]} yalnızca işaretli hücrelere gelebilir ve bunların hepsi aynı zamanda şu bölgede: ${unitName(s.target)}. O bölgedeki kırmızı hücrelere ${s.digits[0]} yazılamaz.`],
  'x-kanat': (s) => ['X kanadı', `${s.digits[0]} rakamı iki ${s.byRow ? 'satırda da aynı iki sütuna' : 'sütunda da aynı iki satıra'} sıkıştı. Kırmızı hücrelere ${s.digits[0]} yazılamaz.`],
  'kilic-baligi': (s) => ['Kılıç balığı', `${s.digits[0]} rakamı üç ${s.byRow ? 'satırda aynı üç sütuna' : 'sütunda aynı üç satıra'} sıkıştı. Kırmızı hücrelere ${s.digits[0]} yazılamaz.`],
  'xy-kanat': (s) => ['XY kanadı', `İşaretli üç hücrede ikişer aday var. Ortak hücreye hangisi gelirse gelsin, uçlardan biri ${s.digits[0]} olur. İkisini de gören kırmızı hücrelere ${s.digits[0]} yazılamaz.`],
};

function describeSet(s) {
  const [kind, n] = s.id.split('-');
  const where = `Bölge: ${unitName(s.unit)}.`;
  return kind === 'acik'
    ? [`Açık ${SET[n]}`, `${where} İşaretli ${COUNT[n]} hücreye yalnızca ${and(s.digits)} gelebilir. Bu rakamlar kırmızı hücrelere yazılamaz.`]
    : [`Gizli ${SET[n]}`, `${where} ${and(s.digits)} yalnızca işaretli ${COUNT[n]} hücreye sığıyor. Bu hücrelere başka rakam yazılamaz.`];
}

export function describe(step) {
  const [title, text] = (WRITERS[step.id] ?? describeSet)(step);
  const cut = [...new Set(step.elim.map((e) => e.cell))].filter((c) => !step.cells.includes(c));
  return { title, text, focus: step.cells, cut, zone: step.unit === null ? [] : UNITS[step.unit] };
}

export const cellName = (c) => `${rowOf(c) + 1}. satır ${colOf(c) + 1}. sütun`;
