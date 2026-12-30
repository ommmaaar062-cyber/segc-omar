// Data layer with two modes:
//  1) Supabase mode — when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set:
//     username + password only for students. Supabase Auth internally receives
//     a synthetic address (username@users.segc.app) that is never shown.
//  2) Local mode (default) — everything in localStorage/IndexedDB on this
//     device, so the site works immediately with NO Muse login and no keys.
//     Clearly labeled in the UI; data does not sync between devices/students.
import { createClient } from '@supabase/supabase-js';
import { decodeGalleryBody, encodeGalleryBody } from './gallery-core.js';
import { decodePostBody, encodePostBody } from './posts-core.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabaseMode = Boolean(SUPABASE_URL && SUPABASE_ANON);
export const supabase = supabaseMode ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

const DB_KEY = 'segc_db_v1';
const emptyDb = () => ({
  students: [], session: null, attempts: [], posts: [], comments: [], likes: [],
  saves: [], reports: [], books: [], files: [], notifications: [],
  sharedItems: [], sharedLikes: [], sharedComments: [], sharedReports: [],
  customUniversities: [], customSpecialties: [], customModules: [], deletedModuleIds: [],
  customQuestions: [], deletedQuestionIds: [], customLessons: [], settings: {},
});

export function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDb();
    const db = { ...emptyDb(), ...JSON.parse(raw) };
    // Migrate pre-username local accounts: derive username from email prefix.
    const taken = new Set();
    (db.students || []).forEach((st) => {
      if (!st.username) {
        let base = String(st.email || st.name || 'student').split('@')[0]
          .toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 20);
        if (base.length < 3) base = (base + 'student').slice(0, 20);
        let candidate = base; let n = 2;
        while (taken.has(candidate)) candidate = `${base.slice(0, 17)}${n++}`;
        st.username = candidate;
      }
      st.username = String(st.username).toLowerCase();
      taken.add(st.username);
      if (!st.name) st.name = st.username;
    });
    return db;
  } catch { return emptyDb(); }
}
export function saveDb(db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { console.warn('SEGC save failed', e); }
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + ':' + password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---- Username auth (no email shown to students) ----
export const USERNAME_RE = /^[A-Za-z0-9_.]{3,20}$/;
export function normalizeUsername(username) { return String(username || '').trim().toLowerCase(); }
export function validateUsername(username) {
  const u = normalizeUsername(username);
  if (!USERNAME_RE.test(u)) throw new Error('اسم المستخدم يجب أن يكون من 3 إلى 20 حرفاً: حروف إنجليزية أو أرقام أو _ أو نقطة فقط.');
  return u;
}
export function validatePassword(password) {
  if (!password || password.length < 6) throw new Error('كلمة السر يجب أن تكون 6 أحرف على الأقل.');
}
export const syntheticEmail = (username) => `${normalizeUsername(username)}@users.segc.app`;

export async function localRegister(db, { username, name, password, university, level, deptId, specialty }) {
  username = validateUsername(username); validatePassword(password);
  if (db.students.some((s) => normalizeUsername(s.username) === username)) {
    throw new Error('اسم المستخدم هذا مستعمل من قبل. اختر اسماً آخر أو سجّل الدخول.');
  }
  const salt = uid();
  const student = {
    id: uid(), username, name: (name || '').trim() || username, salt,
    passHash: await hashPassword(password, salt),
    university, level, deptId, specialty, avatar: '', role: 'student', active: true,
    createdAt: new Date().toISOString(),
  };
  db.students.push(student);
  db.session = { studentId: student.id, token: uid() + uid() };
  saveDb(db);
  return student;
}
export async function localLogin(db, username, password) {
  username = validateUsername(username);
  const student = db.students.find((s) => normalizeUsername(s.username) === username);
  if (!student) throw new Error('لا يوجد حساب بهذا اسم المستخدم.');
  if (!student.active) throw new Error('هذا الحساب موقوف. اتصل بالإدارة.');
  if ((await hashPassword(password, student.salt)) !== student.passHash) throw new Error('كلمة السر غير صحيحة.');
  db.session = { studentId: student.id, token: uid() + uid() };
  saveDb(db);
  return student;
}
export async function localChangePassword(db, student, oldPass, newPass) {
  validatePassword(newPass);
  if ((await hashPassword(oldPass, student.salt)) !== student.passHash) throw new Error('كلمة السر الحالية غير صحيحة.');
  student.salt = uid();
  student.passHash = await hashPassword(newPass, student.salt);
  saveDb(db);
}

// ---- IndexedDB file blobs (local mode) ----
function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('segc-files', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('files');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function storeFileBlob(id, file) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').put(file, id);
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
  });
}
export async function getFileBlob(id) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('files').objectStore('files').get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

