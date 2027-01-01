// Data layer with two modes:
//  1) Supabase mode — when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set:
//     USERNAME ONLY for students (v2.1.0, no password, no email). A silent
//     anonymous Supabase session per device satisfies RLS (authenticated
//     role); the chosen username is the public identity.
//  2) Local mode (default) — everything in localStorage/IndexedDB on this
//     device, so the site works immediately with NO Muse login and no keys.
//     Clearly labeled in the UI; data does not sync between devices/students.
import { createClient } from '@supabase/supabase-js';
import { decodeGalleryBody, encodeGalleryBody } from './gallery-core.js';
import { decodePostBody, encodePostBody } from './posts-core.js';
import { publicStudent, rankStudents, stripAt } from './people-core.js';

const SUPABASE_URL = (import.meta.env || {}).VITE_SUPABASE_URL;
const SUPABASE_ANON = (import.meta.env || {}).VITE_SUPABASE_ANON_KEY;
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

// ---- Username-only entry (no password, no email) ----
export const USERNAME_RE = /^[A-Za-z0-9_.]{3,20}$/;
export function normalizeUsername(username) { return String(username || '').trim().replace(/^@+/, '').toLowerCase(); }
export function validateUsername(username) {
  const u = normalizeUsername(username);
  if (!USERNAME_RE.test(u)) throw new Error('اسم المستخدم يجب أن يكون من 3 إلى 20 حرفاً: حروف إنجليزية أو أرقام أو _ أو نقطة فقط.');
  return u;
}
export const syntheticEmail = (username) => `${normalizeUsername(username)}@users.segc.app`;

// Re-key local records from any previous local identity with the same
// username to the current student id, so progress survives the move from
// password accounts / another device profile row to name-only entry.
export function migrateLocalIdentity(db, student) {
  const username = normalizeUsername(student.username);
  const oldIds = new Set((db.students || [])
    .filter((x) => normalizeUsername(x.username) === username && x.id !== student.id)
    .map((x) => x.id));
  if (!oldIds.size) return db;
  const remap = (rows, keys) => (rows || []).forEach((r) => keys.forEach((k) => {
    if (oldIds.has(r[k])) r[k] = student.id;
  }));
  remap(db.attempts, ['studentId']);
  remap(db.saves, ['studentId']);
  remap(db.likes, ['studentId']);
  remap(db.sharedLikes, ['studentId']);
  remap(db.posts, ['authorId']);
  remap(db.comments, ['authorId']);
  remap(db.sharedItems, ['publisherId']);
  remap(db.sharedComments, ['authorId']);
  remap(db.files, ['publisherId']);
  remap(db.books, ['publisherId', 'studentId']);
  db.students = (db.students || []).filter((x) => !oldIds.has(x.id));
  return db;
}

export function localUsernameExists(db, username) {
  const u = normalizeUsername(username);
  return (db.students || []).some((x) => normalizeUsername(x.username) === u);
}

