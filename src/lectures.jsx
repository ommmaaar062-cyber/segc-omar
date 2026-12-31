import React, { useEffect, useMemo, useState } from 'react';
import { Icon } from './icons.jsx';
import { ReadButton } from './tools.jsx';
import {
  moduleLaws, moduleExternalLinks, lawPolycopieLinks, moduleSeriesLinks, moduleExamLinks, SERIES_NOTE, EXAMS_NOTE,
  moduleRefs, REFS_NOTE, APA_EXAMPLES,
  CURRICULUM_SOURCES, UNIVERSITY_FILE_LINKS, UNIVERSITY_FILES_NOTE, LECTURES_NOTE,
} from './lectures-core.js';
import {
  fetchLawEdits, insertLawEdit, applyLawEdits, lawKeyOf, symbolKeyOf, editHistoryFor,
} from './law-edits.js';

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

export function PdfButton({ mod, kind = 'module', setNotice, label, lawsOverride = null }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { downloadPdf } = await import('./pdf-export.js');
      const r = await downloadPdf(mod, kind, lawsOverride);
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

function LinkButtons({ links }) {
  return (
    <div className="grid" style={{ marginTop: 12 }}>
      {links.map((l) => (
        <div className="card" key={l.label}>
          <h3>{l.label}</h3>
          {l.kind === 'direct' && <span className="chip green">رابط مباشر PDF</span>}
          <p style={{ marginTop: 8 }}>
            <a className="btn small" href={l.url} target="_blank" rel="noreferrer">
              <Icon name="arrow-up-right" size={15} /> فتح / تنزيل
            </a>
          </p>
        </div>
      ))}
    </div>
  );
}

// «محاضرات ومطبوعات خارجية»: direct links instead of built-in lectures.
export function ExternalTab({ mod, setNotice }) {
  const links = useMemo(() => moduleExternalLinks(mod), [mod]);
  return (
    <>
      <div className="card">
        <h3>محاضرات ومطبوعات خارجية — {mod.name}</h3>
        <p className="muted">{LECTURES_NOTE}</p>
        <div className="row" style={{ marginTop: 10 }}>
          <PdfButton mod={mod} kind="module" setNotice={setNotice} label="تحميل ملخص القوانين والمصادر والروابط PDF" />
        </div>
      </div>
      <LinkButtons links={links} />
      <SourcesBlock />
    </>
  );
}

function EditLawForm({ initial, onSave, onCancel, busy }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div style={{ marginTop: 10 }}>
      <label>اسم القانون<input value={form.name} onChange={set('name')} maxLength={120} /></label>
      <label>الصيغة<input value={form.formula} onChange={set('formula')} maxLength={300} dir="auto" /></label>
      <label>معاني الرموز (رمز: معنى؛ رمز: معنى)<textarea value={form.symbols} onChange={set('symbols')} maxLength={600} rows={3} /></label>
      <label>مثال<textarea value={form.example} onChange={set('example')} maxLength={500} rows={2} /></label>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn small" disabled={busy} onClick={() => onSave(form)}>حفظ التعديل للجميع</button>
        <button className="btn ghost small" onClick={onCancel}>إلغاء</button>
      </div>
    </div>
  );
}

