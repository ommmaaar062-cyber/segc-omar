// SEGC v2.6 audit — laws triple verification + external links for every
// module (built-in 20 lectures removed) + community law-edit overlay logic.
import { readFileSync } from 'node:fs';
import { buildCatalog, isResearchModule } from '../src/catalog.js';
import {
  moduleLaws, moduleExternalLinks, lawPolycopieLinks, moduleSeriesLinks, moduleExamLinks,
  CURRICULUM_SOURCES, LAW_BANKS, parseSymbols,
  moduleRefs, FIELD_BOOKS, FIELD_JOURNALS, FIELD_LABELS,
  RESEARCH_BOOKS, RESEARCH_JOURNALS, RESEARCH_DIRECT_PDFS, APA_EXAMPLES,
} from '../src/lectures-core.js';
import { applyLawEdits, validateLawPayload, lawKeyOf, symbolKeyOf } from '../src/law-edits.js';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; if (fails <= 30) console.log('FAIL', msg); } };
const mods = buildCatalog();
ok(mods.length === 1440, `modules=${mods.length}`);

let bankLaws = 0; let numericChecked = 0; let symbolicChecked = 0; let unitChecked = 0;
for (const [bank, entries] of Object.entries(LAW_BANKS)) {
  ok(new Set(entries.map((x) => x[0])).size === entries.length, `${bank} duplicate law names`);
  for (const [name, formula, symbols, example, calc, expect, unit] of entries) {
    bankLaws++;
    ok(name && formula && symbols && example, `${bank}/${name} incomplete`);
    const parsed = parseSymbols(symbols);
    if (bank !== 'law' && bank !== 'language' && !symbols.startsWith('—')) {
      ok(parsed.length >= 1, `${bank}/${name} no symbols defined`);
      ok(parsed.some((p) => formula.includes(p.symbol)), `${bank}/${name} no defined symbol in formula`);
      symbolicChecked++;
    }
    if (calc != null) {
      let result = NaN;
      try { result = Function(`"use strict"; return (${calc});`)(); } catch { /* counted below */ }
      ok(Number.isFinite(result) && Math.abs(result - expect) <= Math.max(0.011, Math.abs(expect) * 0.001),
        `${bank}/${name} calc ${calc} = ${result} != ${expect}`);
      numericChecked++;
    }
    ok(typeof unit === 'string' && unit.length > 0, `${bank}/${name} missing unit`);
    unitChecked++;
  }
}
ok(bankLaws === 556, `bankLaws=${bankLaws}`);

// Corrected notation (v2.6, vs Algerian مطبوعات)
const allFormulas = Object.values(LAW_BANKS).flat().map((e) => `${e[0]} ${e[1]} ${e[2]}`).join('\n');
for (const bad of ['Um_x', 'Um_y', 'FRNG', 'BFRE', 'BFRHE', 'MPC', 'CAGR', 'EOQ', 'ROP', 'OEE', 'IQR', 'TVAC', 'TVAD', 'PROR', 'BASERECT']) {
  ok(!new RegExp(`\\b${bad}\\b`).test(allFormulas), `old notation remains: ${bad}`);
}
ok(!/\bTAP =/.test(allFormulas), 'TAP law remains (abolished LF2024)');
for (const good of ['UMx', 'ep =', 'eR =', 'FRng', 'BFRg', 'IFU = CA', 'Q* = √(2', 'TRS = Td', 'EIQ = Q3', 'TCAM', 'TVA_c', 'CMPC = ke']) {
  ok(allFormulas.includes(good), `corrected notation missing: ${good}`);
}