// Name-only local entry: existing username enters as that student; a new
// username creates the local profile from the registration fields.
export function localEnter(db, { username, name, university, level, deptId, specialty }) {
  username = validateUsername(username);
  let student = db.students.find((x) => normalizeUsername(x.username) === username);
  const isNew = !student;
  if (isNew) {
    student = {
      id: uid(), username, name: (name || '').trim() || username,
      university, level, deptId, specialty, avatar: '', role: 'student', active: true,
      createdAt: new Date().toISOString(),
    };
    db.students.push(student);
  }
  if (student.active === false) throw new Error('هذا الحساب موقوف. اتصل بالإدارة.');
  migrateLocalIdentity(db, student);
  db.session = { studentId: student.id, token: uid() + uid() };
  saveDb(db);
  return { student, isNew };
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

// ---- Supabase-mode helpers (username-only, silent anonymous session) ----
// Each device gets an anonymous auth user (authenticated role for RLS) and
// its own profiles row carrying the chosen username. Entering an existing
// username adopts that public identity (name/study info) on this device —
// Omar explicitly chose name-only entry, so there is no password check.
// New device rows are always role 'student': adopting a name never grants
// admin. Requires supabase/name-only.sql (drops the username unique index
// so one username can have a profile row per device; FKs from posts /
// shared_items to profiles keep working with author_id = anon uid).
const PROFILE_COLS = 'id,username,name,email,university,level,dept_id,specialty,role,active,avatar,created_at';


// ---- Expired-session recovery (v3.0.3) ----
// An expired anonymous JWT in localStorage used to surface raw as
// "JWT expired" at the username gate (profile lookup ran before any
// session check). Now: refresh proactively, and on JWT/401 errors
// refresh -> signOut + fresh anonymous sign-in -> retry once. The raw
// error is never shown; only friendly Arabic if the retry also fails.
export const SESSION_EXPIRED_MSG = 'انتهت الجلسة، عاود الدخول';
export function isAuthExpiredError(e) {
  const m = String(e?.message || e || '');
  return e?.status === 401 || e?.code === 'PGRST301'
    || /jwt expired|invalid jwt|jwt.*(expired|invalid)|token.*expired|refresh token/i.test(m);
}
export function friendlyAuthError(e) {
  return isAuthExpiredError(e) ? new Error(SESSION_EXPIRED_MSG) : e;
}
async function freshAnonUser() {
  try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* already gone */ }
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon?.user) throw new Error(SESSION_EXPIRED_MSG);
  return anon.user;
}
// Proactive refresh on app load / gate: renew a session that is expired
// or about to expire; if refresh fails, replace it with a fresh
// anonymous session so the gate never sends a dead JWT. Returns the
// current user or null (no session yet — gate will create one).
export async function refreshSupabaseSession() {
  if (!supabaseMode) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    const session = data.session;
    if (!session?.user) return null;
    const expiresAt = session.expires_at ? session.expires_at * 1000 : 0;
    if (expiresAt && expiresAt - Date.now() > 5 * 60 * 1000) return session.user;
    const { data: refreshed, error: rErr } = await supabase.auth.refreshSession();
    if (!rErr && refreshed?.session?.user) return refreshed.session.user;
    // Refresh token dead too. Only anonymous sessions are silently
    // replaced; a legacy password session keeps its identity rules in
    // supabaseEnter, so leave it for the retry path there.
    if (session.user.is_anonymous) return await freshAnonUser();
    return session.user;
  } catch (e) {
    if (isAuthExpiredError(e)) {
      try { return await freshAnonUser(); } catch { return null; }
    }
    return null;
  }
}
async function recoverSession() {
  const { data, error } = await supabase.auth.refreshSession();
  if (!error && data?.session?.user) return data.session.user;
  return freshAnonUser();
}
// Run fn; on JWT-expired/401 recover the session and retry exactly once.
export async function withAuthRetry(fn) {
  try { return await fn(); } catch (e) {
    if (!isAuthExpiredError(e)) throw e;
    try { await recoverSession(); } catch { throw new Error(SESSION_EXPIRED_MSG); }
    try { return await fn(); } catch (e2) { throw friendlyAuthError(e2); }
  }
}

async function canonicalProfile(username) {
  const { data, error } = await supabase.from('profiles')
    .select(PROFILE_COLS).ilike('username', username)
    .order('created_at', { ascending: true }).limit(1);
  if (error) throw error;
  return (data || [])[0] || null;
}
export async function supabaseUsernameExists(username) {
  const u = validateUsername(username);
  await refreshSupabaseSession();
  return withAuthRetry(async () => Boolean(await canonicalProfile(u)));
}

async function ensureAnonUser() {
  const user = await refreshSupabaseSession();
  if (user) return user;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon.user) {
    throw new Error('تعذر الدخول. تأكد أن الدخول المجهول مفعّل في Supabase (Authentication > Providers > Anonymous sign-ins).');
  }
  return anon.user;
}