// ---- Supabase-mode helpers (username mapped to synthetic email) ----
function mapAuthError(error, registering) {
  const msg = String(error?.message || '');
  if (/already registered|already exists|duplicate/i.test(msg)) {
    return new Error('اسم المستخدم هذا مستعمل من قبل. اختر اسماً آخر أو سجّل الدخول.');
  }
  if (/invalid login credentials/i.test(msg)) return new Error('اسم المستخدم أو كلمة السر غير صحيحة.');
  if (/password/i.test(msg) && /least|short|weak/i.test(msg)) return new Error('كلمة السر يجب أن تكون 6 أحرف على الأقل.');
  if (/email.*confirm|confirm.*email/i.test(msg)) {
    return new Error('إعداد Supabase يحتاج إيقاف تأكيد البريد (Confirm email OFF) لأن الدخول باسم المستخدم فقط.');
  }
  return new Error(registering ? 'تعذر إنشاء الحساب. حاول مجدداً.' : 'تعذر تسجيل الدخول. حاول مجدداً.');
}
export async function supabaseRegister({ username, name, password, university, level, deptId, specialty }) {
  username = validateUsername(username); validatePassword(password);
  // Friendly pre-check (unique index in DB is the real guard).
  const { data: existing } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle();
  if (existing) throw new Error('اسم المستخدم هذا مستعمل من قبل. اختر اسماً آخر أو سجّل الدخول.');
  const { data, error } = await supabase.auth.signUp({
    email: syntheticEmail(username), password,
    options: { data: { username, name: (name || '').trim() || username } },
  });
  if (error) throw mapAuthError(error, true);
  const user = data.user;
  if (!user) throw new Error('تعذر إنشاء الحساب. حاول مجدداً.');
  if (!data.session) {
    throw new Error('إعداد Supabase يحتاج إيقاف تأكيد البريد (Authentication > Providers > Email > Confirm email OFF) لأن الدخول باسم المستخدم فقط.');
  }
  const { error: pErr } = await supabase.from('profiles').upsert({
    id: user.id, username, name: (name || '').trim() || username,
    email: syntheticEmail(username), university, level, dept_id: deptId, specialty,
    role: 'student', active: true,
  });
  if (pErr) {
    if (/duplicate|unique/i.test(pErr.message || '')) throw new Error('اسم المستخدم هذا مستعمل من قبل. اختر اسماً آخر أو سجّل الدخول.');
    throw pErr;
  }
  return user;
}
export async function supabaseLogin(username, password) {
  username = validateUsername(username);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: syntheticEmail(username), password,
  });
  if (error) throw mapAuthError(error, false);
  return data.user;
}
export async function supabaseProfile(userId) {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (data) return data;
  // Self-heal: auth account exists but profile row is missing (e.g. created
  // before table grants were fixed). Create it from auth metadata so
  // publishing shared files/lessons (FK to profiles) works.
  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user;
  if (!user || user.id !== userId) return null;
  const meta = user.user_metadata || {};
  const username = meta.username || String(user.email || '').split('@')[0];
  const row = {
    id: user.id, username, name: meta.name || username,
    email: user.email || syntheticEmail(username),
    university: meta.university || 'general', level: meta.level || '1L',
    dept_id: meta.dept_id || 'economics', specialty: meta.specialty || 'جذع مشترك',
    role: 'student', active: true,
  };
  const { data: created, error } = await supabase.from('profiles').upsert(row).select('*').single();
  if (error) return row;
  return created;
}
export function profileToStudent(profile) {
  if (!profile) return null;
  return {
    id: profile.id, username: profile.username || String(profile.email || '').split('@')[0],
    name: profile.name || profile.username || '', university: profile.university,
    level: profile.level, deptId: profile.dept_id, specialty: profile.specialty,
    role: profile.role, active: profile.active, avatar: profile.avatar || '',
  };
}
export async function supabaseUploadFile(file, path) {
  const { error } = await supabase.storage.from('segc-files').upload(path, file, { upsert: true });
  if (error) throw error;
  return supabase.storage.from('segc-files').getPublicUrl(path).data.publicUrl;
}
export async function supabaseRemoveFile(path) {
  if (path) await supabase.storage.from('segc-files').remove([path]);
}