const dist = {}; let sum = 0; let at50 = 0; let max = 0; let curated = 0;
for (const m of mods) {
  const laws = moduleLaws(m);
  dist[laws.count] = (dist[laws.count] || 0) + 1;
  sum += laws.count; max = Math.max(max, laws.count);
  if (laws.count >= 50) at50++;
  ok(laws.count >= 20 && laws.count <= 50, `${m.name} laws=${laws.count}`);
  const glossarySymbols = new Set(laws.glossary.map((g) => g.symbol));
  for (const law of laws.laws) {
    for (const p of parseSymbols(law.symbols)) {
      ok(glossarySymbols.has(p.symbol), `${m.name} glossary missing ${p.symbol}`);
    }
  }
  const links = moduleExternalLinks(m);
  ok(links.length >= 8, `${m.name} external links=${links.length}`);
  ok(links.every((l) => l.label && /^https?:\/\//.test(l.url)), `${m.name} bad external link`);
  ok(links.some((l) => l.url.includes('youtube.com')), `${m.name} no video link`);
  ok(links.some((l) => decodeURIComponent(l.url).includes('مطبوعة')), `${m.name} no مطبوعة link`);
  if (links.some((l) => l.kind === 'direct')) curated++;
  const series = moduleSeriesLinks(m);
  ok(series.length >= 5 && series.every((l) => l.label && /^https?:\/\//.test(l.url)), `${m.name} series links=${series.length}`);
  ok(series.some((l) => decodeURIComponent(l.url).includes('سلسلة')), `${m.name} no سلسلة link`);
  ok(series.some((l) => decodeURIComponent(l.url).includes('حلول')), `${m.name} no حلول link`);
  const exams = moduleExamLinks(m);
  ok(exams.length >= 5 && exams.every((l) => l.label && /^https?:\/\//.test(l.url)), `${m.name} exam links=${exams.length}`);
  ok(exams.some((l) => decodeURIComponent(l.url).includes('امتحان')), `${m.name} no امتحان link`);
  ok(exams.some((l) => decodeURIComponent(l.url).includes('استدراكي')), `${m.name} no rattrapage link`);
  const lawLinks = lawPolycopieLinks(m);
  ok(lawLinks.length >= 4 && lawLinks.every((l) => /^https?:\/\//.test(l.url)), `${m.name} law polycopie links`);
}
const avg = sum / mods.length;
ok(max === 50 && at50 >= 1000 && avg >= 40, `laws dist max=${max} at50=${at50} avg=${avg}`);

const appSrc = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
ok(!appSrc.includes('المحاضرات (20)') && !appSrc.includes('20 محاضرة'), 'lectures 20 claim remains in App');
ok(appSrc.includes('محاضرات ومطبوعات خارجية'), 'external tab label missing');
ok(appSrc.includes('سلاسل وحلولها PDF') && appSrc.includes('امتحانات PDF من الجامعات'), 'series/exams tabs missing');

// Community edit overlay logic
const micro = mods.find((m) => m.name === 'اقتصاد جزئي 01');
const base = moduleLaws(micro);
const target = base.laws[0];
const edits = [
  { module_id: micro.id, law_key: lawKeyOf(target), kind: 'edit', payload: { name: target.name, formula: 'px x + py y = R (مصححة)', symbols: target.symbols, example: target.example }, editor_username: 'omar', created_at: '2027-01-01T00:00:00Z' },
  { module_id: micro.id, law_key: symbolKeyOf(base.glossary[0].symbol), kind: 'edit', payload: { symbolMeaning: 'معنى مصحح من طالب' }, editor_username: 'student1', created_at: '2027-01-01T01:00:00Z' },
];
const overlaid = applyLawEdits(base, edits);
ok(overlaid.laws[0].formula.includes('مصححة') && overlaid.laws[0]._editor === 'omar', 'law overlay');
ok(overlaid.glossary[0].meaning === 'معنى مصحح من طالب' && overlaid.glossary[0]._editor === 'student1', 'symbol overlay');
const reverted = applyLawEdits(base, [...edits,
  { module_id: micro.id, law_key: lawKeyOf(target), kind: 'revert', payload: { reverted: true }, editor_username: 'omar', created_at: '2027-01-02T00:00:00Z' }]);
ok(reverted.laws[0].formula === target.formula && !reverted.laws[0]._editor, 'revert restores original');
ok(validateLawPayload('edit', { name: 'x', formula: 'y' }).name === 'x', 'validate ok');
let threw = false;
try { validateLawPayload('edit', { name: '', formula: '' }); } catch { threw = true; }
ok(threw, 'validate rejects empty');
ok(CURRICULUM_SOURCES.length >= 12, 'sources list');

// References/books/research in ALL modules (v3.0); research modules keep
// the deeper methodology set.
const research = mods.filter(isResearchModule);
ok(research.length >= 150 && research.length < mods.length / 4, `research modules=${research.length}`);
ok(!isResearchModule(mods.find((m) => m.name === 'اقتصاد جزئي 01')), 'micro must not be research');
ok(!isResearchModule(mods.find((m) => m.name === 'منهجية ستة سيغما')), 'six sigma excluded');
ok(isResearchModule(mods.find((m) => m.name === 'مذكرة التخرج')), 'thesis is research');
ok(RESEARCH_BOOKS.length >= 8 && RESEARCH_BOOKS.every(([a, t, d]) => a && t && d), 'research books');
ok(RESEARCH_JOURNALS.length >= 8 && RESEARCH_JOURNALS.every(([, u]) => u.includes('asjp.cerist.dz')), 'ASJP journals');
ok(RESEARCH_DIRECT_PDFS.length >= 2 && RESEARCH_DIRECT_PDFS.every(([, u]) => /^https?:\/\//.test(u)), 'direct methodology PDFs');
ok(APA_EXAMPLES.length >= 4, 'APA examples');
const fieldKeys = Object.keys(FIELD_BOOKS);
ok(fieldKeys.length >= 14, `field banks=${fieldKeys.length}`);
for (const k of fieldKeys) {
  ok(FIELD_BOOKS[k].length >= 5 && FIELD_BOOKS[k].every(([a, t, d]) => a && t && d), `${k} books>=5`);
  ok(new Set(FIELD_BOOKS[k].map(([a, t]) => a + '|' + t)).size === FIELD_BOOKS[k].length, `${k} duplicate books`);
  ok(FIELD_JOURNALS[k].length >= 3 && FIELD_JOURNALS[k].every(([, u]) => u.includes('asjp.cerist.dz')), `${k} journals>=3 ASJP`);
  ok(Boolean(FIELD_LABELS[k]), `${k} label`);
}
const fieldDist = {};
for (const m of mods) {
  const r = moduleRefs(m);
  fieldDist[r.field] = (fieldDist[r.field] || 0) + 1;
  ok(r.books.length >= 5 && r.journals.length >= 3 && r.searches.length >= 5, `${m.name} refs books=${r.books.length} journals=${r.journals.length}`);
  ok([...r.books, ...r.journals, ...r.direct, ...r.searches].every((l) => /^https?:\/\//.test(l.url)), `${m.name} bad refs link`);
  ok(r.searches.some((l) => decodeURIComponent(l.url).includes('كتاب')), `${m.name} no book search`);
  ok(r.searches.some((l) => l.url.includes('asjp.cerist.dz')), `${m.name} no ASJP search`);
  ok(r.searches.some((l) => decodeURIComponent(l.url).includes('مذكرة')), `${m.name} no thesis search`);
  ok(r.searches.some((l) => l.url.includes('scholar.google.com')), `${m.name} no Scholar search`);
  if (isResearchModule(m)) {
    ok(r.research && r.books.length >= 8 && r.journals.length >= 8 && r.direct.length >= 2, `${m.name} research deeper set`);
  }
}
ok(appSrc.includes('مراجع وكتب وبحث') && !appSrc.includes('isResearchModule(mod)'), 'refs tab in every module, not gated');
console.log(`REFS modules=${mods.length} fields=${fieldKeys.length} fieldDist=${JSON.stringify(fieldDist)} researchDeeper=${research.length} booksPerField>=5 journalsPerField>=3`);

console.log(`LAWS banks=${Object.keys(LAW_BANKS).length} bankLaws=${bankLaws} triple(symbolic=${symbolicChecked} numeric=${numericChecked} unit=${unitChecked})`);
console.log(`LAWS per-module dist=${JSON.stringify(dist)} avg=${avg.toFixed(1)} max=${max} at50=${at50}/${mods.length} curatedDirectModules=${curated}`);
console.log(fails ? `LINKS/LAWS AUDIT FAILED (${fails})` : `LINKS/LAWS AUDIT OK modules=${mods.length} external-links-all glossary-covered edits-overlay`);
process.exit(fails ? 1 : 0);