async function supabaseEnterOnce({ username, name, university, level, deptId, specialty }) {
  username = validateUsername(username);
  let user = await ensureAnonUser();
  // A pre-v2.1 password session: same username keeps its profile/role;
  // a different username means switching identity -> fresh anon session.
  if (!user.is_anonymous) {
    const own = await supabaseProfile(user.id);
    if (own && normalizeUsername(own.username) === username) {
      if (own.active === false) { await supabase.auth.signOut(); throw new Error('هذا الحساب موقوف. اتصل بالإدارة.'); }
      return { student: profileToStudent(own), isNew: false };
    }
    await supabase.auth.signOut();
    user = await ensureAnonUser();
  }
  const canonical = await canonicalProfile(username);
  if (canonical && canonical.active === false) throw new Error('هذا الحساب موقوف. اتصل بالإدارة.');
  const { data: own } = await supabase.from('profiles')
    .select(PROFILE_COLS).eq('id', user.id).maybeSingle();
  if (own && normalizeUsername(own.username) === username) {
    return { student: profileToStudent(own), isNew: false };
  }
  const row = {
    id: user.id, username,
    name: canonical?.name || (name || '').trim() || username,
    email: syntheticEmail(username),
    university: canonical?.university || university || 'general',
    level: canonical?.level || level || '1L',
    dept_id: canonical?.dept_id || deptId || 'econ',
    specialty: canonical?.specialty || specialty || 'جذع مشترك',
    role: 'student', active: true,
  };
  const { data: saved, error } = await supabase.from('profiles')
    .upsert(row, { onConflict: 'id' }).select(PROFILE_COLS).single();
  if (error) {
    if (/duplicate|unique/i.test(error.message || '')) {
      throw new Error('الدخول بالاسم يحتاج تفعيلاً لمرة واحدة في قاعدة البيانات (supabase/name-only.sql). اتصل بالإدارة.');
    }
    throw error;
  }
  return { student: profileToStudent(saved), isNew: !canonical };
}

export async function supabaseEnter(args) {
  await refreshSupabaseSession();
  return withAuthRetry(() => supabaseEnterOnce(args));
}