// ---- Shared files & lessons (cloud) ----
export const sharedRowToItem = (r) => {
  const { body, images } = decodeGalleryBody(r.body || '');
  return {
  id: r.id, title: r.title, kind: r.kind, desc: r.description || '', body, images,
  fileName: r.file_name || '', mime: r.mime || '', size: r.size || 0, url: r.url || '',
  storagePath: r.storage_path || '', moduleId: r.module_id || '', moduleName: r.module_name || '',
  university: r.university || '', deptId: r.dept_id || '', specialty: r.specialty || '',
  level: r.level || '', semester: r.semester || '',
  publisher: r.publisher_name || r.publisher_username || '', publisherUsername: r.publisher_username || '',
  publisherId: r.publisher_id, createdAt: r.created_at, cloud: true,
  };
};
export async function supabaseFetchShared() {
  const [items, likes, comments] = await Promise.all([
    supabase.from('shared_items').select('*').order('created_at', { ascending: false }).limit(300),
    supabase.from('shared_likes').select('*'),
    supabase.from('shared_comments').select('*').order('created_at', { ascending: true }),
  ]);
  if (items.error) throw items.error;
  return {
    items: (items.data || []).map(sharedRowToItem),
    likes: (likes.data || []).map((l) => ({ id: l.id, itemId: l.item_id, studentId: l.student_id })),
    comments: (comments.data || []).map((c) => ({
      id: c.id, itemId: c.item_id, author: c.author_name, authorUsername: c.author_username,
      authorId: c.author_id, body: c.body, createdAt: c.created_at,
    })),
  };
}
export async function supabaseInsertShared(item) {
  const { data, error } = await supabase.from('shared_items').insert({
    title: item.title, kind: item.kind, description: item.desc || '',
    body: encodeGalleryBody(item.body || '', item.images || []),
    file_name: item.fileName || '', mime: item.mime || '', size: item.size || 0,
    url: item.url || '', storage_path: item.storagePath || '',
    module_id: item.moduleId || '', module_name: item.moduleName || '',
    university: item.university || '', dept_id: item.deptId || '', specialty: item.specialty || '',
    level: item.level || '', semester: item.semester || '',
    publisher_id: item.publisherId, publisher_username: item.publisherUsername || '',
    publisher_name: item.publisher || '',
  }).select().single();
  if (error) throw error;
  return sharedRowToItem(data);
}

// ---- Student posts & comments (cloud, existing posts/comments/likes tables) ----
export const postRowToPost = (r, people = {}) => {
  const { body, images, pdf } = decodePostBody(r.body || '');
  const person = people[r.author_id] || {};
  return {
    id: r.id, kind: r.kind || 'نقاش', title: r.title, body, images, pdf,
    author: person.name || person.username || 'طالب', authorUsername: person.username || '',
    authorId: r.author_id, university: r.university || '', deptId: r.dept_id || '',
    specialty: r.specialty || '', level: r.level || '', semester: r.semester || '',
    moduleId: r.module_id || '', moduleName: r.module_name || '',
    createdAt: r.created_at, cloud: true,
  };
};
export async function supabaseFetchPosts() {
  const [posts, comments, likes, profiles] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(300),
    supabase.from('comments').select('*').order('created_at', { ascending: true }).limit(1000),
    supabase.from('likes').select('*'),
    supabase.from('profiles').select('id,name,username'),
  ]);
  if (posts.error) throw posts.error;
  const people = {};
  (profiles.data || []).forEach((p) => { people[p.id] = p; });
  return {
    posts: (posts.data || []).map((r) => postRowToPost(r, people)),
    comments: (comments.data || []).map((c) => ({
      id: c.id, postId: c.post_id, authorId: c.author_id, body: c.body, createdAt: c.created_at,
      author: people[c.author_id]?.name || people[c.author_id]?.username || 'طالب',
      authorUsername: people[c.author_id]?.username || '',
    })),
    likes: (likes.data || []).map((l) => ({ id: l.id, postId: l.post_id, studentId: l.student_id })),
  };
}
const postPayload = (p) => ({
  author_id: p.authorId, kind: p.kind, title: p.title,
  body: encodePostBody(p.body, p.images || [], p.pdf || null),
  university: p.university || '', dept_id: p.deptId || '', specialty: p.specialty || '',
  level: p.level || '', semester: p.semester || '',
  module_id: p.moduleId || '', module_name: p.moduleName || '',
});
export async function supabaseInsertPost(post) {
  const { data, error } = await supabase.from('posts').insert(postPayload(post)).select().single();
  if (error) throw error;
  return data;
}
export async function supabaseUpdatePost(post) {
  const { error } = await supabase.from('posts').update(postPayload(post)).eq('id', post.id);
  if (error) throw error;
}
export async function supabaseDeletePost(id) {
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}
export async function supabaseInsertComment(postId, authorId, body) {
  const { data, error } = await supabase.from('comments')
    .insert({ post_id: postId, author_id: authorId, body }).select().single();
  if (error) throw error;
  return data;
}
export async function supabaseDeleteComment(id) {
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw error;
}
export async function supabaseTogglePostLike(postId, studentId, liked) {
  const q = liked
    ? supabase.from('likes').delete().eq('post_id', postId).eq('student_id', studentId)
    : supabase.from('likes').insert({ post_id: postId, student_id: studentId });
  const { error } = await q;
  if (error) throw error;
}
export async function supabaseReportPost(postId, title, reportedBy) {
  const { error } = await supabase.from('reports')
    .insert({ post_id: postId, title, reported_by: reportedBy, status: 'جديد' });
  if (error) throw error;
}
