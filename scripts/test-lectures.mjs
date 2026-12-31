// Lecture audit: every module exactly 10 lectures + non-empty laws summary,
// core topic progressions hand-written, sample formulas correct.
import { buildCatalog } from '../src/catalog.js';
import { moduleLectures, moduleLaws, lectureTopics, CORE_TOPICS, CURRICULUM_SOURCES } from '../src/lectures-core.js';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } };
const mods = buildCatalog();
ok(mods.length === 1414, `modules=${mods.length}`);
let totalLectures = 0;
for (const m of mods) {
  const ls = moduleLectures(m);
  totalLectures += ls.length;
  ok(ls.length === 10, `${m.name} lectures=${ls.length}`);
  ok(new Set(ls.map((l) => l.title)).size === 10, `${m.name} duplicate lecture titles`);
  ok(ls.every((l) => l.objectives.length && l.sections.length >= 4 && l.keyPoints.length && l.reviewQuestions.length), `${m.name} empty lecture section`);
  const laws = moduleLaws(m);
  ok(laws.laws.length >= 3 && laws.laws.every((x) => x.name && x.formula && x.symbols && x.example), `${m.name} laws incomplete`);
  ok(laws.title.includes(m.semester), `${m.name} laws semester`);
}
ok(totalLectures === 14140, `totalLectures=${totalLectures}`);
// Core modules use hand-written progressions
for (const name of ['اقتصاد جزئي 01', 'محاسبة مالية 01', 'إحصاء 01', 'اقتصاد كلي 02', 'جباية المؤسسة 01']) {
  ok(CORE_TOPICS[name]?.length === 10, `core topics ${name}`);
}
const micro = mods.find((m) => m.name === 'اقتصاد جزئي 01');
ok(lectureTopics(micro)[3].includes('توازن السوق'), 'micro lecture 4 = market equilibrium');
// Sample formulas correct
const acct = moduleLaws(mods.find((m) => m.name === 'محاسبة التسيير'));
ok(acct.laws.some((x) => x.name.includes('نقطة التعادل') && x.formula.includes('التكاليف الثابتة')), 'break-even formula');
const stats = moduleLaws(mods.find((m) => m.name === 'إحصاء 01'));
ok(stats.laws.some((x) => x.name === 'المتوسط الحسابي' && x.formula.includes('Σxi / n')), 'mean formula');
const fin = moduleLaws(mods.find((m) => m.name === 'رياضيات مالية'));
ok(fin.laws.some((x) => x.name === 'القيمة الحالية' && x.formula.includes('(1 + i)ⁿ')), 'present value formula');
ok(CURRICULUM_SOURCES.length >= 10 && CURRICULUM_SOURCES.some(([, u]) => u.includes('univ-alger3')), 'sources list');
console.log(fails ? `LECTURES AUDIT FAILED (${fails})` : `LECTURES AUDIT OK modules=${mods.length} lectures=${totalLectures} (10/module) laws=all non-empty`);
process.exit(fails ? 1 : 0);
