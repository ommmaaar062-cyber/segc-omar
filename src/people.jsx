import React, { useEffect, useMemo, useState } from 'react';
import {
  supabaseMode, supabaseSearchStudents, supabaseStudentProfile,
} from './store.js';
import { publicStudent, rankStudents, stripAt, activityPoints } from './people-core.js';
import { Icon, IconTile } from './icons.jsx';
import { StudentCard, studentStudyLine } from './author-link.jsx';
import { EquippedBadge } from './badge-chip.jsx';

const when = (iso) => { try { return new Date(iso).toLocaleDateString('ar-DZ'); } catch { return ''; } };

// Debounced live student search: by @username (exact/prefix/contains,
// case-insensitive, @ optional) or display name (Arabic-normalized).
export function useStudentSearch(db, query) {
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    const q = stripAt(query);
    if (q.length < 2) { setResults([]); setBusy(false); setErr(''); return undefined; }
    let alive = true;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const found = supabaseMode
          ? await supabaseSearchStudents(q)
          : rankStudents((db.students || []).map(publicStudent), q);
        if (alive) { setResults(found); setErr(''); }
      } catch {
        if (alive) { setResults([]); setErr('تعذر البحث الآن. تحقق من الاتصال وحاول مجدداً.'); }
      } finally { if (alive) setBusy(false); }
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [db, query]);
  return { results, busy, err };
}

