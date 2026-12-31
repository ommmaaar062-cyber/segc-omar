// SEGC v2.6 PDF model audit: module PDF = laws (glossary first) + external
// lecture/مطبوعة links + sources; laws-only variant; edited laws flow in.
import { buildCatalog, isResearchModule } from '../src/catalog.js';
import { buildPdfBlocks, pdfFileName } from '../src/pdf-export.js';
import { UNIVERSITY_FILE_LINKS, moduleLaws } from '../src/lectures-core.js';
import { applyLawEdits, lawKeyOf } from '../src/law-edits.js';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; if (fails <= 20) console.log('FAIL', m); } };
const mods = buildCatalog();
ok(mods.length === 1440, `modules=${mods.length}`);
ok(UNIVERSITY_FILE_LINKS.length >= 12, `university links=${UNIVERSITY_FILE_LINKS.length}`);

for (const m of mods) {
  const blocks = buildPdfBlocks(m, 'module');
  const text = blocks.map((b) => b.text).join('\n');
  ok(!text.includes('فهرس المحاضرات'), `${m.name} lectures index remains`);
  ok(text.includes('معاني الرموز (أولًا)'), `${m.name} glossary`);
  ok(text.includes('محاضرات ومطبوعات خارجية'), `${m.name} external links section`);
  ok(text.includes('youtube.com'), `${m.name} video link in pdf`);
  ok(text.includes('ملفات ومصادر الجامعات'), `${m.name} university files`);
  ok(pdfFileName(m, 'module').endsWith('.pdf'), `${m.name} filename`);
  const laws = buildPdfBlocks(m, 'laws');
  ok(laws[0].text.includes('ملخص قوانين'), `${m.name} laws pdf title`);
  ok(laws.map((b) => b.text).join('\n').includes('مطبوعات فيها القوانين'), `${m.name} law polycopies in pdf`);
}
// Edited laws appear in PDF
const micro = mods.find((m) => m.name === 'اقتصاد جزئي 01');
const base = moduleLaws(micro);
const edited = applyLawEdits(base, [{
  module_id: micro.id, law_key: lawKeyOf(base.laws[0]), kind: 'edit',
  payload: { name: base.laws[0].name, formula: 'FORMULE-CORRIGEE-XYZ', symbols: base.laws[0].symbols, example: base.laws[0].example },
  editor_username: 'omar', created_at: '2027-01-01T00:00:00Z',
}]);
ok(buildPdfBlocks(micro, 'laws', edited).map((b) => b.text).join('\n').includes('FORMULE-CORRIGEE-XYZ'), 'edited law in pdf');
// References PDF (v3.0): every module; research modules deeper.
const research = mods.filter(isResearchModule);
ok(research.length >= 150, `research modules=${research.length}`);
for (const m of mods) {
  const t = buildPdfBlocks(m, 'refs').map((b) => b.text).join('\n');
  ok(t.includes('ملف مراجع وكتب وبحث') && t.includes('كتب ومراجع') && t.includes('ASJP') && t.includes('APA'), `${m.name} refs pdf`);
  ok(pdfFileName(m, 'refs').includes('مراجع وكتب'), `${m.name} refs filename`);
  ok(buildPdfBlocks(m, 'module').map((b) => b.text).join('\n').includes('مراجع وكتب وبحث'), `${m.name} module pdf refs section`);
}
const microRefs = buildPdfBlocks(micro, 'refs').map((b) => b.text).join('\n');
ok(microRefs.includes('الاقتصاد الجزئي') && microRefs.includes('Varian'), 'micro refs field books in pdf');
console.log(`PDF refs-all modules=${mods.length} researchDeeper=${research.length}`);
console.log(fails ? `PDF AUDIT FAILED fails=${fails}` : `PDF AUDIT OK modules=${mods.length} universityLinks=${UNIVERSITY_FILE_LINKS.length}`);
process.exit(fails ? 1 : 0);
