import React, { useMemo, useState } from 'react';
import { WILAYAS, UNIVERSITIES_DZ, UFC_CENTERS, FACULTY_LABEL, MESRS_SOURCE } from './universities.js';
import { Icon, IconTile } from './icons.jsx';
import { supabase, supabaseMode } from './store.js';
import { DEPARTMENTS, LEVELS } from './catalog.js';

const enc = (s) => encodeURIComponent(s);
const google = (q) => `https://www.google.com/search?q=${enc(q)}`;
const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || id;

// دروس جامعة واحدة: مقاييس SEGC مرتبطة بها + روابط مطبوعات/محاضرات/امتحانات
// باسم هذه الجامعة + موقعها الرسمي. الملفات ملك للجامعات، نربط ولا نعيد النشر.
function UniversityLessons({ u, modules, openModule, onBack, student, choose }) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState(student?.level || '');
  const [dept, setDept] = useState('');
  const list = useMemo(() => (modules || []).filter((m) =>
    (!level || m.level === level) && (!dept || m.deptId === dept)
    && (!q.trim() || `${m.name} ${m.specialty}`.includes(q.trim()))), [modules, q, level, dept]);
  const domain = (() => { try { return new URL(u.url).hostname; } catch { return ''; } })();
  const links = [
    ['الموقع الرسمي للجامعة', u.url],
    [`محاضرات ومطبوعات ${u.name} PDF`, google(`filetype:pdf محاضرات مطبوعة "${u.wilaya}" علوم اقتصادية site:dz`)],
    [`دروس ${u.name} في موقعها الرسمي`, google(`دروس محاضرات site:${domain}`)],
    [`امتحانات ${u.name} مع الحل PDF`, google(`filetype:pdf امتحان "${u.wilaya}" علوم اقتصادية تسيير تجارية الحل`)],
    [`سلاسل TD وحلولها — ${u.wilaya}`, google(`filetype:pdf سلسلة تمارين حلول "${u.wilaya}" جامعة`)],
    ...(u.ufc ? [
      ['منصة جامعة التكوين المتواصل الرسمية UFC', 'https://www.ufc.dz'],
      ['قائمة مراكز التكوين المتواصل الرسمية', u.url],
      [`دروس التكوين المتواصل ${u.wilaya} علوم اقتصادية`, google(`جامعة التكوين المتواصل مركز ${u.wilaya} دروس علوم اقتصادية`)],
    ] : []),
  ];
  return (
    <>
      <button type="button" className="btn secondary small" onClick={onBack}>
        <Icon name="chevron-right" size={15} /> رجوع للجامعات
      </button>
      <h1 className="icon-title" style={{ marginTop: 10 }}>
        <IconTile name="landmark" tone="blue" size={44} /> دروس {u.name}
      </h1>
      <p className="muted">
        <span className="chip">{u.wilayaCode} — ولاية {u.wilaya}</span>{' '}
        <span className="chip">{u.type}</span>{' '}
        <span className="chip">{u.ufc ? u.ufcStatus : FACULTY_LABEL[u.faculty]}</span>
      </p>
      <p className="muted">
        كل جامعة بدروسها: مقاييس SEGC في العلوم الاقتصادية والتسيير والعلوم التجارية
        والمحاسبة والمالية (محاضرات ومطبوعات خارجية، سلاسل وحلول، امتحانات، قوانين ورموز،
        مراجع وكتب) مع روابط موجهة باسم {u.name}. برامج الجامعات تختلف قليلًا،
        تحقق دائمًا من أستاذك وبرنامج جامعتك.
      </p>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>روابط دروس هذه الجامعة</h3>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {links.map(([label, url]) => (
            <a key={label} className="btn secondary small" href={url} target="_blank" rel="noreferrer">
              <Icon name="send" size={15} /> {label}
            </a>
          ))}
          {student?.university === u.name
            ? <span className="chip"><Icon name="check" size={14} /> جامعتك</span>
            : <button type="button" className="btn small" onClick={() => choose(u)}>اخترها جامعتي</button>}
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10 }}>
          <div><label>ابحث في دروس {u.wilaya}</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثال: اقتصاد جزئي، محاسبة…" /></div>
          <div><label>المستوى</label>
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">كل المستويات</option>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select></div>
          <div><label>القسم</label>
            <select value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">كل الأقسام</option>
              {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>{list.length} مقياس/درس مطابق في {u.name}.</p>
      </div>
      <div className="grid" style={{ marginTop: 14 }}>
        {list.slice(0, 60).map((m) => (
          <div className="card" key={m.id}>
            <h3 style={{ marginTop: 0 }}>{m.name}</h3>
            <p className="muted" style={{ margin: '4px 0' }}>
              <span className="chip">{m.level} • {m.semester}</span>{' '}
              <span className="chip">{deptName(m.deptId)}</span>{' '}
              <span className="chip">{m.specialty}</span>{' '}
              <span className="chip">50 سؤالاً</span>
            </p>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn small" onClick={() => openModule && openModule(m)}>
                فتح الدرس والمقياس
              </button>
              <a className="btn secondary small" target="_blank" rel="noreferrer"
                href={google(`filetype:pdf مطبوعة "${m.name}" "${u.wilaya}" جامعة`)}>
                <Icon name="send" size={15} /> مطبوعة {m.name} — {u.wilaya}
              </a>
            </div>
          </div>
        ))}
        {!list.length && <div className="card"><p className="muted">لا درس مطابق — جرّب مستوى أو بحثًا آخر.</p></div>}
      </div>
      {list.length > 60 && <p className="muted">يظهر أول 60 درسًا — ضيّق بالبحث أو المستوى أو القسم لباقي الدروس.</p>}
    </>
  );
}

