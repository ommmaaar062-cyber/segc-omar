// SEGC Plus bundle core logic (no JSX, small — safe to import eagerly):
// notifications center, exam/revision planner, points/badges/leaderboard,
// and Arabic-normalized global search helpers.
// Everything derives from existing data (Supabase shared_items/likes/comments
// or local db) — no schema change required.
import { loadBonus, loadDailyQuestion } from './bundle-core.js';

const readJson = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
};
const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full/blocked */ } };

/* ================= Arabic search normalization ================= */
export function normalizeAr(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '') // diacritics
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[يى]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}
export const matchesQuery = (query, ...fields) => {
  const q = normalizeAr(query);
  if (!q) return false;
  return fields.some((f) => normalizeAr(f).includes(q));
};

/* ================= Shared data shape ================= */
// shared = { items, likes, comments } as returned by supabaseFetchShared(),
// or built locally from db.sharedItems/sharedLikes/sharedComments + legacy.
export function localShared(db) {
  return {
    items: db.sharedItems || [],
    likes: db.sharedLikes || [],
    comments: db.sharedComments || [],
  };
}
const itemTime = (i) => new Date(i.createdAt || 0).getTime() || 0;

/* ================= Notifications center ================= */
const NOTIF_KEY = 'segc_notif_v1';
export function loadNotifState() {
  return { lastSeen: 0, readIds: [], likeCounts: {}, browserOptIn: false, notifiedAt: 0, ...readJson(NOTIF_KEY, {}) };
}
export function saveNotifState(state) { writeJson(NOTIF_KEY, state); }

