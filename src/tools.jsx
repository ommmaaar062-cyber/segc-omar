import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEPARTMENTS, moduleLessons } from './catalog.js';
import { uid, storeFileBlob } from './store.js';
import { Icon, IconTile } from './icons.jsx';

/* Shared helpers */
export function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
export function saveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full/blocked */ }
}
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const fmt2 = (v) => (Number.isFinite(v) ? (Math.round(v * 100) / 100).toFixed(2) : '—');
export function downloadText(filename, text, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function copyText(text, setNotice, msg = 'تم النسخ.') {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  if (setNotice) setNotice(msg);
}
function ToolHead({ icon, tone, title, desc }) {
  return (
    <div className="feature-head">
      <IconTile name={icon} tone={tone} size={56} />
      <div><h1>{title}</h1><p className="muted">{desc}</p></div>
    </div>
  );
}
function Ring({ percent, size = 150, label }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = clamp(percent || 0, 0, 100);
  return (
    <div className="ring-wrap" style={{ width: size, height: size }} role="img" aria-label={label || `${Math.round(pct)} بالمئة`}>
      <svg viewBox="0 0 120 120" className="ring-svg" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="ring-track" />
        <circle cx="60" cy="60" r={r} className="ring-progress"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} />
      </svg>
      <div className="ring-center"><b>{Math.round(pct)}%</b>{label && <small>{label}</small>}</div>
    </div>
  );
}

/* ================= دعم ذوي الإعاقة البصرية ================= */
const A11Y_KEY = 'segc_a11y_v1';
export function loadA11y() {
  return { contrast: false, large: false, rate: 1, ...loadJson(A11Y_KEY, {}) };
}
export function applyA11y(prefs) {
  const el = document.documentElement;
  el.classList.toggle('a11y-contrast', Boolean(prefs.contrast));
  el.classList.toggle('a11y-large', Boolean(prefs.large));
  saveJson(A11Y_KEY, prefs);
}
export function speakText(text, rate = 1) {
  if (!('speechSynthesis' in window)) return false;
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return false;
  window.speechSynthesis.cancel();
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => /^ar/i.test(v.lang)) || null;
  const chunks = clean.match(/[^.!؟?؛\n]{1,220}[.!؟?؛]?/g) || [clean.slice(0, 500)];
  chunks.slice(0, 60).forEach((chunk) => {
    const u = new SpeechSynthesisUtterance(chunk.trim());
    u.lang = voice?.lang || 'ar-DZ';
    if (voice) u.voice = voice;
    u.rate = clamp(rate || 1, 0.5, 1.8);
    window.speechSynthesis.speak(u);
  });
  return true;
}
export function ReadButton({ text, label = 'اقرأ بالصوت', className = 'btn ghost small' }) {
  const [speaking, setSpeaking] = useState(false);
  const toggle = () => {
    if (!('speechSynthesis' in window)) { alert('القراءة بالصوت غير مدعومة في هذا المتصفح.'); return; }
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const ok = speakText(typeof text === 'function' ? text() : text, loadA11y().rate);
    setSpeaking(ok);
    const iv = setInterval(() => {
      if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
        setSpeaking(false); clearInterval(iv);
      }
    }, 600);
  };
  return (
    <button type="button" className={className} onClick={toggle} aria-label={speaking ? 'إيقاف القراءة' : label}>
      <Icon name={speaking ? 'pause' : 'volume'} size={16} /> {speaking ? 'إيقاف' : label}
    </button>
  );
}

export function AccessibilityPage({ prefs, setPrefs, setNotice }) {
  const supported = 'speechSynthesis' in window;
  const [voices, setVoices] = useState([]);
  const [sample, setSample] = useState('مرحباً بك في منصة SEGC. هذه قراءة صوتية تجريبية باللغة العربية لمساعدتك على مراجعة دروسك.');
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', load);
  }, [supported]);
  const arabicVoices = voices.filter((v) => /^ar/i.test(v.lang));
  const update = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next); applyA11y(next);
  };
  const readPage = () => {
    const main = document.querySelector('.main');
    const text = main ? main.innerText : document.body.innerText;
    if (!speakText(text.slice(0, 9000), prefs.rate)) setNotice('القراءة بالصوت غير مدعومة في هذا المتصفح.');
    setPaused(false);
  };
  return (
    <>
      <ToolHead icon="accessibility" tone="teal" title="دعم ذوي الإعاقة البصرية"
        desc="تباين عالٍ، نص كبير، وقراءة صوتية للنصوص بالعربية. تُحفظ اختياراتك على هذا الجهاز وتُطبَّق على كامل التطبيق." />
      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card">
          <h3 className="icon-title"><IconTile name="contrast" tone="navy" size={42} /> التباين العالي</h3>
          <p className="muted">خلفية سوداء ونص أبيض وعناصر صفراء واضحة لقراءة أسهل.</p>
          <button type="button" role="switch" aria-checked={prefs.contrast}
            className={`switch ${prefs.contrast ? 'on' : ''}`}
            onClick={() => update({ contrast: !prefs.contrast })}>
            <span className="switch-track"><span className="switch-knob" /></span>
            <span className="switch-label">{prefs.contrast ? 'التباين العالي مفعّل' : 'فعّل التباين العالي'}</span>
          </button>
        </div>
        <div className="card">
          <h3 className="icon-title"><IconTile name="type" tone="violet" size={42} /> النص الكبير</h3>
          <p className="muted">تكبير خطوط الواجهة والأزرار في كامل التطبيق.</p>
          <button type="button" role="switch" aria-checked={prefs.large}
            className={`switch ${prefs.large ? 'on' : ''}`}
            onClick={() => update({ large: !prefs.large })}>
            <span className="switch-track"><span className="switch-knob" /></span>
            <span className="switch-label">{prefs.large ? 'النص الكبير مفعّل' : 'فعّل النص الكبير'}</span>
          </button>
        </div>
      </div>
      <section className="card" aria-label="القراءة بالصوت">
        <h2 className="icon-title"><IconTile name="volume" tone="green" size={44} /> القراءة بالصوت</h2>
        {!supported && <div className="error">هذا المتصفح لا يدعم القراءة بالصوت. جرّب Chrome على Android أو الحاسوب.</div>}
        {supported && (
          <p className="muted">
            {arabicVoices.length
              ? `وجدنا صوتاً عربياً على جهازك: ${arabicVoices[0].name}.`
              : 'لم نجد صوتاً عربياً مثبّتاً؛ ستتم القراءة بالصوت الافتراضي، ويمكنك تثبيت صوت عربي من إعدادات هاتفك لتحسين النطق.'}
            {' '}تجد زر «اقرأ بالصوت» أيضاً داخل المحاضرات والملخصات.
          </p>
        )}
        <label htmlFor="a11y-rate">سرعة القراءة: {prefs.rate.toFixed(2)}×</label>
        <input id="a11y-rate" type="range" min="0.6" max="1.6" step="0.05" value={prefs.rate}
          onChange={(e) => update({ rate: Number(e.target.value) })} />
        <label htmlFor="a11y-sample">نص للتجربة أو للقراءة</label>
        <textarea id="a11y-sample" rows={4} value={sample} onChange={(e) => setSample(e.target.value)} />
        <div className="row">
          <button className="btn" disabled={!supported} onClick={() => { speakText(sample, prefs.rate); setPaused(false); }}>
            <Icon name="play" size={18} /> اقرأ النص
          </button>
          <button className="btn secondary" disabled={!supported} onClick={readPage}>
            <Icon name="volume" size={18} /> اقرأ الصفحة
          </button>
          <button className="btn ghost" disabled={!supported} onClick={() => {
            if (!supported) return;
            if (paused) { window.speechSynthesis.resume(); setPaused(false); }
            else { window.speechSynthesis.pause(); setPaused(true); }
          }}>
            <Icon name={paused ? 'play' : 'pause'} size={18} /> {paused ? 'استئناف' : 'إيقاف مؤقت'}
          </button>
          <button className="btn danger" disabled={!supported} onClick={() => { window.speechSynthesis?.cancel(); setPaused(false); }}>
            <Icon name="x" size={18} /> إيقاف
          </button>
        </div>
      </section>
      <div className="notice">
        نصائح: فعّل التباين العالي من الزر السريع أعلى الصفحة في أي وقت، وكبّر النص إذا كانت القراءة متعبة،
        واستعمل زر «اقرأ بالصوت» داخل كل محاضرة وملخص لسماع المحتوى بدل قراءته.
      </div>
    </>
  );
}

