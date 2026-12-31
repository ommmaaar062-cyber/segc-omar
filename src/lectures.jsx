import React, { useMemo, useState } from 'react';
import { Icon } from './icons.jsx';
import { ReadButton } from './tools.jsx';
import {
  moduleLectures, moduleLaws, lecturesPlainText, CURRICULUM_SOURCES, UNIVERSITY_FILE_LINKS, UNIVERSITY_FILES_NOTE, LECTURES_NOTE,
} from './lectures-core.js';

const PROGRESS_KEY = 'segc_lecture_progress_v1';
function loadProgress() {
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}'); } catch { return {}; }
}
function downloadText(name, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function printText(title, text) {
  const w = window.open('', '_blank');
  if (!w) return;
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  w.document.write(`<html dir="rtl" lang="ar"><head><title>${title}</title><style>body{font-family:Tahoma,sans-serif;line-height:2;padding:32px;white-space:pre-wrap}h1{color:#0b53c4}</style></head><body><h1>${title}</h1>${esc}<script>window.print()</script></body></html>`);
  w.document.close();
}

export function SourcesBlock() {
  return (
    <div className="card" style={{ marginTop: 14 }}>
      <h3>مصادر البرامج</h3>
      <p className="muted">{LECTURES_NOTE}</p>
      <ul>
        {CURRICULUM_SOURCES.map(([name, url]) => (
          <li key={name}>{url ? <a href={url} target="_blank" rel="noreferrer">{name}</a> : name}</li>
        ))}
      </ul>
      <h3>ملفات ومصادر الجامعات</h3>
      <p className="muted">{UNIVERSITY_FILES_NOTE}</p>
      <ul>
        {UNIVERSITY_FILE_LINKS.map(([name, url]) => (
          <li key={name}><a href={url} target="_blank" rel="noreferrer">{name}</a></li>
        ))}
      </ul>
    </div>
  );
}

export function PdfButton({ mod, kind = 'module', lecture = null, setNotice, label }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { downloadPdf } = await import('./pdf-export.js');
      const r = await downloadPdf(mod, kind, lecture);
      setNotice?.(`تم إنشاء ملف PDF (${r.pages} صفحة) وتحميله.`);
    } catch (e) {
      setNotice?.(`تعذر إنشاء PDF: ${e.message}`);
    } finally { setBusy(false); }
  };
  return (
    <button className="btn small" onClick={run} disabled={busy}>
      <Icon name="file-text" size={15} /> {busy ? 'جارٍ إنشاء PDF…' : label}
    </button>
  );
}

export function LawsTab({ mod, setNotice }) {
  const laws = useMemo(() => moduleLaws(mod), [mod]);
  const [q, setQ] = useState('');
  const shown = laws.laws.filter((x) => !q || `${x.name} ${x.formula} ${x.symbols} ${x.example}`.toLowerCase().includes(q.toLowerCase()));
  const glossaryText = laws.glossary.map((g) => `${g.symbol}: ${g.meaning}`).join('\n');
  const text = `${laws.title} (${laws.count} قانونًا/قاعدة)\n${laws.note}\n\nمعاني الرموز:\n${glossaryText}\n\nالقوانين:\n${laws.laws.map((x, i) => `${i + 1}. ${x.name}: ${x.formula} (${x.symbols}) مثال: ${x.example}`).join('\n')}\n\nالمصادر:\n${CURRICULUM_SOURCES.map(([name, url]) => `- ${name}${url ? ' — ' + url : ''}`).join('\n')}`;
  return (
    <>
      <div className="card">
        <h3>{laws.title} <span className="chip">{laws.count} قانونًا/قاعدة</span></h3>
        <p className="muted">{laws.note}</p>
        <input placeholder="ابحث في القوانين أو الرموز (مثال: VAN، TVA، σ)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث في القوانين والرموز" />
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn small" onClick={() => { navigator.clipboard?.writeText(text); setNotice?.('نُسخ ملخص القوانين.'); }}>نسخ الملخص</button>
          <PdfButton mod={mod} kind="laws" setNotice={setNotice} label="تحميل ملخص القوانين PDF" />
          <button className="btn secondary small" onClick={() => printText(laws.title, text)}>طباعة</button>
          <button className="btn secondary small" onClick={() => downloadText(`قوانين-${mod.name}.txt`, text)}>تحميل</button>
          <ReadButton text={() => text} />
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h3>معاني الرموز</h3>
        <p className="muted">كل رمز مستعمل في قوانين هذا المقياس ومعناه، قبل القوانين كما في محاضرات الجامعات الجزائرية.</p>
        {!laws.glossary.length && <p className="muted">قوانين هذا المقياس قواعد نوعية بلا رموز رياضية.</p>}
        <div className="grid">
          {laws.glossary.filter((g) => !q || `${g.symbol} ${g.meaning}`.toLowerCase().includes(q.toLowerCase())).map((g) => (
            <p key={g.symbol} style={{ margin: '4px 0' }}><strong dir="auto">{g.symbol}</strong> : {g.meaning}</p>
          ))}
        </div>
      </div>
      <div className="grid" style={{ marginTop: 14 }}>
        {shown.map((x, i) => (
          <div className="card" key={x.name}>
            <h3>{i + 1}. {x.name}</h3>
            <p dir="auto" style={{ fontWeight: 700 }}>{x.formula}</p>
            <p className="muted">الرموز: {x.symbols}</p>
            <p className="muted">مثال: {x.example}</p>
          </div>
        ))}
        {!shown.length && <p className="muted">لا قانون مطابق لبحثك.</p>}
      </div>
      <SourcesBlock />
    </>
  );
}

