// SEGC v2.4 deep audit — triple verification of laws + lectures completeness.
// 1) Symbolic: formula present, symbols defined, glossary covers every symbol,
//    at least one defined symbol appears in the formula (quantitative banks).
// 2) Numeric: every calc expression is recomputed and compared to expect.
// 3) Dimension: every law carries a unit/dimension label.
// Plus: every semester complete (modules × 20 lectures, no gaps/duplicates),
// laws counts honest (toward 50, never padded), specialty structure intact.
import { buildCatalog } from '../src/catalog.js';
import {
  moduleLectures, moduleLaws, lectureTopics, CORE_TOPICS, CURRICULUM_SOURCES, LAW_BANKS, parseSymbols,
} from '../src/lectures-core.js';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; if (fails <= 30) console.log('FAIL', msg); } };
const mods = buildCatalog();
ok(mods.length === 1438, `modules=${mods.length}`);

// ---- Bank-level triple verification ----
let bankLaws = 0; let numericChecked = 0; let symbolicChecked = 0; let unitChecked = 0;
for (const [bank, entries] of Object.entries(LAW_BANKS)) {
  ok(new Set(entries.map((x) => x[0])).size === entries.length, `${bank} duplicate law names`);
  for (const [name, formula, symbols, example, calc, expect, unit] of entries) {
    bankLaws++;
    ok(name && formula && symbols && example, `${bank}/${name} incomplete`);
    // 1 symbolic
    const parsed = parseSymbols(symbols);
    if (bank !== 'law' && bank !== 'language' && !symbols.startsWith('—')) {
      ok(parsed.length >= 1, `${bank}/${name} no symbols defined`);
      ok(parsed.some((p) => formula.includes(p.symbol)), `${bank}/${name} no defined symbol in formula`);
      symbolicChecked++;
    }
    // 2 numeric recompute
    if (calc != null) {
      let result = NaN;
      try { result = Function(`"use strict"; return (${calc});`)(); } catch { /* counted below */ }
      ok(Number.isFinite(result) && Math.abs(result - expect) <= Math.max(0.011, Math.abs(expect) * 0.001),
        `${bank}/${name} calc ${calc} = ${result} != ${expect}`);
      numericChecked++;
    }
    // 3 dimension
    ok(typeof unit === 'string' && unit.length > 0, `${bank}/${name} missing unit`);
    unitChecked++;
  }
}

// ---- Per-module laws: counts, glossary coverage, honest cap ----
const dist = {}; let sum = 0; let at50 = 0; let max = 0;
for (const m of mods) {
  const laws = moduleLaws(m);
  dist[laws.count] = (dist[laws.count] || 0) + 1;
  sum += laws.count; max = Math.max(max, laws.count);
  if (laws.count >= 50) at50++;
  ok(laws.count >= 20 && laws.count <= 50, `${m.name} laws=${laws.count}`);
  ok(laws.count === laws.laws.length, `${m.name} count mismatch`);
  ok(new Set(laws.laws.map((x) => x.name)).size === laws.laws.length, `${m.name} duplicate laws`);
  ok(laws.title.includes(m.semester), `${m.name} laws semester`);
  const glossarySymbols = new Set(laws.glossary.map((g) => g.symbol));
  for (const law of laws.laws) {
    for (const p of parseSymbols(law.symbols)) {
      ok(glossarySymbols.has(p.symbol), `${m.name} glossary missing ${p.symbol}`);
    }
  }
  if (laws.bankKey !== 'law') ok(laws.glossary.length >= 10, `${m.name} glossary too small ${laws.glossary.length}`);
}
const avg = sum / mods.length;
ok(max === 50, `max laws=${max}`);
ok(at50 >= 1000, `modules at 50 = ${at50}`);
ok(avg >= 40, `avg laws=${avg}`);