// Build the notification list for `student` from shared data.
// - New files/lessons published by other students since lastSeen.
// - Comments by others on my shares (created_at available).
// - New likes on my shares: shared_likes has no created_at, so we diff the
//   per-item like count against the snapshot stored at last visit.
export function buildNotifications(shared, student, state, postsData = null) {
  if (!student || !shared) return { list: [], unread: 0, likeCounts: {} };
  const read = new Set(state.readIds || []);
  const list = [];
  const myItems = new Map();
  for (const item of shared.items || []) {
    if (item.publisherId === student.id) myItems.set(item.id, item);
  }
  for (const item of shared.items || []) {
    if (item.publisherId && item.publisherId !== student.id && itemTime(item) > (state.lastSeen || 0)) {
      list.push({
        id: `share-${item.id}`, type: 'share', icon: 'share', tone: 'teal',
        title: `مشاركة جديدة: ${item.title}`,
        body: `${item.publisher || item.publisherUsername || 'طالب'} نشر ${item.kind || 'ملفاً'}${item.moduleName ? ` في ${item.moduleName}` : ''}`,
        createdAt: item.createdAt, itemId: item.id,
      });
    }
  }
  for (const c of shared.comments || []) {
    const item = myItems.get(c.itemId);
    if (item && c.authorId !== student.id) {
      list.push({
        id: `comment-${c.id}`, type: 'comment', icon: 'message-circle', tone: 'violet',
        title: `تعليق جديد على «${item.title}»`,
        body: `${c.author || c.authorUsername || 'طالب'}: ${String(c.body || '').slice(0, 90)}`,
        createdAt: c.createdAt, itemId: item.id,
      });
    }
  }
  const likeCounts = {};
  for (const l of shared.likes || []) {
    if (myItems.has(l.itemId) && l.studentId !== student.id) {
      likeCounts[l.itemId] = (likeCounts[l.itemId] || 0) + 1;
    }
  }
  for (const [itemId, count] of Object.entries(likeCounts)) {
    const before = (state.likeCounts || {})[itemId] || 0;
    if (count > before) {
      const item = myItems.get(itemId);
      list.push({
        id: `likes-${itemId}-${count}`, type: 'like', icon: 'heart', tone: 'rose',
        title: `إعجابات جديدة على «${item.title}»`,
        body: `حصلت مشاركتك على ${count - before} إعجاب جديد (المجموع ${count})`,
        createdAt: item.createdAt, itemId,
      });
    }
  }
  // Student posts: new posts by others + comments on my posts.
  const myPosts = new Map((postsData?.posts || []).filter((p) => p.authorId === student.id).map((p) => [p.id, p]));
  for (const p of postsData?.posts || []) {
    if (p.authorId && p.authorId !== student.id && itemTime(p) > (state.lastSeen || 0)) {
      list.push({
        id: `post-${p.id}`, type: 'post', icon: 'users', tone: 'teal',
        title: `منشور جديد: ${p.title}`,
        body: `${p.author || p.authorUsername || 'طالب'} نشر ${p.kind || 'منشوراً'} في منشورات الطلبة`,
        createdAt: p.createdAt, itemId: p.id, target: 'community',
      });
    }
  }
  for (const c of postsData?.comments || []) {
    const post = myPosts.get(c.postId);
    if (post && c.authorId !== student.id) {
      list.push({
        id: `post-comment-${c.id}`, type: 'post-comment', icon: 'message-circle', tone: 'violet',
        title: `تعليق جديد على منشورك «${post.title}»`,
        body: `${c.author || c.authorUsername || 'طالب'}: ${String(c.body || '').slice(0, 90)}`,
        createdAt: c.createdAt, itemId: post.id, target: 'community',
      });
    }
  }
  const sorted = list
    .map((n) => ({ ...n, unread: !read.has(n.id) }))
    .sort((a, b) => (new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
  return { list: sorted.slice(0, 80), unread: sorted.filter((n) => n.unread).length, likeCounts };
}

/* ================= Exam & revision planner ================= */
const PLANNER_KEY = 'segc_planner_v1';
export function loadPlanner() {
  const p = readJson(PLANNER_KEY, {});
  return { exams: Array.isArray(p.exams) ? p.exams : [], tasks: Array.isArray(p.tasks) ? p.tasks : [] };
}
export function savePlanner(planner) { writeJson(PLANNER_KEY, planner); }

export const dateKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export function daysUntil(dateStr, today = new Date()) {
  const target = new Date(`${dateStr}T00:00:00`);
  const base = new Date(dateKey(today) + 'T00:00:00');
  return Math.round((target - base) / 86400000);
}
export function countdownLabel(days) {
  if (days < 0) return 'فات الامتحان';
  if (days === 0) return 'الامتحان اليوم';
  if (days === 1) return 'الامتحان غداً';
  if (days === 2) return 'بقي يومان';
  if (days <= 10) return `بقي ${days} أيام`;
  return `بقي ${days} يوماً`;
}
export function nearestExam(exams, today = new Date()) {
  return (exams || [])
    .map((e) => ({ ...e, days: daysUntil(e.date, today) }))
    .filter((e) => e.days >= 0)
    .sort((a, b) => a.days - b.days)[0] || null;
}

const SESSION_TYPES = [
  { kind: 'lessons', label: 'مراجعة الدروس والملخصات' },
  { kind: 'exercises', label: 'حل تمارين وامتحانات سابقة' },
  { kind: 'qcm', label: 'اختبار QCM وتصحيح الأخطاء' },
  { kind: 'final', label: 'مراجعة أخيرة وملخص سريع' },
];

// Distribute revision sessions for every upcoming exam over the days left.
// Sessions spread evenly from today until the day before the exam, type
// progressing lessons -> exercises -> QCM -> final review. Deterministic
// task ids so regenerating preserves completion state.
export function generatePlanTasks(exams, today = new Date()) {
  const tasks = [];
  const perDay = new Map();
  const sorted = [...(exams || [])]
    .map((e) => ({ ...e, days: daysUntil(e.date, today) }))
    .filter((e) => e.days >= 0)
    .sort((a, b) => a.days - b.days);
  for (const exam of sorted) {
    const span = Math.max(1, exam.days); // revision days available (today..exam-1, or today)
    const sessions = Math.min(14, Math.max(1, Math.ceil(span * 0.8)));
    for (let i = 0; i < sessions; i += 1) {
      const offset = sessions === 1 ? 0 : Math.round((i * (span - 1)) / (sessions - 1));
      const date = new Date(today);
      date.setDate(date.getDate() + offset);
      const key = dateKey(date);
      if ((perDay.get(key) || 0) >= 5) continue; // cap 5 sessions/day
      perDay.set(key, (perDay.get(key) || 0) + 1);
      const phase = sessions === 1 ? 3 : Math.min(3, Math.floor((i / sessions) * 4));
      const type = SESSION_TYPES[phase];
      tasks.push({
        id: `plan-${exam.id}-${key}-${type.kind}`,
        examId: exam.id, moduleId: exam.moduleId || '', moduleName: exam.moduleName,
        date: key, kind: type.kind,
        label: `${type.label} — ${exam.moduleName}`,
        generated: true, done: false,
      });
    }
  }
  return tasks.sort((a, b) => a.date.localeCompare(b.date));
}

// Merge freshly generated tasks with existing ones, keeping done flags and
// manual tasks, dropping generated tasks for removed/past exams.
export function mergePlanTasks(existing, generated) {
  const doneById = new Map((existing || []).map((t) => [t.id, t.done]));
  const manual = (existing || []).filter((t) => !t.generated);
  const merged = generated.map((t) => ({ ...t, done: Boolean(doneById.get(t.id)) }));
  return [...merged, ...manual].sort((a, b) => a.date.localeCompare(b.date));
}

/* ================= Points, badges, leaderboard ================= */
export const POINT_RULES = {
  share: 20, commentMade: 5, likeReceived: 2, commentReceived: 3, post: 10,
  test: 10, testExcellent: 10, summary: 5,
};

export function sharingStats(shared, studentId) {
  const items = shared?.items || [];
  const likes = shared?.likes || [];
  const comments = shared?.comments || [];
  const myItemIds = new Set(items.filter((i) => i.publisherId === studentId).map((i) => i.id));
  return {
    shares: myItemIds.size,
    likesReceived: likes.filter((l) => myItemIds.has(l.itemId) && l.studentId !== studentId).length,
    commentsReceived: comments.filter((c) => myItemIds.has(c.itemId) && c.authorId !== studentId).length,
    commentsMade: comments.filter((c) => c.authorId === studentId).length,
  };
}
export const sharingPoints = (s) =>
  s.shares * POINT_RULES.share + s.commentsMade * POINT_RULES.commentMade +
  s.likesReceived * POINT_RULES.likeReceived + s.commentsReceived * POINT_RULES.commentReceived;

export function computeMyPoints(db, student, shared, summariesCount = 0, postsData = null) {
  const s = sharingStats(shared, student?.id);
  const myPostIds = new Set((postsData?.posts || []).filter((p) => p.authorId === student?.id).map((p) => p.id));
  const postCount = myPostIds.size;
  const postCommentsMade = (postsData?.comments || []).filter((c) => c.authorId === student?.id).length;
  const attempts = (db.attempts || []).filter((a) => a.studentId === student?.id);
  const excellent = attempts.filter((a) => a.score20 >= 16).length;
  const breakdown = [
    { key: 'shares', label: `مشاركة ملفات ودروس (${s.shares})`, points: s.shares * POINT_RULES.share },
    { key: 'commentsMade', label: `تعليقات على مشاركات الزملاء (${s.commentsMade})`, points: s.commentsMade * POINT_RULES.commentMade },
    { key: 'likesReceived', label: `إعجابات على مشاركاتك (${s.likesReceived})`, points: s.likesReceived * POINT_RULES.likeReceived },
    { key: 'commentsReceived', label: `تعليقات على مشاركاتك (${s.commentsReceived})`, points: s.commentsReceived * POINT_RULES.commentReceived },
    { key: 'tests', label: `اختبارات منجزة (${attempts.length})`, points: attempts.length * POINT_RULES.test },
    { key: 'excellent', label: `اختبارات ممتازة 16/20 فأكثر (${excellent})`, points: excellent * POINT_RULES.testExcellent },
    { key: 'posts', label: `منشورات الطلبة (${postCount})`, points: postCount * POINT_RULES.post },
    { key: 'postComments', label: `تعليقات على منشورات الزملاء (${postCommentsMade})`, points: postCommentsMade * POINT_RULES.commentMade },
    { key: 'summaries', label: `ملخصات منظمة (${summariesCount})`, points: summariesCount * POINT_RULES.summary },
    { key: 'dailyQuestion', label: 'سؤال اليوم', points: loadDailyQuestion(student?.username).points || 0 },
    { key: 'chest', label: 'صناديق المكافآت الأسبوعية', points: loadBonus(student?.username).total || 0 },
  ];
  const total = breakdown.reduce((a, b) => a + b.points, 0);
  const chestClaims = Object.keys(loadBonus(student?.username).claims || {}).length;
  const stats = { ...s, posts: postCount, postCommentsMade, tests: attempts.length, excellent, summaries: summariesCount, chestClaims, total };
  return { total, breakdown, stats, badges: badgesFor(stats) };
}

export function badgesFor(stats) {
  const defs = [
    ['first-share', 'أول مشاركة', 'share', 'teal', stats.shares >= 1, 'انشر أول ملف أو درس'],
    ['shares-5', 'مساهم نشيط', 'share', 'green', stats.shares >= 5, 'انشر 5 مشاركات'],
    ['shares-10', 'ناشط المجتمع', 'users', 'violet', stats.shares >= 10, 'انشر 10 مشاركات'],
    ['shares-25', 'سفير المعرفة', 'award', 'gold', stats.shares >= 25, 'انشر 25 مشاركة'],
    ['comments-10', 'متفاعل', 'message-circle', 'sky', stats.commentsMade >= 10, 'اكتب 10 تعليقات'],
    ['likes-10', 'محبوب الطلبة', 'heart', 'rose', stats.likesReceived >= 10, 'اجمع 10 إعجابات'],
    ['tests-10', 'مثابر', 'clipboard-check', 'blue', stats.tests >= 10, 'أنجز 10 اختبارات'],
    ['tests-50', 'بطل الاختبارات', 'target', 'green', stats.tests >= 50, 'أنجز 50 اختباراً'],
    ['excellent-5', 'متفوق', 'star', 'gold', stats.excellent >= 5, 'حقق 16/20 في 5 اختبارات'],
    ['points-500', 'نجم SEGC', 'sparkles', 'violet', stats.total >= 500, 'اجمع 500 نقطة'],
    ['points-1000', 'أسطورة SEGC', 'trophy', 'gold', stats.total >= 1000, 'اجمع 1000 نقطة'],
    ['chest-1', 'صندوق الأسبوع', 'gift', 'gold', (stats.chestClaims || 0) >= 1, 'افتح صندوق مكافآت أسبوعياً'],
  ];
  return defs.map(([id, label, icon, tone, earned, hint]) => ({ id, label, icon, tone, earned, hint }));
}

// Leaderboard of top sharers from cloud/local shared data. Points here are
// sharing-activity points only (tests/summaries are local to each device).
export function buildLeaderboard(shared, student) {
  // Aggregate by username: since v2.1.0 name-only entry, one student can
  // have a profile row per device under the same username.
  const people = new Map();
  const keyOf = (id, username) => (username ? `u:${String(username).toLowerCase()}` : `id:${id}`);
  const ensure = (id, name, username) => {
    const key = keyOf(id, username);
    if (!people.has(key)) {
      people.set(key, { id, ids: new Set(), name: name || username || 'طالب', username: username || '', shares: 0, likesReceived: 0, commentsReceived: 0, commentsMade: 0 });
    }
    const person = people.get(key);
    if (id) person.ids.add(id);
    if (!person.username && username) person.username = username;
    if ((person.name === 'طالب' || !person.name) && name) person.name = name;
    return person;
  };
  const ownerOf = new Map();
  for (const item of shared?.items || []) {
    if (!item.publisherId && !item.publisherUsername) continue;
    const person = ensure(item.publisherId, item.publisher, item.publisherUsername);
    ownerOf.set(item.id, person);
    person.shares += 1;
  }
  for (const l of shared?.likes || []) {
    const owner = ownerOf.get(l.itemId);
    if (owner && !owner.ids.has(l.studentId)) owner.likesReceived += 1;
  }
  for (const c of shared?.comments || []) {
    if (c.authorId || c.authorUsername) ensure(c.authorId, c.author, c.authorUsername).commentsMade += 1;
    const owner = ownerOf.get(c.itemId);
    if (owner && !owner.ids.has(c.authorId)
      && !(c.authorUsername && owner.username
        && c.authorUsername.toLowerCase() === owner.username.toLowerCase())) {
      owner.commentsReceived += 1;
    }
  }
  if (student) ensure(student.id, student.name, student.username);
  const myUsername = String(student?.username || '').toLowerCase();
  const rows = [...people.values()]
    .map((p) => ({
      ...p, points: sharingPoints(p),
      isMe: p.ids.has(student?.id)
        || Boolean(myUsername && p.username.toLowerCase() === myUsername),
    }))
    .sort((a, b) => b.points - a.points || b.shares - a.shares);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
