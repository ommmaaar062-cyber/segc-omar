import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEPARTMENTS } from './catalog.js';
import {
  uid, supabaseMode, supabaseUploadFile, supabaseRemoveFile, storeFileBlob, getFileBlob,
  supabaseInsertPost, supabaseUpdatePost, supabaseDeletePost,
  supabaseInsertComment, supabaseDeleteComment, supabaseTogglePostLike, supabaseReportPost,
} from './store.js';
import { MAX_IMAGES, MAX_FILE_BYTES, validateImages, compressImage } from './gallery-core.js';
import { POST_CATEGORIES, validatePost, filterPosts, sortPosts } from './posts-core.js';
import { Icon, IconTile } from './icons.jsx';
import { awardPostCoins, awardCommentCoins, awardLikeCoins } from './coins-core.js';
import { EquippedBadge } from './badge-chip.jsx';

const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || id || '';
const when = (iso) => { try { return new Date(iso).toLocaleString('ar-DZ'); } catch { return ''; } };
const COMMENT_LIKES_KEY = 'segc_comment_likes_v1';
const loadCommentLikes = () => { try { return JSON.parse(localStorage.getItem(COMMENT_LIKES_KEY) || '{}'); } catch { return {}; } };

export function PostsPage({ db, update, student, modules, go, setNotice, postsData, refreshPosts }) {
  const cloud = supabaseMode;
  const source = cloud ? (postsData || { posts: [], comments: [], likes: [] })
    : { posts: db.posts || [], comments: db.comments || [], likes: db.likes || [] };
  const [data, setData] = useState(source);
  useEffect(() => { setData(source); }, [postsData, db.posts, db.comments, db.likes]); // eslint-disable-line
  const [kind, setKind] = useState('سؤال');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [modId, setModId] = useState('');
  const [images, setImages] = useState([]);
  const [pdfFile, setPdfFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const [sort, setSort] = useState('recent');
  const [openComments, setOpenComments] = useState({});
  const [commentText, setCommentText] = useState({});
  const [viewer, setViewer] = useState(null);
  const [commentLikes, setCommentLikes] = useState(loadCommentLikes);
  const titleRef = useRef(null);
  const isAdmin = student?.role === 'admin';

  const visible = useMemo(() => sortPosts(
    filterPosts(data.posts, { query, category: catFilter, deptId: deptFilter, mineOnly, studentId: student?.id }),
    data.comments, data.likes, sort,
  ), [data, query, catFilter, deptFilter, mineOnly, sort, student?.id]);

  const addImages = (files) => {
    const list = [...(files || [])];
    const err = validateImages(list, images.length);
    if (err) { setNotice(err); return; }
    setImages((prev) => [...prev, ...list.map((f) => ({ file: f, preview: URL.createObjectURL(f) }))].slice(0, MAX_IMAGES));
  };

  const resetForm = () => {
    setTitle(''); setBody(''); setModId(''); setImages([]); setPdfFile(null); setEditing(null); setKind('سؤال');
  };

  const publish = async () => {
    const err = validatePost({ title, body });
    if (err) { setNotice(err); return; }
    if (pdfFile && pdfFile.size > MAX_FILE_BYTES) { setNotice('ملف PDF كبير جداً (الحد 25 MB).'); return; }
    setBusy(true);
    try {
      const mod = modules.find((m) => m.id === modId);
      const base = {
        id: editing?.id || uid(), kind, title: title.trim(), body: body.trim(),
        author: student.name, authorUsername: student.username, authorId: student.id,
        university: student.university, deptId: mod?.deptId || student.deptId,
        specialty: mod?.specialty || student.specialty, level: mod?.level || student.level,
        semester: mod?.semester || '', moduleId: mod?.id || '', moduleName: mod?.name || '',
        createdAt: editing?.createdAt || new Date().toISOString(),
        images: editing?.images || [], pdf: editing?.pdf || null,
      };
      if (cloud) {
        const uploaded = [...base.images];
        for (const im of images) {
          const compressed = await compressImage(im.file);
          const path = `${student.id}/post-${Date.now()}-${uid()}.jpg`;
          const url = await supabaseUploadFile(compressed, path);
          uploaded.push({ url, path, name: im.file.name, size: compressed.size, mime: 'image/jpeg' });
        }
        base.images = uploaded.slice(0, MAX_IMAGES);
        if (pdfFile) {
          const path = `${student.id}/post-${Date.now()}-${uid()}.pdf`;
          const url = await supabaseUploadFile(pdfFile, path);
          base.pdf = { url, path, name: pdfFile.name, size: pdfFile.size, mime: 'application/pdf' };
        }
        if (editing) await supabaseUpdatePost(base);
        else { const saved = await supabaseInsertPost(base); if (saved?.id) base.id = saved.id; }
        await refreshPosts?.();
      } else {
        const localImages = [...base.images];
        for (const im of images) {
          const key = `${base.id}-img${localImages.length}`;
          await storeFileBlob(key, im.file);
          localImages.push({ localKey: key, name: im.file.name, size: im.file.size, mime: im.file.type });
        }
        base.images = localImages;
        if (pdfFile) {
          const key = `${base.id}-pdf`;
          await storeFileBlob(key, pdfFile);
          base.pdf = { localKey: key, name: pdfFile.name, size: pdfFile.size, mime: 'application/pdf' };
        }
        update((d) => {
          if (editing) d.posts = d.posts.map((p) => (p.id === base.id ? base : p));
          else d.posts.unshift(base);
        });
      }
      const coins = editing ? { gained: 0 } : awardPostCoins(student.username, 'post', base.id, base.title);
      resetForm();
      setNotice(editing ? 'تم تحديث منشورك.'
        : `تم نشر منشورك بنجاح — سيراه كل الطلبة المسجلين${coins.gained ? `، وحصلت على +${coins.gained} عملات` : ''}.`);
    } catch (e) {
      setNotice(`تعذر النشر: ${e.message || 'حاول مجدداً.'}`);
    } finally { setBusy(false); }
  };

  const startEdit = (p) => {
    setEditing(p); setKind(p.kind); setTitle(p.title); setBody(p.body); setModId(p.moduleId || '');
    setImages([]); setPdfFile(null);
    window.scrollTo(0, 0); titleRef.current?.focus();
  };

  const removePost = async (p) => {
    if (!window.confirm('حذف هذا المنشور وتعليقاته؟')) return;
    try {
      if (cloud) {
        await supabaseDeletePost(p.id);
        for (const im of [...(p.images || []), p.pdf].filter(Boolean)) {
          if (im.path) await supabaseRemoveFile(im.path).catch(() => {});
        }
        await refreshPosts?.();
      } else {
        update((d) => {
          d.posts = d.posts.filter((x) => x.id !== p.id);
          d.comments = d.comments.filter((c) => c.postId !== p.id);
          d.likes = d.likes.filter((l) => l.postId !== p.id);
        });
      }
      setNotice('حُذف المنشور.');
    } catch (e) { setNotice(`تعذر الحذف: ${e.message || ''}`); }
  };

  const toggleLike = async (p) => {
    const liked = data.likes.some((l) => l.postId === p.id && l.studentId === student.id);
    setData((d) => ({
      ...d,
      likes: liked ? d.likes.filter((l) => !(l.postId === p.id && l.studentId === student.id))
        : [...d.likes, { id: uid(), postId: p.id, studentId: student.id }],
    }));
    try {
      if (cloud) await supabaseTogglePostLike(p.id, student.id, liked);
      else update((d) => {
        const i = d.likes.findIndex((l) => l.postId === p.id && l.studentId === student.id);
        if (i >= 0) d.likes.splice(i, 1); else d.likes.push({ id: uid(), postId: p.id, studentId: student.id });
      });
      if (!liked) {
        const c = awardLikeCoins(student.username, 'post', p.id, { own: p.authorId === student.id });
        if (c.gained) setNotice(`إعجابك وصل، وحصلت على +${c.gained} عملات.`);
      }
    } catch { refreshPosts?.(); }
  };

  const addComment = async (p) => {
    const text = (commentText[p.id] || '').trim();
    if (!text) return;
    try {
      let commentId = uid();
      if (cloud) {
        const saved = await supabaseInsertComment(p.id, student.id, text);
        if (saved?.id) commentId = saved.id;
        await refreshPosts?.();
      } else {
        update((d) => d.comments.push({
          id: commentId, postId: p.id, author: student.name, authorUsername: student.username,
          authorId: student.id, body: text, createdAt: new Date().toISOString(),
        }));
      }
      const c = awardCommentCoins(student.username, 'post', commentId);
      if (c.gained) setNotice(`نُشر تعليقك، وحصلت على +${c.gained} عملة.`);
      setCommentText({ ...commentText, [p.id]: '' });
      setOpenComments({ ...openComments, [p.id]: true });
    } catch (e) { setNotice(`تعذر التعليق: ${e.message || ''}`); }
  };

  const removeComment = async (c) => {
    if (!window.confirm('حذف هذا التعليق؟')) return;
    try {
      if (cloud) { await supabaseDeleteComment(c.id); await refreshPosts?.(); }
      else update((d) => { d.comments = d.comments.filter((x) => x.id !== c.id); });
    } catch (e) { setNotice(`تعذر حذف التعليق: ${e.message || ''}`); }
  };

  const toggleCommentLike = (c) => {
    const adding = !commentLikes[c.id];
    const next = { ...commentLikes, [c.id]: adding };
    setCommentLikes(next);
    try { localStorage.setItem(COMMENT_LIKES_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    if (adding) {
      const r = awardLikeCoins(student.username, 'comment', c.id, { own: c.authorId === student.id });
      if (r.gained) setNotice(`إعجابك وصل، وحصلت على +${r.gained} عملات.`);
    }
  };

  const report = async (p) => {
    try {
      if (cloud) await supabaseReportPost(p.id, p.title, student.id);
      else update((d) => d.reports.push({ id: uid(), postId: p.id, title: p.title, by: student.username, createdAt: new Date().toISOString(), status: 'جديد' }));
      setNotice('أُرسل البلاغ إلى الإدارة للمراجعة.');
    } catch { setNotice('تعذر إرسال البلاغ.'); }
  };

  const openPdf = async (p) => {
    if (p.pdf?.url) { window.open(p.pdf.url, '_blank', 'noopener'); return; }
    if (p.pdf?.localKey) {
      const blob = await getFileBlob(p.pdf.localKey);
      if (blob) window.open(URL.createObjectURL(blob), '_blank', 'noopener');
    }
  };

  return (
    <>
      <div className="page-head">
        <IconTile name="users" tone="teal" size={56} />
        <div>
          <h1>منشورات الطلبة</h1>
          <p className="muted">انشر سؤالاً أو نقاشاً أو إعلاناً، وأضف حتى {MAX_IMAGES} صور أو ملف PDF، وعلّق على منشورات زملائك.</p>
        </div>
      </div>

      <div className="card post-composer">
        <h3 className="icon-title"><IconTile name="edit" tone="teal" size={40} /> {editing ? 'تعديل المنشور' : 'إنشاء منشور جديد'}</h3>
        <div className="row wrap">
          {POST_CATEGORIES.map((c) => (
            <button key={c} type="button" className={`chip-btn ${kind === c ? 'active' : ''}`} onClick={() => setKind(c)}>{c}</button>
          ))}
        </div>
        <label>عنوان المنشور</label>
        <input ref={titleRef} value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: سؤال في المحاسبة المالية — الفصل الثاني" />
        <label>محتوى المنشور</label>
        <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder="اكتب منشورك هنا… يمكنك ذكر زميل بـ @username" />
        <label>المقياس المرتبط (اختياري)</label>
        <select value={modId} onChange={(e) => setModId(e.target.value)}>
          <option value="">دون مقياس محدد — {deptName(student.deptId)} • {student.specialty}</option>
          {modules.slice(0, 500).map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
        </select>
        <label>صور المنشور — حتى {MAX_IMAGES} صور ({images.length + (editing?.images?.length || 0)}/{MAX_IMAGES})</label>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple
          onChange={(e) => { addImages(e.target.files); e.target.value = ''; }} />
        {!!images.length && (
          <div className="gallery-pick">
            {images.map((im, i) => (
              <figure className="gallery-pick-item" key={i}>
                <img src={im.preview} alt={`صورة ${i + 1}`} />
                <figcaption>
                  <span>{i + 1}/{images.length}</span>
                  <button type="button" className="btn ghost small" aria-label="حذف الصورة"
                    onClick={() => setImages(images.filter((_, x) => x !== i))}><Icon name="trash" size={15} /></button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <label>ملف PDF مرفق (اختياري)</label>
        <input type="file" accept="application/pdf,.pdf"
          onChange={(e) => setPdfFile(e.target.files?.[0] || null)} />
        {pdfFile && <p className="muted"><Icon name="file-text" size={15} /> {pdfFile.name}</p>}
        <div className="row">
          <button className="btn" onClick={publish} disabled={busy}>
            <Icon name="send" size={16} /> {busy ? 'جارٍ النشر…' : editing ? 'حفظ التعديل' : 'نشر للطلبة'}
          </button>
          {editing && <button className="btn ghost" onClick={resetForm}>إلغاء التعديل</button>}
          <span className="muted">العملات كلها مع بعض: نشر +10، تعليق +1، إعجاب +2، إجابة صحيحة +5 — واشترِ بها وساماً بجانب حسابك.</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="row wrap">
          <input style={{ flex: 2, minWidth: 180 }} placeholder="ابحث في المنشورات…"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <select style={{ flex: 1, minWidth: 130 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="">كل التصنيفات</option>
            {POST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select style={{ flex: 1, minWidth: 130 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="">كل الأقسام</option>
            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select style={{ flex: 1, minWidth: 120 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">الأحدث</option>
            <option value="popular">الأكثر تفاعلاً</option>
          </select>
          <button type="button" className={`chip-btn ${mineOnly ? 'active' : ''}`} onClick={() => setMineOnly(!mineOnly)}>منشوراتي</button>
        </div>
        <p className="muted">{visible.length} منشوراً • تبحث عن ملفات ودروس؟ <button className="btn ghost small" onClick={() => go('shared')}>ملفات ودروس الطلبة</button></p>
      </div>

      <div style={{ marginTop: 14 }}>
        {visible.map((p) => {
          const likes = data.likes.filter((l) => l.postId === p.id);
          const liked = likes.some((l) => l.studentId === student.id);
          const comments = data.comments.filter((c) => c.postId === p.id);
          const mine = p.authorId === student.id;
          const saved = (db.saves || []).some((s) => s.studentId === student.id && s.itemId === p.id);
          return (
            <article className="card post-card" key={p.id}>
              <div className="row">
                <span className="avatar">{(p.author || '؟').slice(0, 1)}</span>
                <div style={{ flex: 1 }}>
                  <b>{p.author}</b> <EquippedBadge username={p.authorUsername} />
                  {p.authorUsername && <span className="muted" dir="ltr"> @{p.authorUsername}</span>}
                  <div className="muted">{when(p.createdAt)}{p.deptId ? ` • ${deptName(p.deptId)}` : ''}{p.specialty ? ` • ${p.specialty}` : ''}</div>
                </div>
                <span className="chip">{p.kind}</span>
                {p.moduleName && <span className="chip amber">{p.moduleName}</span>}
              </div>
              <h3>{p.title}</h3>
              <p className="post-body">{p.body}</p>
              {!!p.images?.length && (
                <div className="gallery-grid">
                  {p.images.slice(0, 4).map((im, i) => (
                    <button type="button" className="gallery-thumb" key={i}
                      aria-label={`فتح الصورة ${i + 1} من ${p.images.length}`}
                      onClick={() => setViewer({ post: p, index: i })}>
                      {im.url ? <img src={im.url} alt="" loading="lazy" />
                        : <span className="gallery-thumb-local"><Icon name="image" size={28} />صورة {i + 1}</span>}
                      {i === 3 && p.images.length > 4 && <span className="gallery-more">+{p.images.length - 4}</span>}
                    </button>
                  ))}
                </div>
              )}
              {p.pdf && (
                <button className="btn secondary small" onClick={() => openPdf(p)}>
                  <Icon name="file-text" size={16} /> فتح ملف PDF{p.pdf.name ? ` — ${p.pdf.name}` : ''}
                </button>
              )}
              <div className="row wrap" style={{ marginTop: 10 }}>
                <button className={`btn small ${liked ? '' : 'secondary'}`} onClick={() => toggleLike(p)}>
                  <Icon name="heart" size={16} /> إعجاب ({likes.length})
                </button>
                <button className="btn ghost small" onClick={() => setOpenComments({ ...openComments, [p.id]: !openComments[p.id] })}>
                  <Icon name="message-circle" size={16} /> التعليقات ({comments.length})
                </button>
                <button className="btn ghost small" onClick={() => update((d) => {
                  if (saved) d.saves = d.saves.filter((s) => !(s.studentId === student.id && s.itemId === p.id));
                  else d.saves.push({ id: uid(), studentId: student.id, itemType: 'post', itemId: p.id, title: p.title });
                })}><Icon name="bookmark" size={16} /> {saved ? 'محفوظ' : 'حفظ'}</button>
                <button className="btn ghost small" onClick={async () => {
                  const text = `${p.title}\n${p.body}\n${window.location.href}`;
                  if (navigator.share) navigator.share({ title: p.title, text }).catch(() => {});
                  else { await navigator.clipboard?.writeText(text).catch(() => {}); setNotice('نُسخ المنشور للمشاركة.'); }
                }}><Icon name="share" size={16} /> مشاركة</button>
                {mine && <button className="btn ghost small" onClick={() => startEdit(p)}><Icon name="edit" size={16} /> تعديل</button>}
                {(mine || isAdmin) && (
                  <button className="btn ghost small danger-text" onClick={() => removePost(p)}>
                    <Icon name="trash" size={16} /> حذف
                  </button>
                )}
                {!mine && (
                  <button className="btn ghost small" onClick={() => report(p)}>
                    <Icon name="flag" size={16} /> إبلاغ
                  </button>
                )}
              </div>

              {(openComments[p.id] || comments.length > 0) && (
                <div className="comments-box">
                  {comments.map((c) => (
                    <div className="comment-row" key={c.id}>
                      <span className="avatar small">{(c.author || '؟').slice(0, 1)}</span>
                      <div style={{ flex: 1 }}>
                        <b>{c.author}</b> <EquippedBadge username={c.authorUsername} small />
                        {c.authorUsername && <span className="muted" dir="ltr"> @{c.authorUsername}</span>}
                        <span className="muted"> • {when(c.createdAt)}</span>
                        <p className="post-body" style={{ margin: '2px 0' }}>{c.body}</p>
                        <div className="row">
                          <button className="btn ghost small" onClick={() => toggleCommentLike(c)}>
                            <Icon name="heart" size={14} /> {commentLikes[c.id] ? 'أعجبني' : 'إعجاب'}
                          </button>
                          <button className="btn ghost small" onClick={() => {
                            setCommentText({ ...commentText, [p.id]: `@${c.authorUsername || ''} ` });
                            setOpenComments({ ...openComments, [p.id]: true });
                          }}>رد</button>
                          {(c.authorId === student.id || mine || isAdmin) && (
                            <button className="btn ghost small danger-text" onClick={() => removeComment(c)}>
                              <Icon name="trash" size={14} /> حذف
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {!comments.length && <p className="muted">لا تعليقات بعد. كن أول من يعلّق.</p>}
                  <div className="row">
                    <input style={{ flex: 1, margin: 0 }} placeholder="اكتب تعليقاً… اذكر زميلاً بـ @username"
                      value={commentText[p.id] || ''}
                      onChange={(e) => setCommentText({ ...commentText, [p.id]: e.target.value })}
                      onKeyDown={(e) => { if (e.key === 'Enter') addComment(p); }} />
                    <button className="btn small" onClick={() => addComment(p)}>
                      <Icon name="send" size={15} /> تعليق
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
        {!visible.length && (
          <div className="card empty-state">
            <IconTile name="users" tone="teal" size={56} />
            <h3>لا منشورات هنا بعد</h3>
            <p className="muted">كن أول من ينشئ منشوراً: سؤال، نقاش، إعلان أو تجربة امتحان تفيد زملاءك.</p>
            <button className="btn" onClick={() => { window.scrollTo(0, 0); titleRef.current?.focus(); }}>
              <Icon name="edit" size={16} /> إنشاء منشور
            </button>
          </div>
        )}
      </div>

      {viewer && (
        <div className="gallery-viewer" role="dialog" aria-label="عارض الصور">
          <div className="row" style={{ width: '100%', justifyContent: 'space-between' }}>
            <b>{viewer.post.title} — {viewer.index + 1}/{viewer.post.images.length}</b>
            <button className="btn ghost small" onClick={() => setViewer(null)}>إغلاق</button>
          </div>
          {viewer.post.images[viewer.index]?.url
            ? <img src={viewer.post.images[viewer.index].url} alt="" />
            : <p>الصورة محفوظة على هذا الجهاز.</p>}
          <div className="row">
            <button className="btn secondary small" disabled={viewer.index === 0}
              onClick={() => setViewer({ ...viewer, index: viewer.index - 1 })}>السابق</button>
            <span>{viewer.index + 1}/{viewer.post.images.length}</span>
            <button className="btn secondary small" disabled={viewer.index >= viewer.post.images.length - 1}
              onClick={() => setViewer({ ...viewer, index: viewer.index + 1 })}>التالي</button>
          </div>
        </div>
      )}
    </>
  );
}
