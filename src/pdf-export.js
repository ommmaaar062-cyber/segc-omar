// SEGC v2.6 PDF export: real downloadable PDFs for every module.
// Arabic shaping: text is rendered on <canvas> (native browser shaping/RTL,
// letters connected and correctly ordered), each A4 page becomes an image in
// jsPDF. Direct jsPDF text with built-in fonts breaks Arabic (disconnected,
// reversed), so canvas rendering is the verified-correct method here.
import {
  moduleLaws, moduleExternalLinks, lawPolycopieLinks, moduleSeriesLinks, moduleExamLinks,
  moduleRefs, REFS_NOTE, APA_EXAMPLES,
  CURRICULUM_SOURCES, UNIVERSITY_FILE_LINKS, LECTURES_NOTE,
} from './lectures-core.js';

const sourcesBlocks = () => [
  { type: 'h1', text: 'مصادر البرامج وملفات الجامعات' },
  { type: 'p', text: 'الملفات والمحاضرات الرسمية ملك للجامعات وأساتذتها؛ الروابط التالية تقودك إلى صفحات الكليات والبرامج الرسمية حيث تنشر الجامعات ملفاتها، ولا نعيد نشر ملفاتها هنا.' },
  ...CURRICULUM_SOURCES.map(([name, url]) => ({ type: 'bullet', text: url ? `${name} — ${url}` : name })),
  { type: 'h2', text: 'ملفات ومصادر الجامعات' },
  ...UNIVERSITY_FILE_LINKS.map(([name, url]) => ({ type: 'bullet', text: `${name} — ${url}` })),
];


const lawsBlocks = (mod, lawsOverride = null) => {
  const laws = lawsOverride || moduleLaws(mod);
  return [
    { type: 'h1', text: `${laws.title} (${laws.count} قانونًا/قاعدة)` },
    { type: 'p', text: laws.note },
    { type: 'h2', text: 'معاني الرموز (أولًا)' },
    ...(laws.glossary.length
      ? laws.glossary.map((g) => ({ type: 'bullet', text: `${g.symbol} : ${g.meaning}` }))
      : [{ type: 'p', text: 'قوانين هذا المقياس قواعد نوعية بلا رموز رياضية.' }]),
    { type: 'h2', text: 'القوانين' },
    ...laws.laws.flatMap((x, i) => [
      { type: 'h2', text: `${i + 1}. ${x.name}` },
      { type: 'formula', text: x.formula },
      { type: 'p', text: `الرموز: ${x.symbols}` },
      { type: 'p', text: `مثال: ${x.example}` },
    ]),
  ];
};

const refsBlocks = (mod) => {
  const refs = moduleRefs(mod);
  return [
    { type: 'h1', text: 'مراجع وكتب وبحث' },
    { type: 'p', text: REFS_NOTE },
    { type: 'p', text: `مجال المراجع: ${refs.fieldLabel} — ${refs.books.length} كتابًا/مرجعًا و${refs.journals.length} مجلة/منصة علمية.` },
    { type: 'h2', text: `كتب ومراجع ${refs.fieldLabel}${refs.research ? ' ومنهجية البحث' : ''}` },
    ...refs.books.map((b) => ({ type: 'bullet', text: `${b.author} — ${b.title}. ${b.detail} — بحث عن الكتاب: ${b.url}` })),
    { type: 'h2', text: 'مجلات علمية جزائرية محكمة — ASJP' },
    ...refs.journals.map((j) => ({ type: 'bullet', text: `${j.label} (${j.field}) — ${j.url}` })),
    ...(refs.direct.length ? [{ type: 'h2', text: 'مطبوعات PDF موثقة — روابط مباشرة' }] : []),
    ...refs.direct.map((l) => ({ type: 'bullet', text: `${l.label} — ${l.url}` })),
    { type: 'h2', text: 'روابط بحث موجهة باسم المقياس والتخصص' },
    ...refs.searches.map((l) => ({ type: 'bullet', text: `${l.label} — ${l.url}` })),
    { type: 'h2', text: 'أمثلة التوثيق بأسلوب APA' },
    ...APA_EXAMPLES.map((x) => ({ type: 'bullet', text: x })),
  ];
};

// kind: 'module' (laws + refs + external links + sources) | 'laws' | 'refs' (every module)
export function buildPdfBlocks(mod, kind = 'module', lawsOverride = null) {
  const meta = `${mod.level} — السداسي ${mod.semester} — ${mod.specialty}`;
  if (kind === 'refs') {
    return [
      { type: 'title', text: `ملف مراجع وكتب وبحث — ${mod.name}` },
      { type: 'small', text: `${meta} — كتب ومجلات وروابط PDF — SEGC` },
      ...refsBlocks(mod).slice(1),
      ...sourcesBlocks(),
    ];
  }
  if (kind === 'laws') {
    return [
      { type: 'title', text: `ملخص قوانين ${mod.name}` },
      { type: 'small', text: `${meta} — SEGC` },
      ...lawsBlocks(mod, lawsOverride).slice(1),
      { type: 'h1', text: 'مطبوعات فيها القوانين' },
      ...lawPolycopieLinks(mod).map((l) => ({ type: 'bullet', text: `${l.label} — ${l.url}` })),
      ...sourcesBlocks(),
    ];
  }
  return [
    { type: 'title', text: `ملخص قوانين وروابط مقياس ${mod.name}` },
    { type: 'small', text: `${meta} — ملخص القوانين + محاضرات ومطبوعات خارجية — SEGC` },
    { type: 'p', text: LECTURES_NOTE },
    ...lawsBlocks(mod, lawsOverride),
    { type: 'h1', text: 'محاضرات ومطبوعات خارجية — روابط مباشرة' },
    ...moduleExternalLinks(mod).map((l) => ({ type: 'bullet', text: `${l.label} — ${l.url}` })),
    { type: 'h1', text: 'سلاسل وحلولها PDF — روابط الجامعات' },
    ...moduleSeriesLinks(mod).map((l) => ({ type: 'bullet', text: `${l.label} — ${l.url}` })),
    { type: 'h1', text: 'امتحانات PDF من الجامعات' },
    ...moduleExamLinks(mod).map((l) => ({ type: 'bullet', text: `${l.label} — ${l.url}` })),
    ...refsBlocks(mod),
    ...sourcesBlocks(),
  ];
}

