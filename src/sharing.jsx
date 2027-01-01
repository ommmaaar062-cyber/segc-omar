import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEPARTMENTS, LEVELS } from './catalog.js';
import { findUniversity } from './universities.js';
import {
  uid, supabaseMode, localEnter, localUsernameExists, supabaseEnter,
  supabaseUsernameExists, migrateLocalIdentity, refreshSupabaseSession, friendlyAuthError, storeFileBlob, getFileBlob,
  supabaseUploadFile, supabaseRemoveFile, supabaseFetchShared, supabaseInsertShared, saveDb,
} from './store.js';
import { Icon, IconTile } from './icons.jsx';
import { isFavorite, toggleFavorite } from './elegance-core.js';
import { awardPostCoins, awardCommentCoins, awardLikeCoins } from './coins-core.js';
import { EquippedBadge } from './badge-chip.jsx';
import { MAX_IMAGES, MAX_FILE_BYTES, validateImages, compressImage } from './gallery-core.js';

const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || id || '';
export const SHARED_KINDS = ['محاضرة', 'ملخص', 'تمرين', 'موضوع امتحان', 'حل', 'كتاب', 'أخرى'];

// ---------------- Entry gate: username only (no password) ----------------
export function AuthGate({ db, update, universities, specialtiesOf, theme, setTheme, onAuthed }) {
  const [step, setStep] = useState('username'); // username -> register (new name)
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    username: '', name: '', university: universities[0] || '',
    level: '1L', deptId: 'econ', specialty: 'جذع مشترك',
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  // Proactively renew/replace an expired anonymous session at the gate
  // so submitting a username never sends a dead JWT (v3.0.3).
  useEffect(() => { if (supabaseMode) refreshSupabaseSession(); }, []);

  const enter = async () => {
    if (supabaseMode) {
      const { student } = await supabaseEnter(form);
      if (!student.active) throw new Error('هذا الحساب موقوف. اتصل بالإدارة.');
      update((d) => {
        migrateLocalIdentity(d, student);
        d.students = [...d.students.filter((x) => x.id !== student.id), student];
        d.session = { studentId: student.id };
      });
    } else {
      const next = JSON.parse(JSON.stringify(db));
      const { student } = localEnter(next, form);
      saveDb(next);
      update((d) => { Object.assign(d, next); });
    }
    onAuthed?.();
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      if (step === 'username') {
        const exists = supabaseMode
          ? await supabaseUsernameExists(form.username)
          : localUsernameExists(db, form.username);
        if (!exists) { setStep('register'); return; }
      }
      await enter();
    } catch (ex) {
      setErr(friendlyAuthError(ex)?.message || 'حدث خطأ. حاول مجدداً.');
    } finally { setBusy(false); }
  };

  return (
    <div className="auth-gate">
      <div className="auth-card">
        <div className="auth-brand">
          <img src={`${import.meta.env.BASE_URL}icons/icon-512.png?v=321`} alt="SEGC — معًا نحو النجاح" />
          <h1>SEGC</h1>
          <p>المنصة الجامعية الرقمية — معًا نحو النجاح</p>
        </div>
        <div className="auth-points">
          <span><Icon name="share" size={16} /> ملفات ودروس يشاركها الطلبة</span>
          <span><Icon name="clipboard-check" size={16} /> بنك أسئلة واختبارات</span>
          <span><Icon name="book-open" size={16} /> محاضرات وملخصات ومكتبة</span>
        </div>
        <p className="auth-note">
          الدخول <b>بالاسم فقط — دون كلمة سر ودون بريد إلكتروني</b>. اختر اسمًا خاصًا بك واحفظه:
          به تدخل من أي جهاز وتظهر منشوراتك ومشاركاتك باسمه.
          {supabaseMode
            ? ' مشاركاتك محفوظة سحابياً وتظهر لبقية الطلبة.'
            : ' الوضع الحالي محلي على هذا الجهاز؛ المشاركة بين الأجهزة تتفعّل بعد ربط Supabase.'}
        </p>
        <form onSubmit={submit}>
          {err && <div className="error" role="alert">{err}</div>}
          <label htmlFor="auth-username">اسم المستخدم</label>
          <input id="auth-username" dir="ltr" autoComplete="username" value={form.username}
            onChange={(e) => { set('username', e.target.value); setStep('username'); }}
            placeholder="مثال: omar_2026" required autoFocus />
          {step === 'register' && (
            <>
              <p className="auth-note">هذا الاسم جديد. أكمل معلوماتك مرة واحدة ثم ادخل:</p>
              <label htmlFor="auth-name">الاسم الكامل (اختياري)</label>
              <input id="auth-name" autoComplete="name" value={form.name}
                onChange={(e) => set('name', e.target.value)} placeholder="يظهر بجانب منشوراتك" />
              <label>الجامعة</label>
              <select value={form.university} onChange={(e) => set('university', e.target.value)}>
                {universities.map((u) => { const f = findUniversity(u); return <option key={u} value={u}>{f ? `${f.wilayaCode} ${f.wilaya} — ${u}` : u}</option>; })}
              </select>
              <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label>المستوى</label>
                  <select value={form.level} onChange={(e) => set('level', e.target.value)}>
                    {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.name}</option>)}
                  </select>
                </div>
                <div>
                  <label>القسم</label>
                  <select value={form.deptId}
                    onChange={(e) => setForm((f) => ({ ...f, deptId: e.target.value, specialty: 'جذع مشترك' }))}>
                    {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>
              <label>التخصص</label>
              <select value={form.specialty} onChange={(e) => set('specialty', e.target.value)}>
                {specialtiesOf(form.deptId).map((x) => <option key={x}>{x}</option>)}
              </select>
            </>
          )}
          <button className="btn auth-submit" type="submit" disabled={busy}>
            <Icon name="user" size={18} />
            {busy ? 'جارٍ الدخول…' : step === 'register' ? 'إنشاء والدخول' : 'دخول'}
          </button>
        </form>
        <button type="button" className="btn ghost small auth-theme"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />
          {theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'}
        </button>
      </div>
    </div>
  );
}