// جميع جامعات الجزائر + جامعة التكوين المتواصل في كل الولايات، وكل جامعة
// تفتح بدروسها.
export function UniversitiesPage({ student, update, setNotice, modules, openModule }) {
  const [tab, setTab] = useState('universities');
  const [selected, setSelected] = useState(null);
  const [q, setQ] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [faculty, setFaculty] = useState('');
  const source = tab === 'ufc' ? UFC_CENTERS : UNIVERSITIES_DZ;
  const list = useMemo(() => source.filter((u) =>
    (!wilaya || u.wilayaCode === Number(wilaya))
    && (tab === 'ufc' || !faculty || (faculty === 'yes' ? ['verified', 'present'].includes(u.faculty) : u.faculty === faculty))
    && (!q.trim() || `${u.name} ${u.wilaya}`.includes(q.trim()))), [source, tab, q, wilaya, faculty]);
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
  if (selected) {
    return <UniversityLessons u={selected} modules={modules} openModule={openModule}
      onBack={() => setSelected(null)} student={student} choose={choose} />;
  }
  return (
    <>
      <h1 className="icon-title"><IconTile name="landmark" tone="blue" size={44} /> جامعات الجزائر — كل الولايات</h1>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', margin: '10px 0' }} role="tablist" aria-label="نوع الجامعات">
        <button type="button" role="tab" aria-selected={tab === 'universities'}
          className={`btn small ${tab === 'universities' ? '' : 'secondary'}`}
          onClick={() => setTab('universities')}>الجامعات والمراكز الجامعية ({UNIVERSITIES_DZ.length})</button>
        <button type="button" role="tab" aria-selected={tab === 'ufc'}
          className={`btn small ${tab === 'ufc' ? '' : 'secondary'}`}
          onClick={() => setTab('ufc')}>جامعة التكوين المتواصل — كل الولايات ({UFC_CENTERS.length})</button>
      </div>
      {tab === 'universities' ? (
        <p className="muted">
          قائمة وزارة التعليم العالي والبحث العلمي الرسمية: <b>{UNIVERSITIES_DZ.length} مؤسسة</b>
          {' '}({UNIVERSITIES_DZ.filter((u) => u.type === 'جامعة').length} جامعة و
          {UNIVERSITIES_DZ.filter((u) => u.type === 'مركز جامعي').length} مراكز جامعية)
          في {new Set(UNIVERSITIES_DZ.map((u) => u.wilayaCode)).size} ولاية من أصل {WILAYAS.length} ولاية،
          و<b>{withFaculty}</b> منها فيها كلية/معهد العلوم الاقتصادية والتسيير والعلوم التجارية.
          اضغط «دروس الجامعة» في أي بطاقة لتدخل دروس تلك الجامعة.
          {' '}<a href={MESRS_SOURCE} target="_blank" rel="noreferrer">المصدر الرسمي: الشبكة الجامعية — MESRS</a>
        </p>
      ) : (
        <p className="muted">
          <b>جامعة التكوين المتواصل UFC</b> في الولايات الـ{WILAYAS.length} كلها: مركز لكل ولاية
          بدروسه (تعليم عن بعد وحضوري). الشبكة الرسمية المعلنة في موقع UFC هي 55 مركزًا
          و15 ملحقة عبر 49 ولاية، والولايات الجديدة موسومة بصدق «تحقق من أقرب مركز».
          اضغط «دروس المركز» لتدخل دروس مركز ولايتك.
          {' '}<a href="https://ufc.dz/fr/about/centers" target="_blank" rel="noreferrer">قائمة المراكز الرسمية — UFC</a>
        </p>
      )}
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
                const n = source.filter((u) => u.wilayaCode === w.code).length;
                return <option key={w.code} value={w.code}>{w.code} — {w.name}{n ? ` (${n})` : ' (بلا مقر جامعي)'}</option>;
              })}
            </select>
          </div>
          {tab === 'universities' && (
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
          )}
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
                <Icon name={u.faculty === 'none' ? 'info' : 'graduation-cap'} size={14} /> {u.ufc ? u.ufcStatus : FACULTY_LABEL[u.faculty]}
              </span>
            </p>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn small" onClick={() => { setSelected(u); window.scrollTo(0, 0); }}>
                <Icon name="books" size={15} /> {u.ufc ? 'دروس المركز' : 'دروس الجامعة'}
              </button>
              <a className="btn secondary small" href={u.url} target="_blank" rel="noreferrer">
                <Icon name="send" size={15} /> الموقع الرسمي
              </a>
              {student?.university === u.name
                ? <span className="chip"><Icon name="check" size={14} /> جامعتك</span>
                : <button type="button" className="btn secondary small" onClick={() => choose(u)}>اخترها جامعتي</button>}
            </div>
          </div>
        ))}
        {!list.length && <div className="card"><p className="muted">لا مؤسسة مطابقة — جرّب ولاية أو بحثًا آخر.</p></div>}
      </div>
    </>
  );
}