// ---- Lectures completeness per semester/specialty ----
let totalLectures = 0;
const groups = new Map();
for (const m of mods) {
  const key = `${m.deptId}/${m.level}/${m.semester}/${m.specialty}`;
  groups.set(key, [...(groups.get(key) || []), m]);
  const ls = moduleLectures(m);
  totalLectures += ls.length;
  ok(ls.length === 20, `${m.name} lectures=${ls.length}`);
  ok(new Set(ls.map((l) => l.title)).size === 20, `${m.name} duplicate lecture titles`);
  ok(ls.every((l) => l.objectives.length && l.sections.length >= 5 && l.keyPoints.length && l.reviewQuestions.length),
    `${m.name} empty lecture section`);
  ok(ls.every((l) => l.sections.some((s) => s.heading.includes('قانون مرتبط'))), `${m.name} lecture without linked law`);
}
ok(totalLectures === 28760, `totalLectures=${totalLectures}`);
for (const [key, list] of groups) {
  const [, level, semester, specialty] = key.split('/');
  const expected = specialty === 'مقاييس جديدة' ? (level === 'M2' ? 2 : 1) : level === '1L' ? 9 : level === '2L' ? 8 : 6;
  ok(list.length === expected, `${key} modules=${list.length} expected ${expected} (${specialty})`);
}
// 37 specialties × 36 modules (3L/M1/M2 × 6 semesters × 6)
const specCounts = {};
for (const m of mods) if (!['جذع مشترك', 'مقاييس جديدة'].includes(m.specialty) && !m.specialty.startsWith('مسار')) {
  specCounts[m.specialty] = (specCounts[m.specialty] || 0) + 1;
}
ok(Object.keys(specCounts).length === 37, `specialties=${Object.keys(specCounts).length}`);
ok(Object.values(specCounts).every((n) => n === 36), 'specialty module counts != 36');

// ---- Core progressions + sample standard formulas ----
for (const name of ['اقتصاد جزئي 01', 'محاسبة مالية 01', 'إحصاء 01', 'اقتصاد كلي 02', 'جباية المؤسسة 01']) {
  ok(CORE_TOPICS[name]?.length === 10, `core topics ${name}`);
}
const micro = mods.find((m) => m.name === 'اقتصاد جزئي 01');
ok(lectureTopics(micro)[3].includes('توازن السوق'), 'micro lecture 4 = market equilibrium');
const findLaw = (modName, lawPart) => moduleLaws(mods.find((m) => m.name === modName)).laws.find((x) => x.name.includes(lawPart));
ok(findLaw('محاسبة التسيير', 'عتبة المردودية'), 'break-even law present');
ok(findLaw('إحصاء 01', 'المتوسط الحسابي')?.formula.includes('Σ'), 'mean formula');
ok(findLaw('رياضيات مالية', 'القيمة الحالية'), 'present value law');
ok(findLaw('رياضيات مالية', 'صافي القيمة الحالية'), 'VAN law');
ok(findLaw('جباية المؤسسة 01', 'الرسم على القيمة المضافة'), 'TVA law');
ok(findLaw('إدارة الموارد البشرية', 'دوران العمالة'), 'HR turnover law');
ok(CURRICULUM_SOURCES.length >= 12 && CURRICULUM_SOURCES.some(([, u]) => u.includes('univ-alger3')), 'sources list');
ok(CURRICULUM_SOURCES.some(([n]) => n.includes('SCF')), 'SCF reference');
ok(CURRICULUM_SOURCES.some(([n]) => n.includes('قوانين المالية')), 'finance law reference');

const newMods = mods.filter((m) => m.isNew);
ok(newMods.length === 24, `new modules=${newMods.length}`);
for (const d of ['econ', 'comm', 'acct', 'mgmt']) ok(newMods.filter((m) => m.deptId === d).length === 6, `new ${d}`);
ok(newMods.every((m) => m.specialty === 'مقاييس جديدة' && CORE_TOPICS[m.name]?.length === 10), 'new modules core topics');
ok(CURRICULUM_SOURCES.some(([n]) => n.includes('بنك الجزائر')), 'Bank of Algeria source');
ok(CURRICULUM_SOURCES.some(([n]) => n.includes('ONS')), 'ONS source');
console.log(`LAWS banks=${Object.keys(LAW_BANKS).length} bankLaws=${bankLaws} triple(symbolic=${symbolicChecked} numeric=${numericChecked} unit=${unitChecked})`);
console.log(`LAWS per-module dist=${JSON.stringify(dist)} avg=${avg.toFixed(1)} max=${max} at50=${at50}/${mods.length}`);
console.log(fails ? `LECTURES/LAWS AUDIT FAILED (${fails})` : `LECTURES/LAWS AUDIT OK modules=${mods.length} lectures=${totalLectures} semesters-complete glossary-covered`);
process.exit(fails ? 1 : 0);