// ---------------- Shared files & lessons ----------------
const legacyItems = (db) => [
  ...(db.files || []).map((f) => ({
    id: `legacy-file-${f.id}`, legacyId: f.id, legacyType: 'file', title: f.title,
    kind: SHARED_KINDS.includes(f.kind) ? f.kind : 'أخرى', desc: f.desc || '', body: '',
    fileName: f.fileName || '', mime: f.mime || '', size: f.size || 0, url: f.url || '',
    moduleId: f.moduleId || '', moduleName: f.moduleName || '', university: f.university || '',
    deptId: f.deptId || '', specialty: f.specialty || '', level: f.level || '', semester: f.semester || '',
    publisher: f.publisher || '', publisherUsername: f.publisherUsername || '',
    publisherId: f.publisherId || '', createdAt: f.createdAt, legacy: true,
  })),
  ...(db.posts || []).map((p) => ({
    id: `legacy-post-${p.id}`, legacyId: p.id, legacyType: 'post', title: p.title,
    kind: SHARED_KINDS.includes(p.kind) ? p.kind : 'أخرى', desc: '', body: p.body || '',
    fileName: '', mime: '', size: 0, url: '', moduleId: p.moduleId || '', moduleName: p.moduleName || '',
    university: p.university || '', deptId: p.deptId || '', specialty: p.specialty || '',
    level: p.level || '', semester: p.semester || '', publisher: p.author || '',
    publisherUsername: p.authorUsername || '', publisherId: p.authorId || '',
    createdAt: p.createdAt, legacy: true,
  })),
];

