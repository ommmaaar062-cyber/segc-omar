import React, { useMemo, useState } from 'react';
import { WILAYAS, UNIVERSITIES_DZ, FACULTY_LABEL, MESRS_SOURCE } from './universities.js';
import { Icon, IconTile } from './icons.jsx';
import { supabase, supabaseMode } from './store.js';

// جميع جامعات الجزائر (قائمة وزارة التعليم العالي MESRS): بحث وتصفية بالولاية
// وبوجود كلية العلوم الاقتصادية والتسيير والعلوم التجارية، واختيار جامعة الطالب.
export function UniversitiesPage({ student, update, setNotice }) {
  const [q, setQ] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [faculty, setFaculty] = useState('');
  const list = useMemo(() => UNIVERSITIES_DZ.filter((u) =>
    (!wilaya || u.wilayaCode === Number(wilaya))
    && (!faculty || (faculty === 'yes' ? ['verified', 'present'].includes(u.faculty) : u.faculty === faculty))
    && (!q.trim() || `${u.name} ${u.wilaya}`.includes(q.trim()))), [q, wilaya, faculty]);
  const withFaculty = UNIVERSITIES_DZ.filter((u) => ['verified', 'present'].includes(u.faculty)).length;
  const choose = async (u) => {
    update((d) => {
      const x = d.students.find((y) => y.id === student.id);
      if (x) x.university = u.name;
    });
    if (supabaseMode) {
      try { await supabase.from('profiles').update({ university: u.name }).eq('id', student.id); } catch { /* local saved */ }
    }
    setNotice(`حُفظت جامعتك: ${u.name}`);
  };
  return (
    <>
      <h1 className="icon-title"><IconTile name="landmark" tone="blue" size={44} /> جامعات الجزائر — كل الولايات</h1>
      <p className="muted">
        قائمة وزارة التعليم العالي والبحث العلمي الرسمية: <b>{UNIVERSITIES_DZ.length} مؤسسة</b>
        {' '}({UNIVERSITIES_DZ.filter((u) => u.type === 'جامعة').length} جامعة و
        {UNIVERSITIES_DZ.filter((u) => u.type === 'مركز جامعي').length} مراكز جامعية)
        في {new Set(UNIVERSITIES_DZ.map((u) => u.wilayaCode)).size} ولاية من أصل {WILAYAS.length} ولاية،
        و<b>{withFaculty}</b> منها فيها كلية/معهد العلوم الاقتصادية والتسيير والعلوم التجارية.
        الولايات الجديدة العشر (تيميمون، برج باجي مختار، أولاد جلال، بني عباس، إن صالح، إن قزام،
        تقرت، جانت، المغير، المنيعة) بلا مقر جامعي في القائمة الرسمية حاليًا.
        {' '}<a href={MESRS_SOURCE} target="_blank" rel="noreferrer">المصدر الرسمي: الشبكة الجامعية — MESRS</a>
      </p>
      <div className="card">
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
          <div>
            <label>ابحث عن جامعة أو ولاية</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثال: وهران، البويرة…" />
          </div>
          <div>
            <label>الولاية</label>
            <select value={wilaya} onChange={(e) => setWilaya(e.target.value)}>
              <option value="">كل الولايات ({WILAYAS.length})</option>
              {WILAYAS.map((w) => {
                const n = UNIVERSITIES_DZ.filter((u) => u.wilayaCode === w.code).length;
                return <option key={w.code} value={w.code}>{w.code} — {w.name}{n ? ` (${n})` : ' (بلا مقر جامعي)'}</option>;
              })}
            </select>
          </div>
          <div>
            <label>كلية العلوم الاقتصادية والتسيير والعلوم التجارية</label>
            <select value={faculty} onChange={(e) => setFaculty(e.target.value)}>
              <option value="">الكل</option>
              <option value="yes">فيها الكلية/المعهد</option>
              <option value="verified">متحقق من الموقع الرسمي</option>
              <option value="related">تخصص قريب</option>
              <option value="none">بلا كلية SEGC (متخصصة)</option>
            </select>
          </div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>{list.length} مؤسسة مطابقة. جامعتك الحالية: <b>{student?.university || '—'}</b></p>
      </div>
      <div className="grid" style={{ marginTop: 14 }}>
        {list.map((u) => (
          <div className="card" key={u.name}>
            <h3 style={{ marginTop: 0 }}>{u.name}</h3>
            <p className="muted" style={{ margin: '4px 0' }}>
              <span className="chip">{u.wilayaCode} — ولاية {u.wilaya}</span>{' '}
              <span className="chip">{u.type}</span>
            </p>
            <p style={{ margin: '6px 0' }}>
              <span className={`chip ${u.faculty === 'none' ? 'amber' : ''}`}>
                <Icon name={u.faculty === 'none' ? 'info' : 'graduation-cap'} size={14} /> {FACULTY_LABEL[u.faculty]}
              </span>
            </p>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <a className="btn secondary small" href={u.url} target="_blank" rel="noreferrer">
                <Icon name="send" size={15} /> الموقع الرسمي
              </a>
              {student?.university === u.name
                ? <span className="chip"><Icon name="check" size={14} /> جامعتك</span>
                : <button type="button" className="btn small" onClick={() => choose(u)}>اخترها جامعتي</button>}
            </div>
          </div>
        ))}
        {!list.length && <div className="card"><p className="muted">لا مؤسسة مطابقة — جرّب ولاية أو بحثًا آخر.</p></div>}
      </div>
    </>
  );
}