export function StudentsPage({ db, student, openStudent, initialQuery = '' }) {
  const [q, setQ] = useState(initialQuery);
  const { results, busy, err } = useStudentSearch(db, q);
  const query = stripAt(q);
  return (
    <>
      <div className="feature-head">
        <IconTile name="user-search" tone="sky" size={56} />
        <div>
          <h1>بحث عن طالب</h1>
          <p className="muted">
            ابحث باسم الحساب مثل <span dir="ltr">@username</span> أو باسم الطالب،
            واضغط على النتيجة لعرض بروفايله ومنشوراته وملفاته.
          </p>
        </div>
      </div>
      <div className="search-box">
        <Icon name="search" size={20} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="مثال: @segc_test_2026 أو اسم الطالب…" aria-label="بحث عن طالب" />
        {q && (
          <button className="btn ghost small" aria-label="مسح البحث" onClick={() => setQ('')}>
            <Icon name="x" size={16} />
          </button>
        )}
      </div>
      {query.length < 2 && (
        <div className="notice">
          اكتب حرفين على الأقل من اسم الحساب أو اسم الطالب. البحث يظهر النتائج أثناء الكتابة،
          ويتجاهل الهمزات والتشكيل في الأسماء العربية.
          {!supabaseMode && ' أنت في الوضع المحلي: البحث يشمل حسابات هذا الجهاز فقط.'}
        </div>
      )}
      {busy && <p className="muted">جارٍ البحث…</p>}
      {err && <div className="notice">{err}</div>}
      {query.length >= 2 && !busy && !err && !results.length && (
        <div className="card empty-state">
          <IconTile name="user-search" tone="sky" size={56} />
          <h3>لا طالب مطابق لـ «{q.trim()}»</h3>
          <p className="muted">تأكد من اسم الحساب، أو جرّب جزءاً أقصر منه أو من اسم الطالب.</p>
        </div>
      )}
      {!!results.length && (
        <>
          <h2 className="icon-title">
            <IconTile name="users" tone="teal" size={38} /> الطلبة ({results.length})
          </h2>
          <div className="grid">
            {results.map((p) => (
              <StudentCard key={p.id || p.username} person={p} openStudent={openStudent}
                isMe={p.id === student?.id} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function localProfile(db, target) {
  const row = (db.students || []).find((s) =>
    (target.id && s.id === target.id)
    || (target.username && String(s.username).toLowerCase() === String(target.username).toLowerCase()));
  if (!row) return null;
  const person = publicStudent(row);
  const posts = (db.posts || []).filter((p) => p.authorId === person.id);
  const shared = (db.sharedItems || []).filter((i) => i.publisherId === person.id);
  const postIds = new Set(posts.map((p) => p.id));
  const itemIds = new Set(shared.map((i) => i.id));
  return {
    person, posts, shared,
    commentsMade: (db.comments || []).filter((c) => c.authorId === person.id).length
      + (db.sharedComments || []).filter((c) => c.authorId === person.id).length,
    likesReceived: (db.likes || []).filter((l) => postIds.has(l.postId)).length
      + (db.sharedLikes || []).filter((l) => itemIds.has(l.itemId)).length,
  };
}

export function StudentProfilePage({ db, student, target, go, setNotice, openPost, openShared, mentionStudent }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading');
  const [tab, setTab] = useState('posts');

  useEffect(() => {
    let alive = true;
    setState('loading'); setData(null); setTab('posts');
    (async () => {
      try {
        const found = supabaseMode
          ? await supabaseStudentProfile(target || {})
          : localProfile(db, target || {});
        if (!alive) return;
        setData(found);
        setState(found ? 'ready' : 'missing');
      } catch {
        if (alive) setState('error');
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id, target?.username]);

  const stats = useMemo(() => {
    if (!data) return null;
    const commentsReceived = 0; // not counted separately; points stay an estimate
    return {
      posts: data.posts.length,
      shares: data.shared.length,
      comments: data.commentsMade,
      points: activityPoints({
        posts: data.posts.length, shares: data.shared.length,
        commentsMade: data.commentsMade, likesReceived: data.likesReceived, commentsReceived,
      }),
    };
  }, [data]);

  if (state === 'loading') return <div className="card"><p className="muted">جارٍ تحميل بروفايل الطالب…</p></div>;
  if (state !== 'ready' || !data) {
    return (
      <div className="card empty-state">
        <IconTile name="user-search" tone="sky" size={56} />
        <h3>{state === 'error' ? 'تعذر تحميل البروفايل' : 'لم نجد هذا الطالب'}</h3>
        <p className="muted">
          {state === 'error'
            ? 'تحقق من الاتصال وحاول مجدداً.'
            : 'ربما تغيّر اسم الحساب أو حُذف. جرّب البحث من جديد.'}
        </p>
        <button className="btn" onClick={() => go('students')}>بحث عن طالب</button>
      </div>
    );
  }

  const { person } = data;
  const isMe = person.id === student?.id;
  const copyUsername = async () => {
    try {
      await navigator.clipboard.writeText(`@${person.username}`);
      setNotice(`نُسخ اسم الحساب @${person.username}`);
    } catch {
      setNotice(`اسم الحساب هو @${person.username}`);
    }
  };

  return (
    <>
      <button className="btn ghost small" onClick={() => go('students')}>
        <Icon name="chevron-right" size={16} /> بحث عن طالب
      </button>
      <section className="card profile-head" style={{ marginTop: 12 }}>
        <span className="avatar large">{(person.name || '؟').slice(0, 1)}</span>
        <div className="profile-head-text">
          <h1>
            {person.name}{isMe ? ' (أنت)' : ''} <EquippedBadge username={person.username} />
            {person.role === 'admin' && <span className="chip amber">إدارة</span>}
          </h1>
          <p className="muted" dir="ltr">@{person.username}</p>
          <p className="muted">{studentStudyLine(person)}</p>
          {person.createdAt && <p className="muted">عضو منذ {when(person.createdAt)}</p>}
        </div>
        <div className="row wrap">
          <button className="btn secondary small" onClick={copyUsername}>
            <Icon name="copy" size={16} /> نسخ اسم المستخدم
          </button>
          {!isMe && (
            <button className="btn small" onClick={() => mentionStudent(person.username)}>
              <Icon name="message-circle" size={16} /> ذكر في منشور
            </button>
          )}
        </div>
      </section>

      <div className="grid" style={{ margin: '14px 0' }}>
        <div className="card stat"><IconTile name="users" tone="teal" size={44} /><b>{stats.posts}</b>منشور</div>
        <div className="card stat"><IconTile name="share" tone="sky" size={44} /><b>{stats.shares}</b>ملف ودرس</div>
        <div className="card stat"><IconTile name="message-circle" tone="violet" size={44} /><b>{stats.comments}</b>تعليق</div>
        <div className="card stat"><IconTile name="star" tone="gold" size={44} /><b>{stats.points}</b>نقطة نشاط تقديرية</div>
      </div>
      <p className="muted">النقاط تقديرية من النشاط الظاهر (منشورات وملفات وتعليقات وإعجابات)، دون نقاط الاختبارات الشخصية.</p>

      <div className="row wrap" role="tablist" aria-label="نشاط الطالب">
        <button type="button" role="tab" aria-selected={tab === 'posts'}
          className={`chip-btn ${tab === 'posts' ? 'active' : ''}`} onClick={() => setTab('posts')}>
          منشوراته ({data.posts.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'shared'}
          className={`chip-btn ${tab === 'shared' ? 'active' : ''}`} onClick={() => setTab('shared')}>
          ملفاته ودروسه ({data.shared.length})
        </button>
      </div>

      <div style={{ marginTop: 14 }}>
        {tab === 'posts' && data.posts.map((p) => (
          <article className="card" key={p.id} style={{ marginBottom: 12 }}>
            <span className="chip">{p.kind}</span>
            {p.moduleName && <span className="chip amber">{p.moduleName}</span>}
            <span className="muted"> {when(p.createdAt)}</span>
            <h3>{p.title}</h3>
            <p className="post-body">{String(p.body || '').slice(0, 220)}</p>
            <button className="btn small" onClick={() => openPost(p)}>فتح في منشورات الطلبة</button>
          </article>
        ))}
        {tab === 'posts' && !data.posts.length && (
          <div className="notice">لا منشورات لهذا الطالب بعد.</div>
        )}
        {tab === 'shared' && data.shared.map((i) => (
          <article className="card" key={i.id} style={{ marginBottom: 12 }}>
            <span className="chip">{i.kind}</span>
            {i.moduleName && <span className="chip amber">{i.moduleName}</span>}
            <span className="muted"> {when(i.createdAt)}</span>
            <h3>{i.title}</h3>
            {!!i.desc && <p className="muted">{String(i.desc).slice(0, 180)}</p>}
            <button className="btn small" onClick={() => openShared(i)}>فتح في ملفات ودروس الطلبة</button>
          </article>
        ))}
        {tab === 'shared' && !data.shared.length && (
          <div className="notice">لا ملفات أو دروس منشورة لهذا الطالب بعد.</div>
        )}
      </div>
    </>
  );
}
