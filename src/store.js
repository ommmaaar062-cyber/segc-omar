// Data layer with two modes:
//  1) Supabase mode — when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set:
//     Supabase Auth (email/password + Google OAuth), Postgres, Storage.
//  2) Local mode (default) — everything in localStorage/IndexedDB on this
//     device, so the site works immediately with NO Muse login and no keys.
//     Clearly labeled in the UI; data does not sync between devices/students.
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabaseMode = Boolean(SUPABASE_URL && SUPABASE_ANON);
export const supabase = supabaseMode ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

const DB_KEY = 'segc_db_v1';
const emptyDb = () => ({
  students: [], session: null, attempts: [], posts: [], comments: [], likes: [],
  saves: [], reports: [], books: [], files: [], notifications: [],
  customUniversities: [], customSpecialties: [], customModules: [], deletedModuleIds: [],
  customQuestions: [], deletedQuestionIds: [], customLessons: [], settings: {},
});

export function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDb();
    return { ...emptyDb(), ...JSON.parse(raw) };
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

// ---- Local-mode auth ----
export async function localRegister(db, { name, email, password, university, level, deptId, specialty }) {
  email = email.trim().toLowerCase();
  if (db.students.some((s) => s.email === email)) throw new Error('هذا البريد مسجل من قبل. سجّل الدخول.');
  const salt = uid();
  const student = {
    id: uid(), name, email, salt, passHash: await hashPassword(password, salt),
    university, level, deptId, specialty, avatar: '', role: 'student', active: true,
    createdAt: new Date().toISOString(),
  };
  db.students.push(student);
  db.session = { studentId: student.id, token: uid() + uid() };
  saveDb(db);
  return student;
}
export async function localLogin(db, email, password) {
  email = email.trim().toLowerCase();
  const student = db.students.find((s) => s.email === email);
  if (!student) throw new Error('لا يوجد حساب بهذا البريد.');
  if (!student.active) throw new Error('هذا الحساب موقوف. اتصل بالإدارة.');
  if ((await hashPassword(password, student.salt)) !== student.passHash) throw new Error('كلمة المرور غير صحيحة.');
  db.session = { studentId: student.id, token: uid() + uid() };
  saveDb(db);
  return student;
}
export async function localChangePassword(db, student, oldPass, newPass) {
  if ((await hashPassword(oldPass, student.salt)) !== student.passHash) throw new Error('كلمة المرور الحالية غير صحيحة.');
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

// ---- Supabase-mode helpers ----
export async function supabaseRegister({ name, email, password, university, level, deptId, specialty }) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  const user = data.user;
  if (user) {
    await supabase.from('profiles').upsert({
      id: user.id, name, email, university, level, dept_id: deptId, specialty, role: 'student', active: true,
    });
  }
  return user;
}
export async function supabaseLogin(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}
export async function supabaseGoogleLogin() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  });
  if (error) throw error;
}
export async function supabaseProfile(userId) {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
  return data;
}
export async function supabaseUploadFile(file, path) {
  const { error } = await supabase.storage.from('segc-files').upload(path, file, { upsert: true });
  if (error) throw error;
  return supabase.storage.from('segc-files').getPublicUrl(path).data.publicUrl;
}