/* ================= حاسبة المعدل ================= */
const GPA_KEY = 'segc_gpa_v1';
const blankRow = (patch = {}) => ({
  id: uid(), moduleId: '', name: '', coef: 2, credits: 4, td: '', exam: '', ratt: '', ...patch,
});
function loadGpa() {
  const data = loadJson(GPA_KEY, null);
  if (data?.scenarios?.length) return data;
  return {
    activeId: 's1',
    scenarios: [{
      id: 's1', name: 'السداسي الأول', weightTd: 40,
      rows: [
        blankRow({ name: 'اقتصاد جزئي 01', coef: 3, credits: 6 }),
        blankRow({ name: 'رياضيات 01', coef: 2, credits: 4 }),
        blankRow({ name: 'محاسبة مالية 01', coef: 2, credits: 4 }),
      ],
    }],
  };
}
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const validGrade = (v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 20);

export function CalculatorPage({ modules, student, setNotice }) {
  const [data, setData] = useState(loadGpa);
  const [search, setSearch] = useState('');
  const scenario = data.scenarios.find((s) => s.id === data.activeId) || data.scenarios[0];
  const wTd = scenario.weightTd / 100;
  const wExam = 1 - wTd;

  const persist = (next) => { setData(next); saveJson(GPA_KEY, next); };
  const updateScenario = (patch) => persist({
    ...data,
    scenarios: data.scenarios.map((s) => (s.id === scenario.id ? { ...s, ...patch } : s)),
  });
  const updateRow = (id, patch) => updateScenario({
    rows: scenario.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  });

  const computed = scenario.rows.map((r) => {
    const td = num(r.td); const exam = num(r.exam); const ratt = num(r.ratt);
    const coef = Math.max(0, Number(r.coef) || 0);
    const credits = Math.max(0, Number(r.credits) || 0);
    const effExam = ratt !== null && exam !== null ? Math.max(exam, ratt) : (ratt ?? exam);
    const complete = td !== null && effExam !== null && validGrade(td) && validGrade(effExam);
    const avg = complete ? td * wTd + effExam * wExam : null;
    const neededRatt = td === null || !validGrade(td) ? null : (10 - td * wTd) / wExam;
    return { ...r, td, exam, ratt, coef, credits, effExam, avg, complete, neededRatt };
  });
  const graded = computed.filter((r) => r.avg !== null && r.coef > 0);
  const totalCoef = graded.reduce((a, r) => a + r.coef, 0);
  const semAvg = totalCoef ? graded.reduce((a, r) => a + r.avg * r.coef, 0) / totalCoef : null;
  const totalCredits = computed.reduce((a, r) => a + r.credits, 0);
  const directCredits = computed.filter((r) => r.avg !== null && r.avg >= 10).reduce((a, r) => a + r.credits, 0);
  const earnedCredits = semAvg !== null && semAvg >= 10 && graded.length === computed.length && computed.length
    ? totalCredits : directCredits;
  const neededForSemester = (row) => {
    if (semAvg === null || semAvg >= 10 || row.avg === null || !row.coef || row.td === null) return null;
    const neededAvg = row.avg + ((10 - semAvg) * totalCoef) / row.coef;
    return (neededAvg - row.td * wTd) / wExam;
  };
  const suggestions = search.trim()
    ? modules.filter((m) => m.name.includes(search.trim())).slice(0, 8) : [];

  const addScenario = () => {
    const name = window.prompt('اسم السداسي أو السيناريو الجديد:', `سيناريو ${data.scenarios.length + 1}`);
    if (!name) return;
    const s = { id: uid(), name, weightTd: 40, rows: [blankRow()] };
    persist({ scenarios: [...data.scenarios, s], activeId: s.id });
  };
  const summaryText = () => [
    `حاسبة المعدل — ${scenario.name}`,
    `الوزن: الأعمال الموجهة TD ${scenario.weightTd}% + الامتحان ${100 - scenario.weightTd}%`,
    '',
    ...computed.map((r) => `${r.name || 'مقياس'} | المعامل ${r.coef} | الأرصدة ${r.credits} | TD ${r.td ?? '—'} | الامتحان ${r.exam ?? '—'}${r.ratt !== null ? ` | الاستدراك ${r.ratt}` : ''} | معدل المقياس ${r.avg !== null ? fmt2(r.avg) : '—'} | ${r.avg !== null && r.avg >= 10 ? 'ناجح' : 'يحتاج استدراكاً'}`),
    '',
    `المعدل السداسي: ${semAvg !== null ? fmt2(semAvg) : '—'} / 20`,
    `الأرصدة المحققة: ${earnedCredits} من ${totalCredits}`,
  ].join('\n');
  const printSummary = () => {
    const w = window.open('', '_blank');
    if (!w) { setNotice('تعذر فتح نافذة الطباعة. حمّل الملخص كنص بدلاً من ذلك.'); return; }
    const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>حاسبة المعدل</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;line-height:2;padding:32px;color:#12233f}h1{color:#0b53c4}pre{white-space:pre-wrap;font-family:inherit}</style></head>
      <body><h1>SEGC — حاسبة المعدل</h1><pre>${esc(summaryText())}</pre><script>window.print()</script></body></html>`);
    w.document.close();
  };

  return (
    <>
      <ToolHead icon="calculator" tone="blue" title="حاسبة المعدل"
        desc="أدخل نقاط الأعمال الموجهة TD والامتحان لكل مقياس، وتحسب لك معدل المقياس والمعدل السداسي والأرصدة، وشحال يلزمك في الاستدراك — حسب نظام الجامعات الجزائرية." />
      <div className="tabs" role="tablist" aria-label="السداسيات المحفوظة">
        {data.scenarios.map((s) => (
          <button key={s.id} role="tab" aria-selected={s.id === scenario.id}
            className={`tab ${s.id === scenario.id ? 'active' : ''}`}
            onClick={() => persist({ ...data, activeId: s.id })}>{s.name}</button>
        ))}
        <button className="tab" onClick={addScenario}><Icon name="plus" size={16} /> سداسي جديد</button>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="filters">
          <span>
            <label htmlFor="gpa-name">اسم السداسي / السيناريو</label>
            <input id="gpa-name" value={scenario.name} onChange={(e) => updateScenario({ name: e.target.value })} />
          </span>
          <span>
            <label htmlFor="gpa-weight">وزن TD والامتحان</label>
            <select id="gpa-weight" value={scenario.weightTd}
              onChange={(e) => updateScenario({ weightTd: Number(e.target.value) })}>
              <option value={40}>TD ‏40% + الامتحان 60% (الأكثر استعمالاً)</option>
              <option value={50}>TD ‏50% + الامتحان 50%</option>
              <option value={30}>TD ‏30% + الامتحان 70%</option>
              <option value={0}>الامتحان 100% (دون TD)</option>
            </select>
          </span>
          <span>
            <label htmlFor="gpa-search">أضف مقياساً من الكتالوج</label>
            <input id="gpa-search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم المقياس…" />
          </span>
        </div>
        {!!suggestions.length && (
          <div className="row">
            {suggestions.map((m) => (
              <button key={m.id} className="btn secondary small"
                onClick={() => {
                  updateScenario({ rows: [...scenario.rows, blankRow({ moduleId: m.id, name: m.name })] });
                  setSearch('');
                }}>
                <Icon name="plus" size={15} /> {m.name} ({m.level} • {m.semester})
              </button>
            ))}
          </div>
        )}
        <div className="row">
          <button className="btn secondary" onClick={() => updateScenario({ rows: [...scenario.rows, blankRow()] })}>
            <Icon name="plus" size={18} /> إضافة مقياس يدوياً
          </button>
          {data.scenarios.length > 1 && (
            <button className="btn danger" onClick={() => {
              if (!window.confirm(`حذف «${scenario.name}» نهائياً؟`)) return;
              const rest = data.scenarios.filter((s) => s.id !== scenario.id);
              persist({ scenarios: rest, activeId: rest[0].id });
            }}><Icon name="trash" size={18} /> حذف هذا السداسي</button>
          )}
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          معدل المقياس = TD × {scenario.weightTd}% + الامتحان × {100 - scenario.weightTd}%.
          إذا أدخلت نقطة الاستدراك تُحتسب النقطة الأفضل بين الامتحان والاستدراك.
          النقاط بين 0 و20، وتُحفظ حساباتك على هذا الجهاز.
        </p>
      </div>

      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card stat"><IconTile name="calculator" tone="blue" size={44} />
          <b>{semAvg !== null ? fmt2(semAvg) : '—'}</b>المعدل السداسي / 20</div>
        <div className="card stat"><IconTile name="award" tone="gold" size={44} />
          <b>{earnedCredits} / {totalCredits || 30}</b>الأرصدة المحققة</div>
        <div className="card stat"><IconTile name="check-circle" tone="green" size={44} />
          <b>{computed.filter((r) => r.avg !== null && r.avg >= 10).length} / {computed.length}</b>مقاييس ناجحة</div>
        <div className="card stat"><IconTile name="layers" tone="violet" size={44} />
          <b>{totalCoef}</b>مجموع المعاملات المحسوبة</div>
      </div>
      {semAvg !== null && (
        <div className={semAvg >= 10 ? 'success' : 'notice'} role="status">
          {semAvg >= 10
            ? `مبروك، المعدل السداسي ${fmt2(semAvg)}: ناجح بالتعويض، وتُحتسب لك أرصدة السداسي كاملة (${totalCredits} رصيداً) حتى لو بقيت مقاييس تحت 10.`
            : `المعدل السداسي ${fmt2(semAvg)} تحت 10: الأرصدة المحققة مباشرة هي أرصدة المقاييس الناجحة فقط (${directCredits}). راجع عمود «يلزمك في الاستدراك» لكل مقياس.`}
        </div>
      )}

      <div className="card gpa-table-card">
        <div className="table-scroll">
          <table className="gpa-table">
            <thead><tr>
              <th>المقياس</th><th>المعامل</th><th>الأرصدة</th><th>TD /20</th>
              <th>الامتحان /20</th><th>الاستدراك /20</th><th>معدل المقياس</th>
              <th>الحالة</th><th>يلزمك في الاستدراك</th><th aria-label="حذف" />
            </tr></thead>
            <tbody>
              {computed.map((r) => {
                const needSem = neededForSemester(r);
                const invalid = ![r.td, r.exam, r.ratt].every(validGrade);
                return (
                  <tr key={r.id} className={invalid ? 'row-invalid' : ''}>
                    <td><input aria-label="اسم المقياس" value={r.name} placeholder="اسم المقياس"
                      onChange={(e) => updateRow(r.id, { name: e.target.value })} /></td>
                    <td><input aria-label="المعامل" type="number" min="0" step="0.5" value={r.coef}
                      onChange={(e) => updateRow(r.id, { coef: e.target.value })} /></td>
                    <td><input aria-label="الأرصدة" type="number" min="0" step="1" value={r.credits}
                      onChange={(e) => updateRow(r.id, { credits: e.target.value })} /></td>
                    {['td', 'exam', 'ratt'].map((field) => (
                      <td key={field}>
                        <input aria-label={field === 'td' ? 'نقطة TD' : field === 'exam' ? 'نقطة الامتحان' : 'نقطة الاستدراك'}
                          type="number" min="0" max="20" step="0.25" value={r[field]}
                          className={!validGrade(num(r[field])) ? 'input-invalid' : ''}
                          onChange={(e) => updateRow(r.id, { [field]: e.target.value })} />
                      </td>
                    ))}
                    <td><b>{r.avg !== null ? fmt2(r.avg) : '—'}</b></td>
                    <td>{r.avg === null
                      ? <span className="chip amber">أدخل النقاط</span>
                      : r.avg >= 10
                        ? <span className="chip green">ناجح — {r.credits} أرصدة</span>
                        : <span className="chip">استدراك</span>}</td>
                    <td className="gpa-need">
                      {invalid ? 'النقاط بين 0 و20'
                        : r.avg !== null && r.avg >= 10 ? 'ناجح أصلاً'
                        : r.neededRatt === null ? 'أدخل نقطة TD أولاً'
                        : r.neededRatt > 20 ? `يحتاج ${fmt2(r.neededRatt)} — أكثر من 20، مستحيل في هذا المقياس وحده`
                        : r.neededRatt <= 0 ? 'يكفيك أي نقطة في الاستدراك'
                        : <>للمقياس: <b>{fmt2(r.neededRatt)}</b>
                            {needSem !== null && needSem > 0 && needSem <= 20 && <> • للمعدل السداسي 10: <b>{fmt2(needSem)}</b></>}
                            {needSem !== null && needSem > 20 && <> • المعدل السداسي يحتاج أكثر من 20 من هذا المقياس وحده</>}
                          </>}
                    </td>
                    <td><button className="btn danger small" aria-label={`حذف ${r.name || 'المقياس'}`}
                      onClick={() => updateScenario({ rows: scenario.rows.filter((x) => x.id !== r.id) })}>
                      <Icon name="trash" size={15} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!computed.length && <p className="muted">لا مقاييس بعد. أضف مقياساً من الكتالوج أو يدوياً.</p>}
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" onClick={printSummary}><Icon name="printer" size={18} /> طباعة الملخص</button>
          <button className="btn secondary" onClick={() => downloadText(`معدل-${scenario.name}.txt`, summaryText())}>
            <Icon name="download" size={18} /> تحميل الملخص
          </button>
          <button className="btn ghost" onClick={() => copyText(summaryText(), setNotice, 'تم نسخ ملخص المعدل.')}>
            <Icon name="copy" size={18} /> نسخ الملخص
          </button>
        </div>
        <p className="muted">
          قاعدة الأرصدة: المقياس الناجح (10 فأكثر) يعطي أرصدته مباشرة، وإذا بلغ المعدل السداسي 10
          تُحتسب أرصدة السداسي كاملة بالتعويض (عادة 30 رصيداً). تختلف بعض التفاصيل بين الجامعات،
          فراجع دليل كليتك عند الحاجة.
        </p>
      </div>
    </>
  );
}

/* ================= متابعة التقدم ================= */
const PROGRESS_KEY = 'segc_progress_v1';
export function ProgressPage({ db, student, modules, go, openModule, startRedo }) {
  const sid = student?.id || 'guest';
  const attempts = useMemo(
    () => db.attempts.filter((a) => a.studentId === sid)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [db.attempts, sid]);
  const [progress, setProgress] = useState(() => loadJson(PROGRESS_KEY, { modules: {}, tracked: [] }));
  const [search, setSearch] = useState('');
  const persist = (next) => { setProgress(next); saveJson(PROGRESS_KEY, next); };

  // Latest answer per question decides whether it is still «غلطت فيها».
  const wrong = useMemo(() => {
    const latest = new Map();
    attempts.forEach((a) => {
      (a.details || []).forEach((d) => latest.set(d.questionId, { ...d, attemptAt: a.createdAt }));
    });
    return [...latest.values()].filter((d) => d.selectedIndex !== d.correctIndex);
  }, [attempts]);
  const wrongByModule = useMemo(() => {
    const groups = {};
    wrong.forEach((d) => {
      const key = d.moduleName || 'مقاييس مختلطة';
      groups[key] = groups[key] || [];
      groups[key].push(d);
    });
    return Object.entries(groups);
  }, [wrong]);
  const hasDetails = attempts.some((a) => (a.details || []).length);

  const relevant = useMemo(() => {
    let list;
    if (student) {
      list = modules.filter((m) => m.deptId === student.deptId && m.level === student.level &&
        (m.specialty === student.specialty || m.specialty === 'جذع مشترك' || m.specialty.startsWith('مسار')));
    } else {
      const attemptedIds = new Set(attempts.map((a) => a.moduleId));
      list = modules.filter((m) => attemptedIds.has(m.id) || progress.tracked.includes(m.id));
    }
    const trackedExtra = modules.filter((m) => progress.tracked.includes(m.id) && !list.some((x) => x.id === m.id));
    return [...list, ...trackedExtra];
  }, [modules, student, attempts, progress.tracked]);

  const moduleStats = (mod) => {
    const entry = progress.modules[mod.id] || { percent: 0, lessons: {} };
    const lessons = moduleLessons(mod);
    const doneLessons = lessons.filter((l) => entry.lessons?.[l.id]).length;
    const manual = Math.max(entry.percent || 0, lessons.length ? (doneLessons / lessons.length) * 100 : 0);
    const mine = attempts.filter((a) => a.moduleId === mod.id);
    const testPct = mine.length ? (mine.reduce((a, x) => a + x.score20, 0) / mine.length) * 5 : null;
    const combined = testPct === null ? manual : manual * 0.6 + testPct * 0.4;
    return { entry, lessons, doneLessons, manual, mine, testPct, combined };
  };
  const overall = relevant.length
    ? relevant.reduce((a, m) => a + moduleStats(m).combined, 0) / relevant.length : 0;
  const totalQuestions = attempts.reduce((a, x) => a + (x.total || 0), 0);
  const totalCorrect = attempts.reduce((a, x) => a + (x.correct || 0), 0);
  const avg = attempts.length ? attempts.reduce((a, x) => a + x.score20, 0) / attempts.length : null;
  const best = attempts.length ? Math.max(...attempts.map((a) => a.score20)) : null;
  const streak = useMemo(() => {
    const days = new Set(attempts.map((a) => new Date(a.createdAt).toDateString()));
    let count = 0;
    const cursor = new Date();
    if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
    while (days.has(cursor.toDateString())) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    return count;
  }, [attempts]);
  const deptBreakdown = useMemo(() => DEPARTMENTS.map((d) => {
    const ids = new Set(modules.filter((m) => m.deptId === d.id).map((m) => m.id));
    const mine = attempts.filter((a) => ids.has(a.moduleId));
    return {
      dept: d, count: mine.length,
      avg: mine.length ? mine.reduce((a, x) => a + x.score20, 0) / mine.length : null,
    };
  }).filter((x) => x.count), [attempts, modules]);

  const setModuleProgress = (modId, patch) => persist({
    ...progress,
    modules: {
      ...progress.modules,
      [modId]: { percent: 0, lessons: {}, ...(progress.modules[modId] || {}), ...patch },
    },
  });
  const suggestions = search.trim()
    ? modules.filter((m) => m.name.includes(search.trim()) && !relevant.some((x) => x.id === m.id)).slice(0, 6) : [];

  return (
    <>
      <ToolHead icon="chart" tone="green" title="متابعة التقدم"
        desc="نسبة مراجعتك في كل مقياس، نتائج اختباراتك، والأسئلة التي أخطأت فيها لتُعيدها حتى تتقنها." />
      {!student && (
        <div className="notice">تتابع تقدمك كزائر على هذا الجهاز. أنشئ حساب طالب لحفظ نتائجك باسمك وتخصصك.
          {' '}<button className="btn ghost small" onClick={() => go('account')}>إنشاء حساب</button></div>
      )}
      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card stat progress-ring-card">
          <Ring percent={overall} label="تقدمك العام" />
          <p className="muted">من {relevant.length} مقياساً متابَعاً</p>
        </div>
        <div className="card stat"><IconTile name="clipboard-check" tone="blue" size={44} /><b>{attempts.length}</b>اختباراً منجزاً</div>
        <div className="card stat"><IconTile name="award" tone="gold" size={44} /><b>{avg !== null ? fmt2(avg) : '—'}</b>المعدل / 20 — الأفضل {best !== null ? fmt2(best) : '—'}</div>
        <div className="card stat"><IconTile name="target" tone="rose" size={44} />
          <b>{totalQuestions ? `${Math.round((totalCorrect / totalQuestions) * 100)}%` : '—'}</b>
          الدقة ({totalCorrect} صحيحة من {totalQuestions} سؤالاً)</div>
        <div className="card stat"><IconTile name="flame" tone="gold" size={44} /><b>{streak}</b>أيام متتالية من المراجعة</div>
        <div className="card stat"><IconTile name="x-circle" tone="rose" size={44} /><b>{wrong.length}</b>سؤالاً أخطأت فيه ويحتاج إعادة</div>
      </div>

      {!!deptBreakdown.length && (
        <>
          <h2>تقدمك حسب القسم</h2>
          <div className="grid" style={{ marginBottom: 16 }}>
            {deptBreakdown.map(({ dept, count, avg: dAvg }) => (
              <div className="card" key={dept.id}>
                <h3 className="icon-title"><IconTile name={dept.icon} tone="sky" size={40} /> قسم {dept.name}</h3>
                <p className="muted">{count} اختباراً • المعدل {dAvg !== null ? fmt2(dAvg) : '—'} / 20</p>
                <div className="progress"><div style={{ width: `${dAvg !== null ? dAvg * 5 : 0}%` }} /></div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2>الأسئلة اللي غلطت فيها</h2>
      {!attempts.length && <p className="muted">لم تُنجز أي اختبار بعد. ابدأ اختباراً وستظهر هنا الأسئلة التي تخطئ فيها لتُعيدها.</p>}
      {!!attempts.length && !hasDetails && (
        <p className="muted">اختباراتك السابقة حُفظت قبل تفعيل حفظ تفاصيل الأسئلة. الاختبارات الجديدة ستجمع هنا كل سؤال تخطئ فيه.</p>
      )}
      {hasDetails && !wrong.length && (
        <div className="success">أحسنت، لا أسئلة خاطئة متبقية. كل ما أخطأت فيه أعدته وأتقنته.</div>
      )}
      {!!wrong.length && (
        <div className="row" style={{ marginBottom: 12 }}>
          <button className="btn" onClick={() => startRedo(wrong)}>
            <Icon name="rotate-ccw" size={18} /> عاود كل الأسئلة الخاطئة ({wrong.length})
          </button>
        </div>
      )}
      {wrongByModule.map(([moduleName, list]) => (
        <section className="card" key={moduleName} style={{ marginBottom: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>{moduleName} — {list.length} سؤالاً</h3>
            <button className="btn secondary small" onClick={() => startRedo(list)}>
              <Icon name="rotate-ccw" size={16} /> عاودها
            </button>
          </div>
          {list.map((d) => (
            <div className="wrong-q" key={d.questionId}>
              <b>{d.text}</b>
              <p className="muted" style={{ margin: '4px 0' }}>
                إجابتك: {d.selectedIndex === undefined || d.selectedIndex === null ? 'دون إجابة' : d.options[d.selectedIndex]}
                {' '}• الصحيحة: <b>{d.options[d.correctIndex]}</b>
                {d.chapter ? ` • ${d.chapter}` : ''}
              </p>
              {d.explanation && <p className="muted" style={{ margin: 0 }}>الشرح: {d.explanation}</p>}
            </div>
          ))}
        </section>
      ))}

      <h2>نسبة المراجعة في كل مقياس</h2>
      <p className="muted">
        حرّك مؤشر المراجعة أو علّم الدروس المقروءة، وتُدمج نتيجتك في اختبارات المقياس:
        التقدم = المراجعة × 60% + معدل الاختبارات × 40%.
      </p>
      <div className="card" style={{ marginBottom: 14 }}>
        <label htmlFor="progress-search">أضف مقياساً للمتابعة</label>
        <input id="progress-search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم المقياس…" />
        {!!suggestions.length && (
          <div className="row">
            {suggestions.map((m) => (
              <button key={m.id} className="btn secondary small"
                onClick={() => { persist({ ...progress, tracked: [...new Set([...progress.tracked, m.id])] }); setSearch(''); }}>
                <Icon name="plus" size={15} /> {m.name} ({m.level} • {m.semester})
              </button>
            ))}
          </div>
        )}
      </div>
      {!relevant.length && <p className="muted">لا مقاييس متابَعة بعد. أضف مقياساً من البحث أعلاه أو أنشئ حساباً بتخصصك.</p>}
      <div className="grid">
        {relevant.map((mod) => {
          const s = moduleStats(mod);
          return (
            <article className="card" key={mod.id}>
              <span className="chip">{mod.level}</span><span className="chip">{mod.semester}</span>
              <span className="chip amber">{Math.round(s.combined)}% تقدماً</span>
              <h3>{mod.name}</h3>
              <p className="muted">{mod.specialty} • {s.mine.length} اختباراً
                {s.testPct !== null ? ` • معدل الاختبارات ${fmt2(s.testPct / 5)} / 20` : ' • لا اختبارات بعد'}</p>
              <div className="progress" aria-hidden="true"><div style={{ width: `${clamp(s.combined, 0, 100)}%` }} /></div>
              <label htmlFor={`prog-${mod.id}`}>نسبة المراجعة اليدوية: {Math.round(s.manual)}%</label>
              <input id={`prog-${mod.id}`} type="range" min="0" max="100" step="5"
                value={s.entry.percent || 0}
                onChange={(e) => setModuleProgress(mod.id, { percent: Number(e.target.value) })} />
              <div className="lesson-checks">
                {s.lessons.map((l) => (
                  <label key={l.id} className="check-row">
                    <input type="checkbox" checked={Boolean(s.entry.lessons?.[l.id])}
                      onChange={(e) => setModuleProgress(mod.id, {
                        lessons: { ...(s.entry.lessons || {}), [l.id]: e.target.checked },
                      })} />
                    <span>{l.title}</span>
                  </label>
                ))}
              </div>
              <p className="muted">دروس مقروءة: {s.doneLessons} من {s.lessons.length}</p>
              <button className="btn small" onClick={() => openModule(mod)}>فتح المقياس</button>
            </article>
          );
        })}
      </div>
    </>
  );
}

/* ================= مؤقت التركيز ================= */
const FOCUS_KEY = 'segc_focus_v1';
export function FocusPage({ startQuickTest, setNotice }) {
  const [settings, setSettings] = useState(() => ({
    focus: 25, breakMin: 5, cycles: 4, today: { date: '', count: 0, minutes: 0 },
    ...loadJson(FOCUS_KEY, {}),
  }));
  const [phase, setPhase] = useState('focus');
  const [cycle, setCycle] = useState(1);
  const [remaining, setRemaining] = useState(settings.focus * 60);
  const [running, setRunning] = useState(false);
  const [finishedFocus, setFinishedFocus] = useState(false);
  const total = (phase === 'focus' ? settings.focus : settings.breakMin) * 60;
  const todayKey = new Date().toDateString();
  const today = settings.today?.date === todayKey ? settings.today : { date: todayKey, count: 0, minutes: 0 };

  const persist = (next) => { setSettings(next); saveJson(FOCUS_KEY, next); };
  const reset = (nextPhase = 'focus', nextCycle = 1) => {
    setRunning(false); setPhase(nextPhase); setCycle(nextCycle);
    setRemaining((nextPhase === 'focus' ? settings.focus : settings.breakMin) * 60);
  };

  useEffect(() => {
    if (!running) return undefined;
    const iv = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(iv);
  }, [running]);

  useEffect(() => {
    if (remaining > 0 || !running) return;
    setRunning(false);
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    const doneFocus = phase === 'focus';
    if (doneFocus) {
      persist({
        ...settings,
        today: { date: todayKey, count: today.count + 1, minutes: today.minutes + settings.focus },
      });
      setFinishedFocus(true);
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      const title = doneFocus ? 'انتهت جلسة التركيز' : 'انتهت الراحة';
      const body = doneFocus ? 'أحسنت. خذ راحة قصيرة، ثم اختبر نفسك.' : 'نوض تقرا: ابدأ جلسة تركيز جديدة.';
      if (navigator.serviceWorker?.ready) {
        navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, {
          body, dir: 'rtl', lang: 'ar', tag: 'segc-focus',
          icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
        })).catch(() => {});
      } else {
        try { new Notification(title, { body, dir: 'rtl', lang: 'ar' }); } catch { /* unsupported */ }
      }
    }
    setNotice(doneFocus ? 'انتهت جلسة التركيز. خذ راحتك ثم اختبر نفسك.' : 'انتهت الراحة. ابدأ جلسة تركيز جديدة.');
    if (doneFocus && cycle < settings.cycles) {
      setPhase('break'); setRemaining(settings.breakMin * 60);
    } else if (doneFocus) {
      setPhase('break'); setRemaining(settings.breakMin * 60);
    } else {
      const nextCycle = cycle >= settings.cycles ? 1 : cycle + 1;
      setCycle(nextCycle); setPhase('focus'); setRemaining(settings.focus * 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, running]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const pct = total ? ((total - remaining) / total) * 100 : 0;
  const updateSetting = (field, value) => {
    const next = { ...settings, [field]: clamp(Number(value) || 1, 1, field === 'cycles' ? 12 : 180) };
    persist(next);
    if (!running) {
      setRemaining((phase === 'focus' ? next.focus : next.breakMin) * 60);
    }
  };

  return (
    <>
      <ToolHead icon="pomodoro" tone="rose" title="مؤقت التركيز"
        desc="تقنية بومودورو: 25 دقيقة قراية مركّزة ثم 5 دقائق راحة، وتقدر تعدّل المدد وعدد الدورات. عند الانتهاء يهتز الهاتف ويصلك إشعار إن سمحت به." />
      <section className="card focus-card" aria-label="مؤقت التركيز">
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className={`chip ${phase === 'focus' ? 'green' : 'amber'}`}>
            {phase === 'focus' ? 'وقت التركيز — اقرأ وراجع' : 'وقت الراحة — تنفّس وارتح'}
          </span>
          <span className="chip">الدورة {cycle} من {settings.cycles}</span>
          <span className="chip">اليوم: {today.count} جلسات • {today.minutes} دقيقة تركيز</span>
        </div>
        <div className="focus-ring">
          <Ring percent={pct} size={240} label={phase === 'focus' ? 'تركيز' : 'راحة'} />
          <div className="focus-time" aria-live="off">{mm}:{ss}</div>
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          {!running
            ? <button className="btn" onClick={() => { setFinishedFocus(false); setRunning(true); }}>
                <Icon name="play" size={18} /> {remaining === total ? 'ابدأ' : 'استئناف'}
              </button>
            : <button className="btn secondary" onClick={() => setRunning(false)}>
                <Icon name="pause" size={18} /> إيقاف مؤقت
              </button>}
          <button className="btn ghost" onClick={() => reset()}>
            <Icon name="rotate-ccw" size={18} /> إعادة من الأول
          </button>
          <button className="btn ghost" onClick={() => reset(phase === 'focus' ? 'break' : 'focus', cycle)}>
            تخطَّ إلى {phase === 'focus' ? 'الراحة' : 'التركيز'}
          </button>
        </div>
        {finishedFocus && (
          <div className="success" role="status">
            كملت جلسة تركيز. ثبّت ما قرأته الآن باختبار سريع.
            {' '}<button className="btn small" onClick={startQuickTest}>
              <Icon name="target" size={16} /> اختبر نفسك
            </button>
          </div>
        )}
        <div className="filters" style={{ marginTop: 16 }}>
          <span><label htmlFor="focus-min">دقائق التركيز</label>
            <input id="focus-min" type="number" min="1" max="180" value={settings.focus} disabled={running}
              onChange={(e) => updateSetting('focus', e.target.value)} /></span>
          <span><label htmlFor="break-min">دقائق الراحة</label>
            <input id="break-min" type="number" min="1" max="60" value={settings.breakMin} disabled={running}
              onChange={(e) => updateSetting('breakMin', e.target.value)} /></span>
          <span><label htmlFor="focus-cycles">عدد الدورات</label>
            <input id="focus-cycles" type="number" min="1" max="12" value={settings.cycles} disabled={running}
              onChange={(e) => updateSetting('cycles', e.target.value)} /></span>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          أبعد الهاتف عن المشتتات أثناء التركيز، ودوّن ما فهمته في تنظيم الملخصات أثناء الراحة.
          يبقى المؤقت يعمل ما دام التطبيق مفتوحاً في المتصفح.
        </p>
      </section>
    </>
  );
}

/* ================= مساعدة المذكرة ================= */
const THESIS_SECTIONS = [
  ['اختيار الموضوع', 'اختر موضوعاً ضيقاً قابلاً للدراسة في الوقت المتاح، مرتبطاً بتخصصك وبمشكلة حقيقية في مؤسسة أو قطاع جزائري. تأكد من توفر المراجع والبيانات وإمكانية الدراسة الميدانية قبل اعتماد الموضوع مع المشرف.'],
  ['الإشكالية والفرضيات', 'صغ الإشكالية في سؤال رئيسي واحد واضح، ثم أسئلة فرعية، وفرضيات قابلة للاختبار تجيب عنها. مثال: إلى أي مدى يؤثر التسويق الرقمي في قرار شراء المستهلك الجزائري؟ وفرضية: يؤثر التسويق عبر مواقع التواصل إيجاباً في قرار الشراء.'],
  ['خطة البحث', 'قسّم العمل عادة إلى فصلين أو ثلاثة: فصل مفاهيمي نظري، فصل يربط المتغيرات ويعرض الدراسات السابقة، وفصل تطبيقي ميداني. كل فصل بمقدمة صغيرة وخاتمة تلخص ما توصلت إليه وتمهّد للفصل الموالي.'],
  ['الجانب النظري', 'عرّف المفاهيم الأساسية من مراجع موثوقة، اعرض النظريات والنماذج، وقارن بين الدراسات السابقة (الهدف، المنهج، العينة، أهم النتائج) في جدول، ثم بيّن ما ستضيفه دراستك. وثّق كل معلومة بمصدرها.'],
  ['الجانب التطبيقي', 'عرّف بالمؤسسة أو ميدان الدراسة، اشرح أداة جمع البيانات (استبيان، مقابلة، وثائق)، وصف العينة، ثم اعرض النتائج في جداول وأشكال مع التعليق عليها وربطها بالفرضيات. لا تكتفِ بعرض الأرقام دون تفسير.'],
  ['الخاتمة والتوصيات', 'أجب عن الإشكالية مباشرة، لخّص أهم النتائج ومدى تحقق الفرضيات، ثم قدّم توصيات عملية للمؤسسة وآفاقاً لبحوث مستقبلية. الخاتمة لا تُدخل معلومات جديدة.'],
];
const PLAN_LICENCE = `خطة مذكرة ليسانس نموذجية
العنوان: أثر .......... في .......... — دراسة حالة ..........

المقدمة: تمهيد، إشكالية، أسئلة فرعية، فرضيات، أهمية الدراسة وأهدافها، منهج الدراسة، حدود الدراسة، هيكل البحث.

الفصل الأول: الإطار المفاهيمي لـ..........
المبحث الأول: مفهوم .......... وخصائصه
المبحث الثاني: أبعاد .......... والعوامل المؤثرة فيه
المبحث الثالث: علاقة .......... بـ..........

الفصل الثاني: دراسة حالة ..........
المبحث الأول: تقديم المؤسسة / ميدان الدراسة
المبحث الثاني: منهجية الدراسة الميدانية وأدواتها
المبحث الثالث: عرض النتائج ومناقشتها واختبار الفرضيات

الخاتمة: النتائج، التوصيات، آفاق البحث
قائمة المراجع
الملاحق`;
const PLAN_MASTER = `خطة مذكرة ماستر نموذجية
العنوان: .......... وعلاقته بـ.......... في المؤسسات الجزائرية — دراسة ميدانية

المقدمة: إشكالية، فرضيات، نموذج الدراسة ومتغيراتها، الدراسات السابقة وموقع الدراسة الحالية، المنهج والأدوات، حدود الدراسة.

الفصل الأول: التأصيل النظري للمتغير المستقل
المبحث الأول: المفهوم والتطور التاريخي
المبحث الثاني: الأبعاد والمؤشرات
المبحث الثالث: النظريات والنماذج المفسرة

الفصل الثاني: المتغير التابع وعلاقته بالمتغير المستقل
المبحث الأول: مفهوم المتغير التابع وأبعاده
المبحث الثاني: آليات تأثير المتغير المستقل فيه
المبحث الثالث: عرض الدراسات السابقة ومناقشتها

الفصل الثالث: الدراسة الميدانية
المبحث الأول: تقديم ميدان الدراسة
المبحث الثاني: إجراءات الدراسة (المجتمع، العينة، الاستبيان، الصدق والثبات)
المبحث الثالث: تحليل النتائج واختبار الفرضيات ومناقشتها

الخاتمة: النتائج، التوصيات، حدود الدراسة وآفاقها
قائمة المراجع — الملاحق (الاستبيان، الجداول الإحصائية)`;
const REFERENCES_GUIDE = [
  ['كتاب بالعربية (APA)', 'بن عمر، محمد. (2020). إدارة الموارد البشرية في المؤسسة الجزائرية. دار الهدى، الجزائر.'],
  ['كتاب بالفرنسية', 'Kotler, P., & Keller, K. L. (2016). Marketing management (15e éd.). Pearson.'],
  ['مقال في مجلة', 'حمداوي، سعاد. (2022). أثر التسويق الرقمي في سلوك المستهلك. مجلة العلوم التجارية، 15(2)، 45-68.'],
  ['Article en français', 'Dupont, J. (2021). La finance islamique en Algérie. Revue d’économie appliquée, 9(1), 112-130.'],
  ['مذكرة جامعية', 'مرابط، ياسين. (2023). دور التدقيق الداخلي في تحسين الأداء المالي [مذكرة ماستر، جامعة الجزائر 3].'],
  ['موقع إلكتروني', 'الديوان الوطني للإحصائيات. (2024). إحصائيات التجارة الخارجية. https://www.ons.dz — تاريخ الاطلاع: 10 جانفي 2025.'],
  ['التهميش داخل النص', 'عند النقل بالمعنى: (بن عمر، 2020، ص 45). وعند الاقتباس الحرفي يوضع النص بين علامتي تنصيص مع ذكر الصفحة دائماً.'],
];
const THESIS_CHECKLIST = [
  'صفحة الغلاف: الجامعة، الكلية، القسم، العنوان، إعداد الطالب، إشراف الأستاذ، السنة الجامعية',
  'الإهداء والشكر (اختياري) ثم ملخص بالعربية وآخر بالفرنسية أو الإنجليزية مع الكلمات المفتاحية',
  'فهرس المحتويات وفهرس الجداول والأشكال مع ترقيم الصفحات',
  'ترقيم العناوين بشكل موحد: فصل، مبحث، مطلب، فرع',
  'التهميش موحد في كامل المذكرة (APA أو منهج كليتك) دون خلط بين الأساليب',
  'كل جدول وشكل له عنوان ورقم ومصدر أسفله',
  'قائمة المراجع مرتبة أبجدياً وتطابق ما ورد في التهميش',
  'الملاحق مرقمة ومشار إليها داخل النص (الاستبيان، الهيكل التنظيمي...)',
  'مراجعة لغوية وإملائية وتوحيد المصطلحات والاختصارات',
  'عدد الصفحات والخط والهوامش حسب دليل كليتك قبل الطباعة',
];
const THESIS_KEY = 'segc_thesis_check_v1';

export function ThesisPage({ setNotice }) {
  const [checked, setChecked] = useState(() => loadJson(THESIS_KEY, {}));
  const [title, setTitle] = useState('');
  const [degree, setDegree] = useState('ماستر');
  const [chapters, setChapters] = useState('الإطار النظري للموضوع\nالعلاقة بين المتغيرات والدراسات السابقة\nالدراسة الميدانية وتحليل النتائج');
  const [outline, setOutline] = useState('');
  const toggle = (item) => {
    const next = { ...checked, [item]: !checked[item] };
    setChecked(next); saveJson(THESIS_KEY, next);
  };
  const buildOutline = () => {
    const list = chapters.split('\n').map((c) => c.trim()).filter(Boolean);
    if (!title.trim() || !list.length) { setNotice('اكتب عنوان المذكرة وفصلاً واحداً على الأقل.'); return; }
    const text = [
      `خطة مذكرة ${degree}`,
      `العنوان: ${title.trim()}`,
      '',
      'المقدمة',
      '  - تمهيد وإشكالية الدراسة',
      '  - الأسئلة الفرعية والفرضيات',
      '  - أهمية الدراسة وأهدافها',
      '  - منهج الدراسة وأدواتها وحدودها',
      '  - الدراسات السابقة وهيكل البحث',
      '',
      ...list.flatMap((c, i) => [
        `الفصل ${['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'][i] || i + 1}: ${c}`,
        '  المبحث الأول: ..........',
        '  المبحث الثاني: ..........',
        '  المبحث الثالث: ..........',
        '  خاتمة الفصل',
        '',
      ]),
      'الخاتمة العامة: النتائج، اختبار الفرضيات، التوصيات، آفاق البحث',
      'قائمة المراجع',
      'الملاحق',
    ].join('\n');
    setOutline(text);
  };
  return (
    <>
      <ToolHead icon="thesis" tone="violet" title="مساعدة المذكرة"
        desc="منهجية إعداد مذكرة التخرج خطوة بخطوة، نماذج خطط جاهزة لليسانس والماستر، طريقة كتابة المراجع، وبنّاء خطة خاص بموضوعك." />
      <h2>منهجية المذكرة</h2>
      <div className="grid" style={{ marginBottom: 16 }}>
        {THESIS_SECTIONS.map(([titleS, body], i) => (
          <details className="card thesis-section" key={titleS} open={i === 0}>
            <summary><IconTile name="book-open" tone="violet" size={36} /> {i + 1}. {titleS}</summary>
            <p className="muted">{body}</p>
          </details>
        ))}
      </div>
      <h2>نماذج خطط جاهزة</h2>
      <div className="grid" style={{ marginBottom: 16 }}>
        {[['خطة مذكرة ليسانس', PLAN_LICENCE], ['خطة مذكرة ماستر', PLAN_MASTER]].map(([name, plan]) => (
          <div className="card" key={name}>
            <h3 className="icon-title"><IconTile name="layers" tone="sky" size={40} /> {name}</h3>
            <pre className="wrap plan-preview">{plan}</pre>
            <div className="row">
              <button className="btn small" onClick={() => copyText(plan, setNotice, 'تم نسخ نموذج الخطة.')}>
                <Icon name="copy" size={16} /> نسخ الخطة
              </button>
              <button className="btn secondary small" onClick={() => downloadText(`${name}.txt`, plan)}>
                <Icon name="download" size={16} /> تحميل
              </button>
            </div>
          </div>
        ))}
      </div>
      <section className="card" style={{ marginBottom: 16 }} aria-label="بنّاء خطة المذكرة">
        <h2 className="icon-title"><IconTile name="edit" tone="green" size={44} /> ابنِ خطة مذكرتك</h2>
        <label htmlFor="thesis-title">عنوان المذكرة</label>
        <input id="thesis-title" value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: أثر التسويق الرقمي في قرار شراء المستهلك الجزائري" />
        <label htmlFor="thesis-degree">المستوى</label>
        <select id="thesis-degree" value={degree} onChange={(e) => setDegree(e.target.value)}>
          <option>ليسانس</option><option>ماستر</option>
        </select>
        <label htmlFor="thesis-chapters">عناوين الفصول (فصل في كل سطر)</label>
        <textarea id="thesis-chapters" rows={4} value={chapters} onChange={(e) => setChapters(e.target.value)} />
        <button className="btn" onClick={buildOutline}><Icon name="sparkles" size={18} /> توليد الخطة</button>
        {outline && (
          <div className="ai-out">
            <pre className="wrap">{outline}</pre>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn small" onClick={() => copyText(outline, setNotice, 'تم نسخ خطتك.')}>
                <Icon name="copy" size={16} /> نسخ
              </button>
              <button className="btn secondary small" onClick={() => downloadText('خطة-المذكرة.txt', outline)}>
                <Icon name="download" size={16} /> تحميل
              </button>
            </div>
          </div>
        )}
      </section>
      <h2>كتابة المراجع والتهميش (APA)</h2>
      <div className="card" style={{ marginBottom: 16 }}>
        {REFERENCES_GUIDE.map(([kind, example]) => (
          <div className="ref-row" key={kind}>
            <b>{kind}</b>
            <p className="muted" style={{ margin: '2px 0 0' }}>{example}</p>
          </div>
        ))}
        <p className="muted">رتّب قائمة المراجع أبجدياً بلقب المؤلف، ووحّد أسلوب التهميش في كامل المذكرة. إذا طلبت كليتك أسلوباً آخر فاتّب دليلها.</p>
      </div>
      <h2>قائمة التنسيق قبل التسليم</h2>
      <div className="card">
        {THESIS_CHECKLIST.map((item) => (
          <label key={item} className="check-row">
            <input type="checkbox" checked={Boolean(checked[item])} onChange={() => toggle(item)} />
            <span style={checked[item] ? { textDecoration: 'line-through', color: 'var(--muted)' } : {}}>{item}</span>
          </label>
        ))}
        <p className="muted" style={{ marginBottom: 0 }}>
          أنجزت {THESIS_CHECKLIST.filter((i) => checked[i]).length} من {THESIS_CHECKLIST.length} عناصر. تُحفظ القائمة على هذا الجهاز.
        </p>
      </div>
    </>
  );
}

/* ================= تصوير الدروس وتحويلها PDF ================= */
const SCANS_KEY = 'segc_scans_v1';
async function fileToPage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      id: uid(), name: file.name,
      dataUrl: canvas.toDataURL('image/jpeg', 0.82),
      width: canvas.width, height: canvas.height,
    };
  } finally { URL.revokeObjectURL(url); }
}
async function rotatePage(page) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = page.dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalHeight;
  canvas.height = img.naturalWidth;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return { ...page, dataUrl: canvas.toDataURL('image/jpeg', 0.85), width: canvas.width, height: canvas.height };
}

export function ScanPage({ update, student, setNotice, go }) {
  const [pages, setPages] = useState([]);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [records, setRecords] = useState(() => loadJson(SCANS_KEY, []));
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);

  const addFiles = async (fileList) => {
    const files = [...(fileList || [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    setBusy(true);
    try {
      const added = [];
      for (const f of files) added.push(await fileToPage(f));
      setPages((p) => [...p, ...added]);
      setNotice(`أُضيفت ${added.length} صفحة. رتّبها ثم حوّلها إلى PDF.`);
    } catch {
      setNotice('تعذر قراءة إحدى الصور. جرّب صورة أخرى بصيغة JPG أو PNG.');
    } finally { setBusy(false); }
  };
  const move = (idx, dir) => {
    const next = [...pages];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setPages(next);
  };
  const generate = async (saveToLibrary) => {
    if (!pages.length) { setNotice('صوّر أو اختر صورة واحدة على الأقل أولاً.'); return; }
    setBusy(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const pageW = 210; const pageH = 297; const margin = 10;
      pages.forEach((p, i) => {
        if (i > 0) doc.addPage();
        const ratio = Math.min((pageW - margin * 2) / p.width, (pageH - margin * 2) / p.height);
        const w = p.width * ratio; const h = p.height * ratio;
        doc.addImage(p.dataUrl, 'JPEG', (pageW - w) / 2, (pageH - h) / 2, w, h);
      });
      const name = (title.trim() || 'درس-ممسوح').replace(/[\\/:*?"<>|]/g, '');
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `${name}.pdf`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      const record = { id: uid(), title: title.trim() || 'درس ممسوح', pages: pages.length, createdAt: Date.now() };
      const nextRecords = [record, ...records].slice(0, 30);
      setRecords(nextRecords); saveJson(SCANS_KEY, nextRecords);
      if (saveToLibrary) {
        const fileId = uid();
        await storeFileBlob(fileId, new File([blob], `${name}.pdf`, { type: 'application/pdf' }));
        update((d) => {
          d.files.push({
            id: fileId, title: record.title, desc: `درس ممسوح بالهاتف — ${pages.length} صفحة`,
            kind: 'درس ممسوح PDF', fileName: `${name}.pdf`, mime: 'application/pdf',
            size: blob.size, url: '', moduleId: '', moduleName: '',
            university: student?.university || '', deptId: student?.deptId || '',
            specialty: student?.specialty || '', level: student?.level || '', semester: '',
            publisher: student?.name || 'زائر', publisherId: student?.id || 'guest',
            createdAt: new Date().toISOString(),
          });
          d.saves.push({
            id: uid(), studentId: student?.id || 'guest', itemType: 'file',
            itemId: fileId, title: record.title,
          });
        });
        setNotice('تم إنشاء PDF وتحميله وحفظه في مكتبتك الشخصية.');
      } else {
        setNotice('تم إنشاء PDF وتحميله بنجاح.');
      }
    } catch (e) {
      setNotice(`تعذر إنشاء PDF: ${e.message}`);
    } finally { setBusy(false); }
  };

  return (
    <>
      <ToolHead icon="scan" tone="sky" title="تصوير الدروس وتحويلها PDF"
        desc="صوّر صفحات الدرس أو اخترها من المعرض، رتّبها ودوّرها، ثم حوّلها إلى ملف PDF واحد بحجم A4 جاهز للحفظ والمشاركة." />
      <div className="card" style={{ marginBottom: 16 }}>
        <label htmlFor="scan-title">عنوان الدرس / اسم ملف PDF</label>
        <input id="scan-title" value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: محاضرة الاقتصاد الجزئي — الفصل الأول" />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden
          aria-label="تصوير صفحة بالكاميرا"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        <input ref={galleryRef} type="file" accept="image/*" multiple hidden
          aria-label="اختيار صور من المعرض"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        <div className="row">
          <button className="btn" disabled={busy} onClick={() => cameraRef.current?.click()}>
            <Icon name="camera" size={18} /> صوّر بالكاميرا
          </button>
          <button className="btn secondary" disabled={busy} onClick={() => galleryRef.current?.click()}>
            <Icon name="image" size={18} /> اختر من المعرض
          </button>
          <span className="chip">{pages.length} صفحة جاهزة</span>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          تُصغَّر الصور الكبيرة تلقائياً لتخفيف حجم الملف، وتتم المعالجة كاملة على هاتفك دون رفع صورك إلى أي خادم.
        </p>
      </div>
      {!!pages.length && (
        <>
          <div className="scan-grid">
            {pages.map((p, i) => (
              <figure className="card scan-page" key={p.id}>
                <img src={p.dataUrl} alt={`صفحة ${i + 1} من الدرس الممسوح`} />
                <figcaption>
                  <b>صفحة {i + 1}</b>
                  <span className="row">
                    <button className="btn ghost small" aria-label="تقديم الصفحة" disabled={i === 0}
                      onClick={() => move(i, -1)}><Icon name="arrow-up" size={16} /></button>
                    <button className="btn ghost small" aria-label="تأخير الصفحة" disabled={i === pages.length - 1}
                      onClick={() => move(i, 1)}><Icon name="arrow-down" size={16} /></button>
                    <button className="btn ghost small" aria-label="تدوير الصفحة"
                      onClick={async () => {
                        const rotated = await rotatePage(p);
                        setPages(pages.map((x) => (x.id === p.id ? rotated : x)));
                      }}><Icon name="rotate-cw" size={16} /></button>
                    <button className="btn danger small" aria-label="حذف الصفحة"
                      onClick={() => setPages(pages.filter((x) => x.id !== p.id))}>
                      <Icon name="trash" size={16} /></button>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="row" style={{ margin: '16px 0' }}>
            <button className="btn" disabled={busy} onClick={() => generate(false)}>
              <Icon name="file" size={18} /> {busy ? 'جارٍ الإنشاء…' : 'تحويل إلى PDF وتحميله'}
            </button>
            <button className="btn secondary" disabled={busy} onClick={() => generate(true)}>
              <Icon name="bookmark" size={18} /> تحويل وحفظ في مكتبتي
            </button>
            <button className="btn ghost" disabled={busy} onClick={() => setPages([])}>مسح الصفحات</button>
          </div>
        </>
      )}
      {!pages.length && (
        <div className="card empty-state">
          <IconTile name="scan" tone="sky" size={56} />
          <h3>لا صفحات بعد</h3>
          <p className="muted">صوّر أول صفحة من الدرس أو اختر صوراً من المعرض لبدء المسح.</p>
        </div>
      )}
      {!!records.length && (
        <>
          <h2>آخر الدروس الممسوحة</h2>
          <div className="grid">
            {records.slice(0, 6).map((r) => (
              <div className="card" key={r.id}>
                <span className="chip">PDF • {r.pages} صفحة</span>
                <h3>{r.title}</h3>
                <p className="muted">{new Date(r.createdAt).toLocaleDateString('ar-DZ')}</p>
              </div>
            ))}
          </div>
          <p><button className="btn small" onClick={() => go('myLibrary')}>فتح مكتبتي</button></p>
        </>
      )}
    </>
  );
}