export async function supabaseProfile(userId) {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (data) return data;
  // Self-heal only legacy password accounts (synthetic email + metadata).
  // Anonymous users without a profile row have not chosen a username yet:
  // return null so the gate asks for the name.
  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user;
  if (!user || user.id !== userId || user.is_anonymous || !user.email) return null;
  const meta = user.user_metadata || {};
  const username = meta.username || String(user.email || '').split('@')[0];
  if (!username) return null;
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

// ---- Coins + badge cloud mirror (v3.4.0, supabase/coins.sql) ----
// Balance, owned badges and equipped badge mirror to profiles. Until the
// badge columns exist the sync falls back to coins-only and the local
// ledger remains the source of truth on this device either way.
export async function supabaseSyncCoins(studentId, balance, badgeState = null) {
  if (!supabaseMode || !studentId) return { ok: false };
  const base = { coins: Math.max(0, Math.floor(balance || 0)), coins_updated_at: new Date().toISOString() };
  if (badgeState) {
    const { error } = await supabase.from('profiles').update({
      ...base,
      owned_badges: badgeState.ownedBadges || [],
      equipped_badge: badgeState.equippedBadge || null,
    }).eq('id', studentId);
    if (!error) return { ok: true, badges: true };
    if (!/owned_badges|equipped_badge/.test(error.message || '')) {
      return { ok: false, missing: /coins/.test(error.message || '') };
    }
    // Badge columns not added yet: fall through to coins-only sync.
  }
  const { error } = await supabase.from('profiles').update(base).eq('id', studentId);
  if (error) return { ok: false, missing: /coins/.test(error.message || '') };
  return { ok: true, badges: false };
}
export async function supabaseFetchCoinProfiles() {
  if (!supabaseMode) return {};
  let { data, error } = await supabase.from('profiles')
    .select('username,name,coins,owned_badges,equipped_badge').limit(1000);
  if (error) {
    ({ data, error } = await supabase.from('profiles')
      .select('username,name,coins').limit(1000));
    if (error) return {}; // coins column not added yet
  }
  const out = {};
  (data || []).forEach((r) => {
    const k = String(r.username || '').toLowerCase();
    if (!k) return;
    const prev = out[k];
    if (!prev || (r.coins || 0) > (prev.coins || 0)) {
      out[k] = {
        username: r.username, name: r.name || r.username, coins: r.coins || 0,
        ownedBadges: r.owned_badges || [], equippedBadge: r.equipped_badge || null,
      };
    }
  });
  return out;
}
export async function supabaseFetchCoinBalances() {
  const profiles = await supabaseFetchCoinProfiles();
  const out = {};
  Object.entries(profiles).forEach(([k, v]) => { if (v.coins > 0) out[k] = v.coins; });
  return out;
}

// ---- Student search & public profiles (cloud) ----
// Only public columns are selected — never email. profiles read policy
// already allows authenticated select, so no SQL change is needed.
const PUBLIC_PROFILE_COLS = 'id,username,name,university,level,dept_id,specialty,role,active,created_at';
let profilesCache = { at: 0, rows: null };

export async function supabaseSearchStudents(query) {
  const q = stripAt(query);
  if (q.length < 2) return [];
  // The student directory is small (hundreds): fetch public profiles once
  // (60s cache) and rank client-side so Arabic name matching can ignore
  // diacritics and ة/ه, ي/ى, hamza forms — something ilike cannot do.
  if (!profilesCache.rows || Date.now() - profilesCache.at > 60000) {
    const { data, error } = await supabase.from('profiles')
      .select(PUBLIC_PROFILE_COLS).eq('active', true).limit(1000);
    if (error) throw error;
    profilesCache = { at: Date.now(), rows: (data || []).map(publicStudent) };
  }
  return rankStudents(profilesCache.rows, q);
}

export async function supabaseStudentProfile({ id, username }) {
  let query = supabase.from('profiles').select(PUBLIC_PROFILE_COLS);
  query = id ? query.eq('id', id) : query.ilike('username', stripAt(username)).order('created_at', { ascending: true }).limit(1);
  const { data: profile, error } = await query.maybeSingle();
  if (error) throw error;
  if (!profile) return null;
  const person = publicStudent(profile);
  const [posts, shared, postComments, sharedComments, postLikes, sharedLikes] = await Promise.all([
    supabase.from('posts').select('*').eq('author_id', person.id)
      .order('created_at', { ascending: false }).limit(50),
    supabase.from('shared_items').select('*').eq('publisher_id', person.id)
      .order('created_at', { ascending: false }).limit(50),
    supabase.from('comments').select('id', { count: 'exact', head: true }).eq('author_id', person.id),
    supabase.from('shared_comments').select('id', { count: 'exact', head: true }).eq('author_id', person.id),
    supabase.from('likes').select('post_id'),
    supabase.from('shared_likes').select('item_id'),
  ]);
  const myPostIds = new Set((posts.data || []).map((p) => p.id));
  const myItemIds = new Set((shared.data || []).map((i) => i.id));
  const people = { [person.id]: { name: person.name, username: person.username } };
  return {
    person,
    posts: (posts.data || []).map((r) => postRowToPost(r, people)),
    shared: (shared.data || []).map(sharedRowToItem),
    commentsMade: (postComments.count || 0) + (sharedComments.count || 0),
    likesReceived: (postLikes.data || []).filter((l) => myPostIds.has(l.post_id)).length
      + (sharedLikes.data || []).filter((l) => myItemIds.has(l.item_id)).length,
  };
}