export function pdfFileName(mod, kind = 'module') {
  const clean = (s) => String(s).replace(/[\\/:*?"<>|]/g, ' ').trim();
  if (kind === 'laws') return clean(`قوانين ${mod.name}`) + '.pdf';
  if (kind === 'refs') return clean(`مراجع وكتب ${mod.name}`) + '.pdf';
  return clean(`قوانين وروابط ${mod.name}`) + '.pdf';
}

// ---- Canvas A4 renderer (native Arabic shaping) ----
const PAGE_W = 1240; const PAGE_H = 1754; const MARGIN = 90;
const STYLES = {
  title: { font: 'bold 54px Tahoma, "Noto Sans Arabic", sans-serif', lh: 78, color: '#0b53c4', before: 30, after: 18 },
  h1: { font: 'bold 40px Tahoma, "Noto Sans Arabic", sans-serif', lh: 60, color: '#0b53c4', before: 34, after: 12 },
  h2: { font: 'bold 33px Tahoma, "Noto Sans Arabic", sans-serif', lh: 50, color: '#12233f', before: 22, after: 8 },
  p: { font: '30px Tahoma, "Noto Sans Arabic", sans-serif', lh: 52, color: '#1c2b3a', before: 0, after: 10 },
  bullet: { font: '30px Tahoma, "Noto Sans Arabic", sans-serif', lh: 52, color: '#1c2b3a', before: 0, after: 6, indent: 34 },
  formula: { font: 'bold 32px Tahoma, sans-serif', lh: 54, color: '#7a4b00', before: 4, after: 8, ltr: true },
  small: { font: '26px Tahoma, "Noto Sans Arabic", sans-serif', lh: 44, color: '#5a6b7d', before: 0, after: 14 },
};

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const trial = line ? `${line} ${word}` : word;
      if (ctx.measureText(trial).width <= maxWidth || !line) {
        // very long token (URL): hard-split by characters
        if (ctx.measureText(trial).width > maxWidth && !line) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) { lines.push(chunk); chunk = ch; } else chunk += ch;
          }
          line = chunk;
        } else line = trial;
      } else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [''];
}

export async function downloadPdf(mod, kind = 'module', lawsOverride = null) {
  const blocks = buildPdfBlocks(mod, kind, lawsOverride);
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W; canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  let page = 0; let y = MARGIN;
  const newPage = () => {
    if (page > 0) doc.addPage();
    page += 1;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.fillStyle = '#0b53c4'; ctx.fillRect(0, 0, PAGE_W, 14);
    ctx.font = '24px Tahoma, sans-serif'; ctx.fillStyle = '#5a6b7d';
    ctx.direction = 'ltr'; ctx.textAlign = 'center';
    ctx.fillText(`SEGC — ${mod.name} — ${page}`, PAGE_W / 2, PAGE_H - 42);
    y = MARGIN;
  };
  const flush = () => {
    doc.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297);
  };
  newPage();
  for (const block of blocks) {
    const st = STYLES[block.type] || STYLES.p;
    ctx.font = st.font;
    const indent = st.indent || 0;
    const lines = wrapLines(ctx, block.text, PAGE_W - MARGIN * 2 - indent);
    const needed = st.before + lines.length * st.lh + st.after;
    if (y + needed > PAGE_H - MARGIN && needed < PAGE_H - MARGIN * 2) { flush(); newPage(); }
    y += st.before;
    ctx.font = st.font; ctx.fillStyle = st.color;
    for (const line of lines) {
      if (y + st.lh > PAGE_H - MARGIN) { flush(); newPage(); ctx.font = st.font; ctx.fillStyle = st.color; }
      if (st.ltr) {
        ctx.direction = 'ltr'; ctx.textAlign = 'center';
        ctx.fillText(line, PAGE_W / 2, y + st.lh * 0.72);
      } else {
        ctx.direction = 'rtl'; ctx.textAlign = 'right';
        const prefix = block.type === 'bullet' && line === lines[0] ? '• ' : '';
        ctx.fillText(prefix + line, PAGE_W - MARGIN - indent, y + st.lh * 0.72);
      }
      y += st.lh;
    }
    y += st.after;
  }
  flush();
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = pdfFileName(mod, kind); a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { pages: page, bytes: blob.size };
}
