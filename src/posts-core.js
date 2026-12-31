// Student posts («منشورات الطلبة») pure logic — testable in Node.
import { decodeGalleryBody, encodeGalleryBody } from './gallery-core.js';

export const POST_CATEGORIES = ['سؤال', 'نقاش', 'إعلان', 'مساعدة', 'تجربة امتحان', 'نصيحة دراسية', 'ملخص', 'اقتراح', 'أخرى'];

export function validatePost({ title, body }) {
  if (!String(title || '').trim()) return 'اكتب عنوان المنشور.';
  if (String(title).trim().length > 140) return 'عنوان المنشور طويل جداً (140 حرفاً كحد أقصى).';
  if (!String(body || '').trim()) return 'اكتب محتوى المنشور.';
  if (String(body).trim().length > 5000) return 'محتوى المنشور طويل جداً.';
  return '';
}

// Images (<=10) + optional PDF ride in the body gallery marker — no schema change.
export function encodePostBody(body, images = [], pdf = null) {
  const entries = [...(images || []).slice(0, 10)];
  if (pdf) entries.unshift({ ...pdf, mime: 'application/pdf' });
  return encodeGalleryBody(body, entries);
}
export function decodePostBody(body) {
  const { body: text, images } = decodeGalleryBody(body || '');
  return {
    body: text,
    images: images.filter((i) => i.mime !== 'application/pdf'),
    pdf: images.find((i) => i.mime === 'application/pdf') || null,
  };
}

const norm = (s) => String(s || '').toLowerCase()
  .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export function filterPosts(posts, { query = '', category = '', deptId = '', mineOnly = false, studentId = '' } = {}) {
  const q = norm(query).trim();
  return (posts || []).filter((p) => {
    if (category && p.kind !== category) return false;
    if (deptId && p.deptId !== deptId) return false;
    if (mineOnly && p.authorId !== studentId) return false;
    if (q && !norm(`${p.title} ${p.body} ${p.author} ${p.authorUsername} ${p.moduleName} ${p.specialty}`).includes(q)) return false;
    return true;
  });
}

export function sortPosts(posts, comments, likes, mode = 'recent') {
  const cc = {}; const lc = {};
  (comments || []).forEach((c) => { cc[c.postId] = (cc[c.postId] || 0) + 1; });
  (likes || []).forEach((l) => { lc[l.postId] = (lc[l.postId] || 0) + 1; });
  const score = (p) => (lc[p.id] || 0) * 2 + (cc[p.id] || 0) * 3;
  return [...(posts || [])].sort((a, b) => mode === 'popular'
    ? score(b) - score(a) || new Date(b.createdAt) - new Date(a.createdAt)
    : new Date(b.createdAt) - new Date(a.createdAt));
}

export const mentionsOf = (text) =>
  [...new Set((String(text || '').match(/@([A-Za-z0-9_.]{3,20})/g) || []).map((m) => m.slice(1).toLowerCase()))];

export function postStats(postsData, studentId) {
  const posts = postsData?.posts || []; const comments = postsData?.comments || []; const likes = postsData?.likes || [];
  const myIds = new Set(posts.filter((p) => p.authorId === studentId).map((p) => p.id));
  return {
    posts: myIds.size,
    postCommentsMade: comments.filter((c) => c.authorId === studentId).length,
    postCommentsReceived: comments.filter((c) => myIds.has(c.postId) && c.authorId !== studentId).length,
    postLikesReceived: likes.filter((l) => myIds.has(l.postId) && l.studentId !== studentId).length,
  };
}