export function LawsTab({ mod, student, setNotice }) {
  const base = useMemo(() => moduleLaws(mod), [mod]);
  const [edits, setEdits] = useState([]);
  const [cloud, setCloud] = useState(null);
  const [pendingSql, setPendingSql] = useState(false);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState('');
  const [editingSymbol, setEditingSymbol] = useState('');
  const [symbolDraft, setSymbolDraft] = useState('');
  const [historyKey, setHistoryKey] = useState('');
  const [busy, setBusy] = useState(false);
  const username = student?.username || '';

  const reload = async () => {
    const r = await fetchLawEdits(mod.id);
    setEdits(r.edits); setCloud(r.cloud); setPendingSql(Boolean(r.pendingSql));
  };
  useEffect(() => { reload(); }, [mod.id]);

  const laws = useMemo(() => applyLawEdits(base, edits), [base, edits]);
  const shown = laws.laws.filter((x) => !q || `${x.name} ${x.formula} ${x.symbols} ${x.example}`.toLowerCase().includes(q.toLowerCase()));
  const glossaryText = laws.glossary.map((g) => `${g.symbol}: ${g.meaning}`).join('\n');
  const text = `${laws.title} (${laws.count} قانونًا/قاعدة)\n${laws.note}\n\nمعاني الرموز:\n${glossaryText}\n\nالقوانين:\n${laws.laws.map((x, i) => `${i + 1}. ${x.name}: ${x.formula} (${x.symbols}) مثال: ${x.example}`).join('\n')}\n\nمطبوعات فيها القوانين:\n${lawPolycopieLinks(mod).map((l) => `- ${l.label} — ${l.url}`).join('\n')}\n\nالمصادر:\n${CURRICULUM_SOURCES.map(([name, url]) => `- ${name}${url ? ' — ' + url : ''}`).join('\n')}`;

  const save = async (lawKey, kind, payload, okMsg) => {
    if (!username) { setNotice?.('سجّل الدخول باسمك أولًا لتعديل القوانين.'); return; }
    setBusy(true);
    try {
      const r = await insertLawEdit({ moduleId: mod.id, lawKey, kind, payload, username });
      setNotice?.(r.cloud ? okMsg : `${okMsg} (محلي على هذا الجهاز)`);
      setEditing(''); setEditingSymbol('');
      await reload();
    } catch (e) {
      setNotice?.(e.message);
    } finally { setBusy(false); }
  };
  const report = (lawKey) => {
    const reason = window.prompt('سبب التبليغ عن هذا التعديل:');
    if (reason) save(lawKey, 'report', { reason }, 'وصل التبليغ، شكرًا.');
  };
  const history = historyKey ? editHistoryFor(edits, historyKey) : [];

  return (
    <>
      <div className="card">
        <h3>{laws.title} <span className="chip">{laws.count} قانونًا/قاعدة</span></h3>
        <p className="muted">{laws.note}</p>
        <p className="muted">
          أي طالب مسجل يقدر يعدل القوانين والرموز، والتعديل يظهر للجميع مع اسم المعدّل.
          {cloud === false && ' التعديلات حاليًا محلية على هذا الجهاز.'}
          {pendingSql && ' التفعيل السحابي للتعديلات قيد الإعداد.'}
        </p>
        <input placeholder="ابحث في القوانين أو الرموز (مثال: VAN، TVA، σ)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث في القوانين والرموز" />
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn small" onClick={() => { navigator.clipboard?.writeText(text); setNotice?.('نُسخ ملخص القوانين.'); }}>نسخ الملخص</button>
          <PdfButton mod={mod} kind="laws" setNotice={setNotice} label="تحميل ملخص القوانين PDF" lawsOverride={laws} />
          <button className="btn secondary small" onClick={() => printText(laws.title, text)}>طباعة</button>
          <button className="btn secondary small" onClick={() => downloadText(`قوانين-${mod.name}.txt`, text)}>تحميل</button>
          <ReadButton text={() => text} />
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3>مطبوعات فيها القوانين</h3>
        <p className="muted">روابط مباشرة وبحث موجه في مطبوعات الجامعات التي فيها قوانين هذا المقياس.</p>
        <ul>
          {lawPolycopieLinks(mod).map((l) => (
            <li key={l.label}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a>{l.kind === 'direct' && <span className="chip green">مباشر PDF</span>}</li>
          ))}
        </ul>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3>معاني الرموز</h3>
        <p className="muted">كل رمز مستعمل في قوانين هذا المقياس ومعناه، قبل القوانين كما في مطبوعات الجامعات الجزائرية. اضغط «تعديل» لتصحيح معنى أي رمز.</p>
        {!laws.glossary.length && <p className="muted">قوانين هذا المقياس قواعد نوعية بلا رموز رياضية.</p>}
        <div className="grid">
          {laws.glossary.filter((g) => !q || `${g.symbol} ${g.meaning}`.toLowerCase().includes(q.toLowerCase())).map((g) => (
            <div key={g.symbol} style={{ margin: '4px 0' }}>
              <strong dir="auto">{g.symbol}</strong> : {g.meaning}
              {g._editor && <span className="chip">آخر تعديل بواسطة @{g._editor}{g._local ? ' (محلي)' : ''}</span>}
              <button className="btn ghost small" onClick={() => { setEditingSymbol(g.symbol); setSymbolDraft(g.meaning); }}>تعديل</button>
              {g._editor && (
                <>
                  <button className="btn ghost small" onClick={() => setHistoryKey(symbolKeyOf(g.symbol))}>السجل</button>
                  <button className="btn ghost small" disabled={busy} onClick={() => save(symbolKeyOf(g.symbol), 'revert', {}, 'رجع معنى الرمز الأصلي.')}>استرجاع الأصل</button>
                  <button className="btn ghost small" onClick={() => report(symbolKeyOf(g.symbol))}>تبليغ</button>
                </>
              )}
              {editingSymbol === g.symbol && (
                <div style={{ marginTop: 6 }}>
                  <input value={symbolDraft} onChange={(e) => setSymbolDraft(e.target.value)} maxLength={300} aria-label={`معنى الرمز ${g.symbol}`} />
                  <div className="row" style={{ marginTop: 6 }}>
                    <button className="btn small" disabled={busy} onClick={() => save(symbolKeyOf(g.symbol), 'edit', { symbolMeaning: symbolDraft }, 'تم تعديل معنى الرمز للجميع.')}>حفظ للجميع</button>
                    <button className="btn ghost small" onClick={() => setEditingSymbol('')}>إلغاء</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {historyKey && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>سجل التعديلات</h3>
          {!history.length && <p className="muted">لا تعديلات بعد.</p>}
          <ul>
            {history.map((e) => (
              <li key={e.id}>
                {new Date(e.created_at).toLocaleString('ar-DZ')} — @{e.editor_username}
                {e.kind === 'revert' ? ' استرجع الأصل' : ` عدّل: ${e.payload?.formula || e.payload?.symbolMeaning || e.payload?.name || ''}`}
                {e.local ? ' (محلي)' : ''}
              </li>
            ))}
          </ul>
          <button className="btn ghost small" onClick={() => setHistoryKey('')}>إغلاق السجل</button>
        </div>
      )}

      <div className="grid" style={{ marginTop: 14 }}>
        {shown.map((x, i) => {
          const key = lawKeyOf(base.laws[laws.laws.indexOf(x)] || x);
          return (
            <div className="card" key={key}>
              <h3>{i + 1}. {x.name}</h3>
              <p dir="auto" style={{ fontWeight: 700 }}>{x.formula}</p>
              <p className="muted">الرموز: {x.symbols}</p>
              <p className="muted">مثال: {x.example}</p>
              {x._editor && <p><span className="chip">آخر تعديل بواسطة @{x._editor}{x._local ? ' (محلي)' : ''}</span></p>}
              <div className="row">
                <button className="btn ghost small" onClick={() => setEditing(editing === key ? '' : key)}>تعديل</button>
                {x._editor && (
                  <>
                    <button className="btn ghost small" onClick={() => setHistoryKey(key)}>السجل ({x._history})</button>
                    <button className="btn ghost small" disabled={busy} onClick={() => save(key, 'revert', {}, 'رجع القانون الأصلي.')}>استرجاع الأصل</button>
                    <button className="btn ghost small" onClick={() => report(key)}>تبليغ</button>
                  </>
                )}
              </div>
              {editing === key && (
                <EditLawForm
                  initial={{ name: x.name, formula: x.formula, symbols: x.symbols, example: x.example }}
                  busy={busy}
                  onCancel={() => setEditing('')}
                  onSave={(form) => save(key, 'edit', form, 'تم تعديل القانون للجميع.')}
                />
              )}
            </div>
          );
        })}
        {!shown.length && <p className="muted">لا قانون مطابق لبحثك.</p>}
      </div>
      <SourcesBlock />
    </>
  );
}

export function SeriesTab({ mod, setNotice }) {
  const links = useMemo(() => moduleSeriesLinks(mod), [mod]);
  return (<>
    <div className="card"><h3>سلاسل وحلولها PDF — {mod.name}</h3><p className="muted">{SERIES_NOTE}</p>
    <div className="row" style={{marginTop:10}}><PdfButton mod={mod} kind="module" setNotice={setNotice} label="تحميل روابط المقياس والقوانين PDF" /></div></div>
    <LinkButtons links={links} /><SourcesBlock /></>);
}
export function ExamsPdfTab({ mod, setNotice }) {
  const links = useMemo(() => moduleExamLinks(mod), [mod]);
  return (<>
    <div className="card"><h3>امتحانات PDF من الجامعات — {mod.name}</h3><p className="muted">{EXAMS_NOTE}</p>
    <div className="row" style={{marginTop:10}}><PdfButton mod={mod} kind="module" setNotice={setNotice} label="تحميل روابط المقياس والقوانين PDF" /></div></div>
    <LinkButtons links={links} /><SourcesBlock /></>);
}

// «مراجع وكتب وبحث»: every module (v3.0); research modules keep the
// deeper methodology set merged with their field bank.
export function RefsTab({ mod, setNotice }) {
  const refs = useMemo(() => moduleRefs(mod), [mod]);
  return (<>
    <div className="card"><h3>مراجع وكتب وبحث — {mod.name}</h3><p className="muted">{REFS_NOTE}</p>
    <p><span className="chip">{refs.fieldLabel}</span> <span className="chip">{refs.books.length} كتابًا/مرجعًا</span> <span className="chip">{refs.journals.length} مجلة/منصة</span>{refs.research && <span className="chip amber">مقياس بحوث — مراجع منهجية معمقة</span>}</p>
    <div className="row" style={{marginTop:10}}><PdfButton mod={mod} kind="refs" setNotice={setNotice} label="تحميل ملف المراجع PDF" /></div></div>

    <div className="card" style={{marginTop:14}}><h3>كتب ومراجع {refs.fieldLabel}{refs.research ? ' ومنهجية البحث' : ''}</h3>
      <div className="grid" style={{marginTop:12}}>
        {refs.books.map((b) => (
          <div className="card" key={b.title}><h3>{b.title}</h3>
            <p className="muted">{b.author}<br />{b.detail}</p>
            <p style={{marginTop:8}}><a className="btn small" href={b.url} target="_blank" rel="noreferrer"><Icon name="arrow-up-right" size={15} /> ابحث عن الكتاب PDF</a></p>
          </div>
        ))}
      </div>
    </div>

    <div className="card" style={{marginTop:14}}><h3>مجلات علمية جزائرية محكمة — ASJP</h3>
      <ul>
        {refs.journals.map((j) => (
          <li key={j.url}><a href={j.url} target="_blank" rel="noreferrer">{j.label}</a> <span className="chip">{j.field}</span></li>
        ))}
      </ul>
    </div>

    {refs.direct.length > 0 && <div className="card" style={{marginTop:14}}><h3>مطبوعات PDF موثقة — روابط مباشرة</h3>
      <ul>
        {refs.direct.map((l) => (
          <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a><span className="chip green">رابط مباشر PDF</span></li>
        ))}
      </ul>
    </div>}

    <div className="card" style={{marginTop:14}}><h3>روابط بحث موجهة باسم المقياس والتخصص</h3></div>
    <LinkButtons links={refs.searches} />

    <div className="card" style={{marginTop:14}}><h3>أمثلة التوثيق بأسلوب APA</h3>
      <ul>{APA_EXAMPLES.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
    <SourcesBlock /></>);
}

export const ResearchRefsTab = RefsTab;