export function SharedPage({ db, update, student, modules, specialtiesOf, setNotice, go }) {
  const [cloud, setCloud] = useState(null); // {items, likes, comments}
  const [cloudErr, setCloudErr] = useState('');
  const [q, setQ] = useState('');
  const [deptId, setDeptId] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [kind, setKind] = useState('');
  const [sort, setSort] = useState('recent');
  const [view, setView] = useState(null); // {item, url}
  const [openBody, setOpenBody] = useState('');
  const [commentText, setCommentText] = useState({});
  const [busy, setBusy] = useState(false);
  const [, setFavTick] = useState(0);
  const [images, setImages] = useState([]); // [{file, preview}]
  const [gallery, setGallery] = useState(null); // {item, urls:[], index}
  const fileRef = useRef(null);
  const imgRef = useRef(null);

  const addImages = (fileList) => {
    const err = validateImages(fileList, images.length);
    if (err) { setNotice(err); return; }
    const added = [...fileList].map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setImages((prev) => [...prev, ...added].slice(0, MAX_IMAGES));
    if (imgRef.current) imgRef.current.value = '';
  };
  const removeImage = (i) => setImages((prev) => {
    URL.revokeObjectURL(prev[i]?.preview);
    return prev.filter((_, x) => x !== i);
  });
  const moveImage = (i, dir) => setImages((prev) => {
    const next = [...prev]; const j = i + dir;
    if (j < 0 || j >= next.length) return prev;
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  const [form, setForm] = useState({
    title: '', kind: 'محاضرة', desc: '', body: '', deptId: student.deptId || 'econ',
    specialty: student.specialty || 'جذع مشترك', level: student.level || '1L',
    semester: '', moduleId: '',
  });
  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const refreshCloud = useCallback(async () => {
    if (!supabaseMode) return;
    try {
      setCloud(await supabaseFetchShared());
      setCloudErr('');
    } catch (e) {
      setCloudErr('تعذر تحميل المشاركات السحابية. تأكد من تنفيذ supabase/schema.sql وإنشاء جدول shared_items.');
    }
  }, []);

  useEffect(() => {
    refreshCloud();
    const onFocus = () => refreshCloud();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    let channel = null;
    if (supabaseMode) {
      channel = supabase.channel('segc-shared')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_items' }, refreshCloud)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_likes' }, refreshCloud)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_comments' }, refreshCloud)
        .subscribe();
    }
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      if (channel) supabase.removeChannel(channel);
    };
  }, [refreshCloud]);

  const items = useMemo(() => {
    const base = supabaseMode && cloud ? cloud.items : (db.sharedItems || []);
    const seen = new Set(base.map((i) => i.id));
    return [...base, ...legacyItems(db).filter((i) => !seen.has(i.id))];
  }, [cloud, db]);
  const likes = supabaseMode && cloud ? cloud.likes : (db.sharedLikes || []);
  const comments = supabaseMode && cloud ? cloud.comments : (db.sharedComments || []);
  const likeCount = (id) => likes.filter((l) => l.itemId === id).length
    + (db.likes || []).filter((l) => `legacy-post-${l.postId}` === id).length;

  const filtered = items
    .filter((i) => (!deptId || i.deptId === deptId)
      && (!specialty || i.specialty === specialty)
      && (!moduleId || i.moduleId === moduleId)
      && (!kind || i.kind === kind)
      && (!q || `${i.title} ${i.desc} ${i.body} ${i.moduleName} ${i.publisher} ${i.publisherUsername}`.includes(q)))
    .sort((a, b) => (sort === 'popular'
      ? likeCount(b.id) - likeCount(a.id) || new Date(b.createdAt) - new Date(a.createdAt)
      : new Date(b.createdAt) - new Date(a.createdAt)));

  const publish = async () => {
    const file = fileRef.current?.files?.[0];
    if (!form.title.trim()) { setNotice('أدخل عنوان الملف أو الدرس.'); return; }
    if (!file && !images.length && !form.body.trim()) {
      setNotice('ارفع ملف PDF أو صوراً (حتى 10) أو اكتب نص الدرس.'); return;
    }
    if (file && !/\.(pdf|docx|pptx|xlsx)$/i.test(file.name)) {
      setNotice('نوع الملف غير مدعوم. الملفات المقبولة: PDF, DOCX, PPTX, XLSX — والصور من زر الصور.'); return;
    }
    if (file && file.size > MAX_FILE_BYTES) { setNotice('الملف كبير جداً (الحد 25 MB).'); return; }
    const imgErr = validateImages(images.map((i) => i.file));
    if (imgErr) { setNotice(imgErr); return; }
    const mod = modules.find((m) => m.id === form.moduleId);
    const id = uid();
    const item = {
      id, title: form.title.trim(), kind: form.kind, desc: form.desc.trim(), body: form.body.trim(),
      fileName: file?.name || '', mime: file?.type || '', size: file?.size || 0, url: '', storagePath: '',
      images: [],
      moduleId: mod?.id || '', moduleName: mod?.name || '', university: student.university || '',
      deptId: mod?.deptId || form.deptId, specialty: mod?.specialty || form.specialty,
      level: mod?.level || form.level, semester: mod?.semester || form.semester,
      publisher: student.name || student.username, publisherUsername: student.username || '',
      publisherId: student.id, createdAt: new Date().toISOString(),
    };
    setBusy(true);
    try {
      const compressed = [];
      for (const im of images) compressed.push(await compressImage(im.file));
      if (supabaseMode) {
        if (file) {
          item.storagePath = `${student.id}/${id}-${file.name.replace(/[^\w.\-]+/g, '_')}`;
          item.url = await supabaseUploadFile(file, item.storagePath);
        }
        for (let i = 0; i < compressed.length; i += 1) {
          const f = compressed[i];
          const path = `${student.id}/${id}-img${i + 1}-${f.name.replace(/[^\w.\-]+/g, '_')}`;
          const url = await supabaseUploadFile(f, path);
          item.images.push({ url, path, name: f.name, size: f.size, mime: f.type });
        }
        if (!file && item.images.length) {
          item.url = item.images[0].url;
          item.storagePath = item.images[0].path;
          item.fileName = item.images[0].name;
          item.mime = item.images[0].mime;
          item.size = item.images.reduce((s, x) => s + x.size, 0);
        }
        const saved = await supabaseInsertShared(item);
        item.id = saved.id;
        setCloud((c) => (c ? { ...c, items: [saved, ...c.items] } : c));
        refreshCloud();
      } else {
        if (file) await storeFileBlob(id, file);
        for (let i = 0; i < compressed.length; i += 1) {
          const f = compressed[i];
          const localKey = `${id}-img${i + 1}`;
          await storeFileBlob(localKey, f);
          item.images.push({ localKey, name: f.name, size: f.size, mime: f.type });
        }
        if (!file && item.images.length) {
          item.fileName = item.images[0].name;
          item.mime = item.images[0].mime;
          item.size = item.images.reduce((s, x) => s + x.size, 0);
        }
        update((d) => { d.sharedItems = [item, ...(d.sharedItems || [])]; });
      }
      setForm((f) => ({ ...f, title: '', desc: '', body: '' }));
      images.forEach((im) => URL.revokeObjectURL(im.preview));
      setImages([]);
      if (fileRef.current) fileRef.current.value = '';
      const coins = awardPostCoins(student.username, 'shared', item.id, item.title);
      setNotice((supabaseMode
        ? 'نُشرت مشاركتك، وستظهر الآن لبقية الطلبة.'
        : 'نُشرت مشاركتك على هذا الجهاز.')
        + (coins.gained ? ` حصلت على +${coins.gained} عملات.` : ''));
    } catch (e) {
      setNotice(`تعذر النشر: ${e.message || e}`);
    } finally { setBusy(false); }
  };

  const openGallery = async (item, index = 0) => {
    const urls = [];
    for (const im of item.images || []) {
      if (im.url) urls.push(im.url);
      else {
        const blob = await getFileBlob(im.localKey);
        urls.push(blob ? URL.createObjectURL(blob) : '');
      }
    }
    if (urls.some(Boolean)) setGallery({ item, urls, index });
    else setNotice('الصور غير موجودة على هذا الجهاز (وضع محلي).');
  };

  const openItem = async (item) => {
    if (item.images?.length && !/\.(pdf|docx|pptx|xlsx)$/i.test(item.fileName || '')) {
      openGallery(item); return;
    }
    if (item.body && !item.fileName && !item.images?.length) {
      setOpenBody(openBody === item.id ? '' : item.id); return;
    }
    if (item.url) { setView({ item, url: item.url }); return; }
    const blob = await getFileBlob(item.legacyId || item.id);
    if (!blob) { setNotice('الملف غير موجود على هذا الجهاز (وضع محلي).'); return; }
    setView({ item, url: URL.createObjectURL(blob) });
  };

  const toggleLike = async (item) => {
    const mine = likes.some((l) => l.itemId === item.id && l.studentId === student.id);
    if (supabaseMode && item.cloud) {
      if (mine) await supabase.from('shared_likes').delete().eq('item_id', item.id).eq('student_id', student.id);
      else await supabase.from('shared_likes').insert({ item_id: item.id, student_id: student.id });
      refreshCloud();
    } else {
      update((d) => {
        d.sharedLikes = d.sharedLikes || [];
        const i = d.sharedLikes.findIndex((l) => l.itemId === item.id && l.studentId === student.id);
        if (i >= 0) d.sharedLikes.splice(i, 1);
        else d.sharedLikes.push({ id: uid(), itemId: item.id, studentId: student.id });
      });
    }
    if (!mine) {
      const c = awardLikeCoins(student.username, 'shared', item.id, { own: item.publisherId === student.id });
      if (c.gained) setNotice(`إعجابك وصل، وحصلت على +${c.gained} عملات.`);
    }
  };

  const addComment = async (item) => {
    const body = (commentText[item.id] || '').trim();
    if (!body) return;
    let commentId = uid();
    if (supabaseMode && item.cloud) {
      const { data } = await supabase.from('shared_comments').insert({
        item_id: item.id, author_id: student.id,
        author_username: student.username || '', author_name: student.name || student.username, body,
      }).select('id').single();
      if (data?.id) commentId = data.id;
      refreshCloud();
    } else {
      update((d) => {
        d.sharedComments = [...(d.sharedComments || []), {
          id: commentId, itemId: item.id, author: student.name || student.username,
          authorUsername: student.username || '', authorId: student.id, body,
          createdAt: new Date().toISOString(),
        }];
      });
    }
    const c = awardCommentCoins(student.username, 'shared', commentId);
    if (c.gained) setNotice(`نُشر تعليقك، وحصلت على +${c.gained} عملة.`);
    setCommentText({ ...commentText, [item.id]: '' });
  };

  const saveItem = (item) => {
    update((d) => {
      if (!d.saves.some((s) => s.studentId === student.id && s.itemId === item.id)) {
        d.saves.push({ id: uid(), studentId: student.id, itemType: 'shared', itemId: item.id, title: item.title });
      }
    });
    if (supabaseMode) {
      supabase.from('saved_items').upsert({
        student_id: student.id, item_type: 'shared', item_id: String(item.id), title: item.title,
      }).then(() => {});
    }
    setNotice('حُفظت المشاركة في مكتبتي.');
  };

  const reportItem = async (item) => {
    if (supabaseMode && item.cloud) {
      await supabase.from('shared_reports').insert({
        item_id: item.id, title: item.title, reported_by: student.id,
      });
    } else {
      update((d) => {
        d.sharedReports = [...(d.sharedReports || []), {
          id: uid(), itemId: item.id, title: item.title, by: student.username,
          createdAt: new Date().toISOString(), status: 'جديد',
        }];
        d.reports.push({ id: uid(), postId: item.id, title: item.title, by: student.username, createdAt: new Date().toISOString(), status: 'جديد' });
      });
    }
    setNotice('أُرسل البلاغ إلى الإدارة للمراجعة.');
  };

  const deleteItem = async (item) => {
    if (!window.confirm(`حذف «${item.title}» نهائياً؟`)) return;
    if (supabaseMode && item.cloud) {
      const { error } = await supabase.from('shared_items').delete().eq('id', item.id);
      if (error) { setNotice(`تعذر الحذف: ${error.message}`); return; }
      await supabaseRemoveFile(item.storagePath);
      for (const im of item.images || []) {
        if (im.path && im.path !== item.storagePath) await supabaseRemoveFile(im.path);
      }
      refreshCloud();
    } else {
      update((d) => {
        d.sharedItems = (d.sharedItems || []).filter((x) => x.id !== item.id);
        if (item.legacyType === 'file') d.files = d.files.filter((x) => x.id !== item.legacyId);
        if (item.legacyType === 'post') d.posts = d.posts.filter((x) => x.id !== item.legacyId);
      });
    }
    setNotice('حُذفت المشاركة.');
  };

  const formModules = modules.filter((m) => m.deptId === form.deptId).slice(0, 500);

  return (
    <>
      <h1 className="icon-title"><IconTile name="share" tone="teal" size={44} /> ملفات ودروس الطلبة</h1>
      <p className="muted">
        شارك محاضراتك وملخصاتك وتمارينك ومواضيع الامتحانات مع زملائك، وحمّل ما نشره بقية الطلبة.
        {supabaseMode
          ? ' المشاركات محفوظة سحابياً وتظهر لكل الطلبة المسجلين.'
          : ' الوضع الحالي محلي: المشاركات على هذا الجهاز فقط حتى يتم ربط Supabase، وعندها تظهر لكل الطلبة على كل الأجهزة.'}
      </p>
      {cloudErr && <div className="error">{cloudErr}</div>}

      <div className="card">
        <h3 className="icon-title"><IconTile name="upload" tone="blue" size={38} /> انشر ملفاً أو درساً</h3>
        <label>العنوان</label>
        <input value={form.title} onChange={(e) => setF('title', e.target.value)} placeholder="مثال: ملخص اقتصاد جزئي 01 — الفصل الأول" />
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
          <div><label>النوع</label>
            <select value={form.kind} onChange={(e) => setF('kind', e.target.value)}>
              {SHARED_KINDS.map((k) => <option key={k}>{k}</option>)}
            </select></div>
          <div><label>القسم</label>
            <select value={form.deptId} onChange={(e) => setForm((f) => ({ ...f, deptId: e.target.value, specialty: 'جذع مشترك', moduleId: '' }))}>
              {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
          <div><label>التخصص</label>
            <select value={form.specialty} onChange={(e) => setF('specialty', e.target.value)}>
              {specialtiesOf(form.deptId).map((s) => <option key={s}>{s}</option>)}
            </select></div>
          <div><label>المستوى</label>
            <select value={form.level} onChange={(e) => setF('level', e.target.value)}>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.name}</option>)}
            </select></div>
          <div><label>السداسي</label>
            <select value={form.semester} onChange={(e) => setF('semester', e.target.value)}>
              <option value="">دون تحديد</option>
              {(LEVELS.find((l) => l.id === form.level)?.semesters || []).map((s) => <option key={s}>{s}</option>)}
            </select></div>
          <div><label>المقياس (اختياري)</label>
            <select value={form.moduleId} onChange={(e) => setF('moduleId', e.target.value)}>
              <option value="">دون مقياس محدد</option>
              {formModules.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
            </select></div>
        </div>
        <label>وصف قصير</label>
        <input value={form.desc} onChange={(e) => setF('desc', e.target.value)} placeholder="ماذا يحتوي هذا الملف أو الدرس؟" />
        <label>ملف PDF أو مستند (PDF / DOCX / PPTX / XLSX)</label>
        <input type="file" ref={fileRef} accept=".pdf,.docx,.pptx,.xlsx" />
        <label>صور المحاضرة أو الدرس — حتى {MAX_IMAGES} صور ({images.length}/{MAX_IMAGES})</label>
        <input type="file" ref={imgRef} accept="image/png,image/jpeg,image/webp,image/gif" multiple
          onChange={(e) => addImages(e.target.files)} />
        <p className="muted">تقدر تنشر PDF وحدو، ولا حتى 10 صور، ولا PDF مع الصور في نفس المنشور. الصور تُضغط تلقائياً قبل الرفع.</p>
        {images.length > 0 && (
          <div className="gallery-pick">
            {images.map((im, i) => (
              <figure key={im.preview} className="gallery-pick-item">
                <img src={im.preview} alt={`صورة ${i + 1}`} />
                <figcaption>
                  <span>{i + 1}/{images.length}</span>
                  <button type="button" className="btn ghost small" onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label="تقديم">‹</button>
                  <button type="button" className="btn ghost small" onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} aria-label="تأخير">›</button>
                  <button type="button" className="btn danger small" onClick={() => removeImage(i)} aria-label="حذف الصورة">
                    <Icon name="trash" size={14} />
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <label>أو اكتب الدرس نصاً</label>
        <textarea rows={5} value={form.body} onChange={(e) => setF('body', e.target.value)}
          placeholder="اكتب الدرس أو الملخص هنا إذا لم يكن عندك ملف…" />
        <button className="btn" disabled={busy} onClick={publish}>
          <Icon name="share" size={18} /> {busy ? 'جارٍ النشر…' : 'نشر للطلبة'}
        </button>
        <p className="muted">انشر فقط ما تملك حق توزيعه. يظهر اسمك واسم المستخدم وتاريخ النشر بجانب مشاركتك.</p>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3>تصفح مشاركات الطلبة ({filtered.length})</h3>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
          <input placeholder="ابحث بعنوان أو مقياس أو طالب…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
          <select value={deptId} onChange={(e) => { setDeptId(e.target.value); setSpecialty(''); setModuleId(''); }} aria-label="القسم">
            <option value="">كل الأقسام</option>
            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} aria-label="التخصص">
            <option value="">كل التخصصات</option>
            {(deptId ? specialtiesOf(deptId) : []).map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="النوع">
            <option value="">كل الأنواع</option>
            {SHARED_KINDS.map((k) => <option key={k}>{k}</option>)}
          </select>
          <select value={moduleId} onChange={(e) => setModuleId(e.target.value)} aria-label="المقياس">
            <option value="">كل المقاييس</option>
            {modules.filter((m) => !deptId || m.deptId === deptId).slice(0, 500)
              .map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="الترتيب">
            <option value="recent">الأحدث أولاً</option>
            <option value="popular">الأكثر إعجاباً</option>
          </select>
        </div>
      </div>

      <div style={{ height: 14 }} />
      {filtered.map((item) => {
        const itemComments = comments.filter((c) => c.itemId === item.id);
        const canDelete = item.publisherId === student.id || student.role === 'admin';
        return (
          <div className="card" key={item.id} style={{ marginBottom: 12 }}>
            <div className="row">
              <span className="avatar">{(item.publisher || item.publisherUsername || '؟').slice(0, 1)}</span>
              <div>
                <b>{item.publisher || item.publisherUsername}</b> <EquippedBadge username={item.publisherUsername} />
                {item.publisherUsername && <span className="muted" dir="ltr"> @{item.publisherUsername}</span>}
                <div className="muted">
                  {item.university} • {deptName(item.deptId)} • {item.specialty} • {item.level} {item.semester}
                  {' • '}{new Date(item.createdAt).toLocaleDateString('ar-DZ')}
                </div>
              </div>
              <span className="chip">{item.kind}</span>
              {item.moduleName && <span className="chip amber">{item.moduleName}</span>}
            </div>
            <h3>{item.title}</h3>
            {item.desc && <p style={{ lineHeight: 1.9 }}>{item.desc}</p>}
            {item.fileName && <p className="muted"><Icon name="file" size={15} /> {item.fileName}{item.size ? ` • ${(item.size / 1024).toFixed(0)} KB` : ''}</p>}
            {item.images?.length > 0 && (
              <>
                <p className="muted"><Icon name="image" size={15} /> {item.images.length} {item.images.length === 1 ? 'صورة' : 'صور'}</p>
                <div className="gallery-grid">
                  {item.images.map((im, i) => (
                    <button key={im.url || im.localKey || i} type="button" className="gallery-thumb"
                      onClick={() => openGallery(item, i)} aria-label={`فتح الصورة ${i + 1} من ${item.images.length}`}>
                      {im.url
                        ? <img src={im.url} alt={`${item.title} — صورة ${i + 1}`} loading="lazy" />
                        : <span className="gallery-thumb-local"><Icon name="image" size={28} />{i + 1}</span>}
                      {i === 3 && item.images.length > 4 && (
                        <span className="gallery-more">+{item.images.length - 4}</span>
                      )}
                    </button>
                  )).slice(0, 4)}
                </div>
              </>
            )}
            {openBody === item.id && item.body && (
              <div className="card" style={{ background: 'var(--blue-soft)', marginBottom: 10 }}>
                <pre className="wrap">{item.body}</pre>
              </div>
            )}
            <div className="row">
              <button className="btn small" onClick={() => openItem(item)}>
                <Icon name={item.body && !item.fileName ? 'book-open' : 'download'} size={16} />
                {item.body && !item.fileName ? (openBody === item.id ? 'إخفاء الدرس' : 'قراءة الدرس') : 'فتح / تحميل'}
              </button>
              <button className="btn secondary small" onClick={() => toggleLike(item)}>
                <Icon name="heart" size={16} /> إعجاب ({likeCount(item.id)})
              </button>
              <button className="btn ghost small" onClick={() => saveItem(item)}>
                <Icon name="bookmark" size={16} /> حفظ في مكتبتي
              </button>
              <button type="button" aria-pressed={isFavorite(student.username, 'shared', item.id)}
                className={`btn ghost small fav-btn ${isFavorite(student.username, 'shared', item.id) ? 'is-fav' : ''}`}
                onClick={() => {
                  const was = isFavorite(student.username, 'shared', item.id);
                  toggleFavorite(student.username, {
                    type: 'shared', id: item.id, moduleId: item.moduleId || '',
                    title: item.title, subtitle: `${item.kind} • ${item.publisher || item.publisherUsername || ''}`,
                  });
                  setFavTick((x) => x + 1);
                  setNotice(was ? 'حُذف من المفضلة.' : 'أُضيف إلى المفضلة.');
                }}>
                <Icon name="heart" size={16} /> {isFavorite(student.username, 'shared', item.id) ? 'في المفضلة' : 'المفضلة'}
              </button>
              <button className="btn ghost small" onClick={() => reportItem(item)}>
                <Icon name="flag" size={16} /> إبلاغ
              </button>
              {canDelete && (
                <button className="btn danger small" onClick={() => deleteItem(item)}>
                  <Icon name="trash" size={16} /> حذف
                </button>
              )}
            </div>
            <div style={{ marginTop: 10 }}>
              {itemComments.map((c) => (
                <p key={c.id} className="muted">
                  <b>{c.author}</b> <EquippedBadge username={c.authorUsername} small />{c.authorUsername && <span dir="ltr"> @{c.authorUsername}</span>}: {c.body}
                </p>
              ))}
              <div className="row">
                <input style={{ flex: 1, margin: 0 }} placeholder="اكتب تعليقاً…"
                  value={commentText[item.id] || ''}
                  onChange={(e) => setCommentText({ ...commentText, [item.id]: e.target.value })} />
                <button className="btn small" onClick={() => addComment(item)}>تعليق</button>
              </div>
            </div>
          </div>
        );
      })}
      {!filtered.length && (
        <div className="notice">لا مشاركات مطابقة بعد. كن أول من يشارك ملفاً أو درساً مع زملائه.</div>
      )}

      {gallery && (
        <div className="gallery-viewer" role="dialog" aria-label="عارض الصور"
          onTouchStart={(e) => { gallery._x = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - (gallery._x || 0);
            if (Math.abs(dx) > 50) {
              setGallery((g) => ({ ...g, index: Math.min(g.urls.length - 1, Math.max(0, g.index + (dx < 0 ? 1 : -1))) }));
            }
          }}>
          <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
            <b>{gallery.item.title} — {gallery.index + 1}/{gallery.urls.length}</b>
            <span className="row">
              <a className="btn secondary small" href={gallery.urls[gallery.index]}
                download={gallery.item.images?.[gallery.index]?.name || undefined}>تحميل الصورة</a>
              <button className="btn ghost small" onClick={() => setGallery(null)}>إغلاق</button>
            </span>
          </div>
          <p className="muted" style={{ color: '#e8ecf5' }}>
            {gallery.item.publisher}
            {gallery.item.publisherUsername && <span dir="ltr"> @{gallery.item.publisherUsername}</span>}
            {' • '}{new Date(gallery.item.createdAt).toLocaleDateString('ar-DZ')}
          </p>
          <img src={gallery.urls[gallery.index]} alt={`${gallery.item.title} — صورة ${gallery.index + 1}`} />
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn secondary small" disabled={gallery.index === 0}
              onClick={() => setGallery((g) => ({ ...g, index: g.index - 1 }))}>السابقة</button>
            <span>{gallery.index + 1} / {gallery.urls.length}</span>
            <button className="btn secondary small" disabled={gallery.index === gallery.urls.length - 1}
              onClick={() => setGallery((g) => ({ ...g, index: g.index + 1 }))}>التالية</button>
          </div>
        </div>
      )}

      {view && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3>{view.item.title}</h3>
            <span className="row">
              <a className="btn secondary small" href={view.url} download={view.item.fileName || undefined}>تحميل</a>
              <button className="btn ghost small" onClick={() => setView(null)}>إغلاق</button>
            </span>
          </div>
          {(/image\//.test(view.item.mime || '') || /\.(png|jpe?g|webp)$/i.test(view.item.fileName || ''))
            ? <img src={view.url} alt={view.item.title} style={{ maxWidth: '100%', borderRadius: 12 }} />
            : <iframe className="pdf" title="قارئ الملفات" src={view.url} />}
        </div>
      )}
      <p className="muted">
        تريد نقاشاً أو سؤالاً؟ <button className="btn ghost small" onClick={() => go('community')}>منشورات الطلبة</button>
      </p>
    </>
  );
}