export function LecturesTab({ mod, student, setNotice, FavButton }) {
  const lectures = useMemo(() => moduleLectures(mod), [mod]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(1);
  const [progress, setProgress] = useState(loadProgress);
  const userKey = student?.username || student?.id || 'guest';
  const done = progress[userKey]?.[mod.id] || [];
  const toggleDone = (n) => {
    const next = { ...progress, [userKey]: { ...(progress[userKey] || {}), [mod.id]: done.includes(n) ? done.filter((x) => x !== n) : [...done, n] } };
    setProgress(next);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  };
  const shown = lectures.filter((l) => !q || `${l.title} ${l.keyPoints.join(' ')}`.includes(q));
  return (
    <>
      <div className="card">
        <h3>محاضرات {mod.name} — 20 محاضرة</h3>
        <p className="muted">{LECTURES_NOTE}</p>
        <p className="muted">أنجزت {done.length} من 20 محاضرة. في آخر المحاضرات تجد تبويب «ملخص القوانين» بقوانين هذا المقياس في سداسيه {mod.semester}.</p>
        <div className="progress" aria-hidden="true"><div style={{ width: `${done.length * 5}%` }} /></div>
        <input placeholder="ابحث في المحاضرات…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث في المحاضرات" style={{ marginTop: 10 }} />
        <div className="row" style={{ marginTop: 10 }}>
          <PdfButton mod={mod} kind="module" setNotice={setNotice} label="تحميل محاضرات المقياس PDF (20 محاضرة + القوانين)" />
          <button className="btn secondary small" onClick={() => printText(`محاضرات ${mod.name}`, lecturesPlainText(mod))}>طباعة المحاضرات والقوانين</button>
          <button className="btn secondary small" onClick={() => downloadText(`محاضرات-${mod.name}.txt`, lecturesPlainText(mod))}>تحميل المحاضرات</button>
        </div>
      </div>
      {shown.map((l) => (
        <div className="card" key={l.id} style={{ marginTop: 12 }}>
          <h3>
            <button className="btn ghost small" onClick={() => setOpen(open === l.number ? 0 : l.number)} aria-expanded={open === l.number}>
              <Icon name={'chevron-left'} size={16} /> {l.title}
            </button>
            {done.includes(l.number) && <span className="chip green">منجزة</span>}
          </h3>
          {open === l.number && (
            <>
              <h4>أهداف المحاضرة</h4>
              <ul>{l.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
              {l.sections.map((s) => (
                <div key={s.heading}><h4>{s.heading}</h4><p className="muted">{s.body}</p></div>
              ))}
              <h4>نقاط مفتاحية</h4>
              <ul>{l.keyPoints.map((k) => <li key={k}>{k}</li>)}</ul>
              <h4>أسئلة مراجعة</h4>
              <ol>{l.reviewQuestions.map((r) => <li key={r}>{r}</li>)}</ol>
              <div className="row">
                <button className="btn small" onClick={() => toggleDone(l.number)}>
                  {done.includes(l.number) ? 'إلغاء الإنجاز' : 'علّم كمنجزة'}
                </button>
                <PdfButton mod={mod} kind="lecture" lecture={l} setNotice={setNotice} label="تحميل هذه المحاضرة PDF" />
                <ReadButton text={() => `${l.title}. ${l.sections.map((s) => s.body).join(' ')}`} />
                {FavButton && (
                  <FavButton student={student} setNotice={setNotice} small
                    item={{ type: 'lesson', id: l.id, moduleId: mod.id, title: l.title, subtitle: mod.name }} />
                )}
              </div>
            </>
          )}
        </div>
      ))}
      {!shown.length && <p className="muted">لا محاضرة مطابقة لبحثك.</p>}
      <SourcesBlock />
    </>
  );
}
