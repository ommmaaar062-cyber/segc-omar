import React, { useMemo, useState } from 'react';
import { DEPARTMENTS } from './catalog.js';
import { uid } from './store.js';
import * as AI from './ai.js';
import { Icon, IconTile } from './icons.jsx';
import { ReadButton } from './tools.jsx';

/* ================= تنظيم الملخصات ================= */
const SUM_KEY = 'segc_summaries_v1';
export const SUMMARY_FOLDERS = ['ملخصات', 'محاضرات', 'تمارين', 'مواضيع امتحانات', 'ملاحظات'];
export function loadSummaries() {
  try { return JSON.parse(localStorage.getItem(SUM_KEY)) || []; } catch { return []; }
}
function saveSummaries(list) {
  try { localStorage.setItem(SUM_KEY, JSON.stringify(list)); } catch { /* full/blocked */ }
}
const fmtDate = (ts) => new Date(ts).toLocaleDateString('ar-DZ', { day: 'numeric', month: 'short', year: 'numeric' });

export function SummariesPage({ modules, student, setNotice }) {
  const [items, setItems] = useState(loadSummaries);
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('الكل');
  const [dept, setDept] = useState('');
  const [sort, setSort] = useState('recent');
  const [editing, setEditing] = useState(null); // summary object or 'new'
  const [openId, setOpenId] = useState(null);
  const [showSummarizer, setShowSummarizer] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteTitle, setPasteTitle] = useState('');
  const [aiOut, setAiOut] = useState('');

  const persist = (next) => { setItems(next); saveSummaries(next); };
  const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || '';

  const visible = useMemo(() => {
    const q = query.trim();
    let list = items.filter((s) =>
      (folder === 'الكل' || s.folder === folder) &&
      (!dept || s.deptId === dept) &&
      (!q || s.title.includes(q) || s.content.includes(q) || (s.moduleName || '').includes(q)));
    if (sort === 'recent') list = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
    if (sort === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'ar'));
    if (sort === 'pinned') list = [...list].sort((a, b) => (b.pinned - a.pinned) || (b.updatedAt - a.updatedAt));
    return list;
  }, [items, query, folder, dept, sort]);

  const saveSummary = (data) => {
    const now = Date.now();
    if (data.id) {
      persist(items.map((s) => (s.id === data.id ? { ...s, ...data, updatedAt: now } : s)));
      setNotice('تم حفظ تعديلات الملخص.');
    } else {
      persist([{ ...data, id: uid(), pinned: false, createdAt: now, updatedAt: now }, ...items]);
      setNotice('تمت إضافة الملخص إلى تنظيم الملخصات ومكتبتك.');
    }
    setEditing(null);
  };
  const remove = (s) => {
    if (!window.confirm(`حذف الملخص «${s.title}» نهائياً؟`)) return;
    persist(items.filter((x) => x.id !== s.id));
    setNotice('تم حذف الملخص.');
  };
  const togglePin = (s) => persist(items.map((x) => (x.id === s.id ? { ...x, pinned: !x.pinned } : x)));
  const copy = async (s) => {
    const text = `${s.title}\n${s.moduleName ? `المقياس: ${s.moduleName}\n` : ''}\n${s.content}`;
    try { await navigator.clipboard.writeText(text); setNotice('تم نسخ الملخص.'); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove(); setNotice('تم نسخ الملخص.');
    }
  };
  const download = (s) => {
    const md = `# ${s.title}\n\n${s.moduleName ? `- المقياس: ${s.moduleName}\n` : ''}${s.deptId ? `- القسم: ${deptName(s.deptId)}\n` : ''}- المجلد: ${s.folder}\n- آخر تعديل: ${fmtDate(s.updatedAt)}\n\n${s.content}\n`;
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${s.title.replace(/[\\/:*?"<>|]/g, '') || 'summary'}.md`; a.click();
    URL.revokeObjectURL(url);
  };
  const printSummary = (s) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;inset:0;width:0;height:0;border:0';
    document.body.appendChild(frame);
    const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    frame.contentDocument.write(
      `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(s.title)}</title>` +
      `<style>body{font-family:Tahoma,Arial,sans-serif;line-height:2;padding:32px;color:#12233f}h1{color:#0b53c4}pre{white-space:pre-wrap;font-family:inherit}</style></head>` +
      `<body><h1>${esc(s.title)}</h1>${s.moduleName ? `<p><b>المقياس:</b> ${esc(s.moduleName)}</p>` : ''}<pre>${esc(s.content)}</pre></body></html>`);
    frame.contentDocument.close();
    frame.contentWindow.focus(); frame.contentWindow.print();
    setTimeout(() => frame.remove(), 1000);
  };
  const runSummarizer = () => {
    if (pasteText.trim().length < 80) { setAiOut('الصق نصاً أطول من المحاضرة (فقرة كاملة على الأقل) حتى ألخّصه لك.'); return; }
    setAiOut(`${AI.summarize(pasteText, 6)}\n\n${AI.keyPoints(pasteText, 8)}`);
  };
  const saveAiSummary = () => {
    saveSummary({
      title: pasteTitle.trim() || 'ملخص من نص ملصق', moduleId: '', moduleName: '',
      deptId: student?.deptId || '', specialty: student?.specialty || '',
      folder: 'ملخصات', content: aiOut,
    });
    setShowSummarizer(false); setPasteText(''); setPasteTitle(''); setAiOut('');
  };

  return (
    <>
      <div className="feature-head">
        <IconTile name="notebook" tone="violet" size={56} />
        <div>
          <h1>تنظيم الملخصات</h1>
          <p className="muted">اجمع ملخصاتك وملاحظاتك في مجلدات مرتّبة حسب المقياس والقسم، ولخّص أي نص محاضرة واحفظه مباشرة.</p>
        </div>
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        <button className="btn" onClick={() => setEditing('new')}><Icon name="plus" size={18} /> ملخص جديد</button>
        <button className="btn secondary" onClick={() => setShowSummarizer(!showSummarizer)}>
          <Icon name="sparkles" size={18} /> لخّص نصاً
        </button>
        <span className="chip">{items.length} ملخصاً محفوظاً على هذا الجهاز</span>
      </div>

      {showSummarizer && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2><Icon name="sparkles" size={20} /> لخّص نصاً</h2>
          <label>عنوان الملخص (اختياري)</label>
          <input value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} placeholder="مثال: ملخص محاضرة التضخم" />
          <label>الصق نص المحاضرة أو الدرس</label>
          <textarea rows={7} value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="الصق هنا فقرات من المحاضرة…" />
          <div className="row">
            <button className="btn" onClick={runSummarizer}>لخّص الآن</button>
            {aiOut && <button className="btn secondary" onClick={saveAiSummary}><Icon name="bookmark" size={18} /> احفظ النتيجة كملخص</button>}
          </div>
          {aiOut && <pre className="wrap ai-out">{aiOut}</pre>}
        </section>
      )}

      {editing && (
        <SummaryEditor
          initial={editing === 'new' ? null : editing}
          modules={modules} student={student}
          onSave={saveSummary} onCancel={() => setEditing(null)}
        />
      )}

      <div className="filters">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في العنوان أو المحتوى أو المقياس…" aria-label="بحث في الملخصات" />
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="تصفية حسب القسم">
          <option value="">كل الأقسام</option>
          {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="الترتيب">
          <option value="recent">الأحدث أولاً</option>
          <option value="pinned">المثبّتة أولاً</option>
          <option value="title">حسب العنوان</option>
        </select>
      </div>
      <div className="tabs" role="tablist" aria-label="مجلدات الملخصات">
        {['الكل', ...SUMMARY_FOLDERS].map((f) => (
          <button key={f} role="tab" aria-selected={folder === f}
            className={`tab ${folder === f ? 'active' : ''}`} onClick={() => setFolder(f)}>
            <Icon name="folder" size={16} /> {f}
            <span className="chip">{f === 'الكل' ? items.length : items.filter((s) => s.folder === f).length}</span>
          </button>
        ))}
      </div>

      {!visible.length && (
        <div className="card empty-state">
          <IconTile name="notebook" tone="violet" size={64} />
          <h2>{items.length ? 'لا ملخصات مطابقة' : 'لا ملخصات بعد'}</h2>
          <p className="muted">{items.length
            ? 'جرّب تغيير البحث أو المجلد أو القسم.'
            : 'أنشئ أول ملخص لك، أو الصق نص محاضرة ودع المساعد يلخّصه ويحفظه هنا.'}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={() => setEditing('new')}><Icon name="plus" size={18} /> ملخص جديد</button>
            <button className="btn secondary" onClick={() => setShowSummarizer(true)}><Icon name="sparkles" size={18} /> لخّص نصاً</button>
          </div>
        </div>
      )}

      <div className="grid">
        {visible.map((s) => (
          <article className="card summary-card" key={s.id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>
                <span className="chip"><Icon name="folder" size={14} /> {s.folder}</span>
                {s.deptId && <span className="chip amber">{deptName(s.deptId)}</span>}
                {s.pinned && <span className="chip green"><Icon name="pin" size={14} /> مثبّت</span>}
              </span>
              <button className="btn ghost small" onClick={() => togglePin(s)} aria-label={s.pinned ? 'إلغاء التثبيت' : 'تثبيت الملخص'}>
                <Icon name="pin" size={16} />
              </button>
            </div>
            <h3>{s.title}</h3>
            {s.moduleName && <p className="muted"><Icon name="books" size={15} /> {s.moduleName}{s.specialty ? ` • ${s.specialty}` : ''}</p>}
            <pre className="wrap summary-preview">
              {openId === s.id ? s.content : (s.content.length > 220 ? `${s.content.slice(0, 220)}…` : s.content)}
            </pre>
            <p className="muted">أُنشئ {fmtDate(s.createdAt)} • آخر تعديل {fmtDate(s.updatedAt)}</p>
            <div className="row summary-actions">
              <button className="btn small" onClick={() => setOpenId(openId === s.id ? null : s.id)}>
                {openId === s.id ? 'طيّ' : 'فتح'}
              </button>
              <button className="btn ghost small" onClick={() => setEditing(s)}><Icon name="edit" size={15} /> تعديل</button>
              <button className="btn ghost small" onClick={() => copy(s)}><Icon name="copy" size={15} /> نسخ</button>
              <button className="btn ghost small" onClick={() => download(s)}><Icon name="download" size={15} /> تحميل</button>
              <button className="btn ghost small" onClick={() => printSummary(s)}><Icon name="printer" size={15} /> طباعة</button>
              <ReadButton text={() => `${s.title}. ${s.content}`} />
              <button className="btn danger small" onClick={() => remove(s)}><Icon name="trash" size={15} /> حذف</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function SummaryEditor({ initial, modules, student, onSave, onCancel }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [moduleName, setModuleName] = useState(initial?.moduleName || '');
  const [deptId, setDeptId] = useState(initial?.deptId || student?.deptId || '');
  const [specialty, setSpecialty] = useState(initial?.specialty || student?.specialty || '');
  const [folder, setFolder] = useState(initial?.folder || 'ملخصات');
  const [content, setContent] = useState(initial?.content || '');
  const [error, setError] = useState('');

  const submit = () => {
    if (!title.trim() || !content.trim()) { setError('اكتب عنواناً ومحتوى للملخص قبل الحفظ.'); return; }
    const mod = modules.find((m) => m.name === moduleName.trim());
    onSave({
      id: initial?.id, title: title.trim(), content: content.trim(),
      moduleId: mod?.id || '', moduleName: moduleName.trim(),
      deptId: deptId || mod?.deptId || '', specialty: specialty.trim(), folder,
    });
  };
  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <h2>{initial ? 'تعديل الملخص' : 'ملخص جديد'}</h2>
      {error && <div className="error">{error}</div>}
      <label>العنوان</label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: ملخص الفصل الأول — الاقتصاد الجزئي" />
      <div className="filters">
        <span>
          <label>المقياس (ابحث واختر، اختياري)</label>
          <input list="segc-module-names" value={moduleName} onChange={(e) => setModuleName(e.target.value)} placeholder="ابدأ كتابة اسم المقياس…" />
          <datalist id="segc-module-names">
            {modules.map((m) => <option key={m.id} value={m.name} />)}
          </datalist>
        </span>
        <span>
          <label>القسم</label>
          <select value={deptId} onChange={(e) => setDeptId(e.target.value)}>
            <option value="">بدون قسم</option>
            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </span>
        <span>
          <label>التخصص</label>
          <input value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="التخصص (اختياري)" />
        </span>
        <span>
          <label>المجلد</label>
          <select value={folder} onChange={(e) => setFolder(e.target.value)}>
            {SUMMARY_FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </span>
      </div>
      <label>محتوى الملخص</label>
      <textarea rows={9} value={content} onChange={(e) => setContent(e.target.value)} placeholder="اكتب ملخصك هنا: التعاريف، القوانين، الأمثلة، النقاط المهمة للامتحان…" />
      <div className="row">
        <button className="btn" onClick={submit}><Icon name="check" size={18} /> حفظ الملخص</button>
        <button className="btn ghost" onClick={onCancel}>إلغاء</button>
      </div>
    </section>
  );
}

/* ================= التسبيح والاستغفار والحوقلة ================= */
const DHIKR_KEY = 'segc_dhikr_v1';
export const ADHKAR = [
  { id: 'subhan', text: 'سُبْحَانَ الله', label: 'التسبيح' },
  { id: 'hamd', text: 'الْحَمْدُ لِله', label: 'التحميد' },
  { id: 'takbir', text: 'اللهُ أَكْبَر', label: 'التكبير' },
  { id: 'tahlil', text: 'لَا إِلَهَ إِلَّا الله', label: 'التهليل' },
  { id: 'istighfar', text: 'أَسْتَغْفِرُ الله', label: 'الاستغفار' },
  { id: 'hawqala', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِالله', label: 'الحوقلة' },
  { id: 'salat', text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّد', label: 'الصلاة على النبي' },
];
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
function loadDhikr() {
  const base = {
    counts: {}, lifetime: 0, rounds: 0, currentId: 'subhan', target: 33, autoNext: true,
    today: { date: todayKey(), total: 0 },
  };
  try {
    const saved = { ...base, ...(JSON.parse(localStorage.getItem(DHIKR_KEY)) || {}) };
    if (saved.today?.date !== todayKey()) saved.today = { date: todayKey(), total: 0 };
    return saved;
  } catch { return base; }
}

export function DhikrPage({ setNotice }) {
  const [state, setState] = useState(loadDhikr);
  const [completed, setCompleted] = useState('');
  const persist = (next) => {
    setState(next);
    try { localStorage.setItem(DHIKR_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const current = ADHKAR.find((d) => d.id === state.currentId) || ADHKAR[0];
  const count = state.counts[current.id] || 0;
  const target = state.target;
  const progress = target ? Math.min(count / target, 1) : 0;
  const R = 104;
  const CIRC = 2 * Math.PI * R;

  const tap = () => {
    const nextCount = count + 1;
    const next = {
      ...state,
      counts: { ...state.counts, [current.id]: nextCount },
      lifetime: state.lifetime + 1,
      today: state.today.date === todayKey()
        ? { date: state.today.date, total: state.today.total + 1 }
        : { date: todayKey(), total: 1 },
    };
    if (target && nextCount === target) {
      next.rounds = state.rounds + 1;
      try { navigator.vibrate?.([90, 50, 90]); } catch { /* unsupported */ }
      if (state.autoNext) {
        const idx = ADHKAR.findIndex((d) => d.id === current.id);
        const following = ADHKAR[(idx + 1) % ADHKAR.length];
        next.currentId = following.id;
        setCompleted(`أتممت ${target} من «${current.label}». انتقلت إلى «${following.label}». تقبّل الله منك.`);
      } else {
        setCompleted(`أتممت ${target} من «${current.label}». تقبّل الله منك.`);
      }
    } else if (completed) setCompleted('');
    persist(next);
  };
  const resetCurrent = () => {
    if (!count || !window.confirm(`تصفير عدّاد «${current.label}»؟`)) return;
    persist({ ...state, counts: { ...state.counts, [current.id]: 0 } });
    setCompleted('');
  };
  const resetAll = () => {
    if (!window.confirm('تصفير كل العدّادات والإحصائيات (اليوم والمجموع الكلي والجولات)؟')) return;
    persist({
      counts: {}, lifetime: 0, rounds: 0, currentId: state.currentId,
      target: state.target, autoNext: state.autoNext, today: { date: todayKey(), total: 0 },
    });
    setCompleted('');
    setNotice('تم تصفير عدّادات التسبيح.');
  };

  return (
    <>
      <div className="feature-head">
        <IconTile name="tasbih" tone="teal" size={56} />
        <div>
          <h1>التسبيح والاستغفار والحوقلة</h1>
          <p className="muted">سبّح واستغفر وحوقل بعدّاد هادئ يحفظ عدّك اليومي ومجموعك الكلي على هذا الجهاز.</p>
        </div>
      </div>

      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card stat"><IconTile name="calendar" tone="teal" size={44} /><b>{state.today.total}</b>ذكر اليوم</div>
        <div className="card stat"><IconTile name="tasbih" tone="gold" size={44} /><b>{state.lifetime}</b>المجموع الكلي</div>
        <div className="card stat"><IconTile name="check-circle" tone="green" size={44} /><b>{state.rounds}</b>جولة مكتملة</div>
      </div>

      <section className="card dhikr-card">
        <div className="tabs" role="tablist" aria-label="اختيار الذكر" style={{ justifyContent: 'center' }}>
          {ADHKAR.map((d) => (
            <button key={d.id} role="tab" aria-selected={d.id === current.id}
              className={`tab ${d.id === current.id ? 'active' : ''}`}
              onClick={() => { persist({ ...state, currentId: d.id }); setCompleted(''); }}>
              {d.label} <span className="chip">{state.counts[d.id] || 0}</span>
            </button>
          ))}
        </div>

        <button type="button" className="dhikr-counter" onClick={tap}
          aria-label={`عدّ ${current.label}: ${count}${target ? ` من ${target}` : ''}. اضغط للعدّ`}>
          <svg className="dhikr-ring" viewBox="0 0 240 240" aria-hidden="true">
            <circle cx="120" cy="120" r={R} className="ring-track" />
            <circle cx="120" cy="120" r={R} className="ring-progress"
              strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - progress)} />
          </svg>
          <span className="dhikr-text">{current.text}</span>
          <span className="dhikr-count">{count}</span>
          <span className="dhikr-hint">{target ? `من ${target} — اضغط للعدّ` : 'عدّ مفتوح — اضغط للعدّ'}</span>
        </button>

        {completed && <div className="success" role="status">{completed}</div>}

        <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
          <span className="muted" style={{ fontWeight: 700 }}>الهدف:</span>
          {[33, 100, 500, 0].map((n) => (
            <button key={n} className={`tab ${target === n ? 'active' : ''}`}
              onClick={() => persist({ ...state, target: n })}>
              {n === 0 ? 'مفتوح' : n}
            </button>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
          <button
            type="button" role="switch" aria-checked={state.autoNext}
            aria-label="الانتقال التلقائي إلى الذكر التالي عند إتمام الهدف"
            className={`switch ${state.autoNext ? 'on' : ''}`}
            onClick={() => persist({ ...state, autoNext: !state.autoNext })}
          >
            <span className="switch-track"><span className="switch-knob" /></span>
            <span className="switch-label">الانتقال للذكر التالي تلقائياً</span>
          </button>
          <button className="btn ghost" onClick={resetCurrent}><Icon name="rotate-ccw" size={17} /> تصفير هذا الذكر</button>
          <button className="btn danger" onClick={resetAll}><Icon name="trash" size={17} /> تصفير الكل</button>
        </div>
      </section>
    </>
  );
}
