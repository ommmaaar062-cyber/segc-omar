// SEGC v2.5 PDF model audit: every module exports a complete PDF document
// (20 lectures + laws with glossary first + sources + university links),
// per-lecture and laws-only variants, sane filenames.
import { buildCatalog } from '../src/catalog.js';
import { buildPdfBlocks, pdfFileName } from '../src/pdf-export.js';
import { UNIVERSITY_FILE_LINKS } from '../src/lectures-core.js';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; if (fails <= 20) console.log('FAIL', m); } };
const mods = buildCatalog();
ok(mods.length === 1438, `modules=${mods.length}`);
ok(UNIVERSITY_FILE_LINKS.length >= 12, `university links=${UNIVERSITY_FILE_LINKS.length}`);
ok(UNIVERSITY_FILE_LINKS.every(([, u]) => u.startsWith('https://')), 'university link not https');

for (const m of mods) {
  const blocks = buildPdfBlocks(m, 'module');
  const text = blocks.map((b) => b.text).join('\n');
  ok(blocks.filter((b) => b.type === 'h1' && b.text.startsWith('المحاضرة ')).length === 20, `${m.name} lecture headings`);
  ok(text.includes('معاني الرموز (أولًا)'), `${m.name} glossary`);
  ok(text.indexOf('معاني الرموز (أولًا)') < text.indexOf('القوانين\n') || text.includes('قواعد نوعية'), `${m.name} glossary before laws`);
  ok(text.includes('ملفات ومصادر الجامعات'), `${m.name} university files`);
  ok(text.includes('https://fscg.univ-oran2.dz/'), `${m.name} oran link`);
  ok(pdfFileName(m, 'module').endsWith('.pdf'), `${m.name} filename`);
  const laws = buildPdfBlocks(m, 'laws');
  ok(laws[0].text.includes('ملخص قوانين'), `${m.name} laws pdf title`);
}
const sample = mods.find((m) => m.name === 'اقتصاد جزئي 01') || mods[0];
const one = buildPdfBlocks(sample, 'lecture', { number: 1, title: 'المحاضرة 1: اختبار', objectives: ['هدف'], sections: [{ heading: '1. مدخل', body: 'نص' }], keyPoints: ['نقطة'], reviewQuestions: ['سؤال؟'] });
ok(one[0].text.includes('المحاضرة 1'), 'lecture pdf title');
console.log(fails ? `PDF AUDIT FAILED fails=${fails}` : `PDF AUDIT OK modules=${mods.length} universityLinks=${UNIVERSITY_FILE_LINKS.length}`);
process.exit(fails ? 1 : 0);
