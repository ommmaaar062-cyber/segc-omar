// SEGC v1.2 elegance bundle core: accent themes, favorites, daily challenge,
// recent activity. Pure logic + localStorage, unit-testable in Node.

export const ACCENTS = [
  { id: 'blue', name: 'أزرق ملكي', fr: 'Bleu royal', en: 'Royal blue', swatch: 'linear-gradient(135deg,#2f7df6,#083e96)' },
  { id: 'emerald', name: 'أخضر زمردي', fr: 'Émeraude', en: 'Emerald', swatch: 'linear-gradient(135deg,#2fbf8f,#0b5f44)' },
  { id: 'violet', name: 'بنفسجي', fr: 'Violet', en: 'Violet', swatch: 'linear-gradient(135deg,#9a7bf0,#4f32ad)' },
  { id: 'burgundy', name: 'أحمر عنابي', fr: 'Bordeaux', en: 'Burgundy', swatch: 'linear-gradient(135deg,#c94f6d,#6e1423)' },
  { id: 'gold', name: 'ذهبي', fr: 'Doré', en: 'Gold', swatch: 'linear-gradient(135deg,#f2c14e,#a87408)' },
  { id: 'rose', name: 'وردي', fr: 'Rose', en: 'Rose', swatch: 'linear-gradient(135deg,#f2799b,#a82e52)' },
  { id: 'sky', name: 'سماوي', fr: 'Ciel', en: 'Sky', swatch: 'linear-gradient(135deg,#5cc0f2,#0f6ea8)' },
  { id: 'teal', name: 'فيروزي', fr: 'Turquoise', en: 'Teal', swatch: 'linear-gradient(135deg,#3ec6c6,#0c6b73)' },
];
export const accentName = (a, lang) => (lang === 'fr' ? a.fr : lang === 'en' ? a.en : a.name);
export const isAccent = (id) => ACCENTS.some((a) => a.id === id);

const ACCENT_KEY = 'segc_accent_v1';
function readJson(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

// Accent is persisted per username; the last used accent also themes the
// login gate before sign-in.
export function loadAccent(username) {
  const map = readJson(ACCENT_KEY, {});
  const id = (username && map[username]) || map.__last || 'blue';
  return isAccent(id) ? id : 'blue';
}
export function saveAccent(username, id) {
  if (!isAccent(id)) return 'blue';
  const map = readJson(ACCENT_KEY, {});
  if (username) map[username] = id;
  map.__last = id;
  writeJson(ACCENT_KEY, map);
  return id;
}
export function applyAccent(id) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.accent = isAccent(id) ? id : 'blue';
}

// ---- Favorites (modules / lessons / shared items), per username ----
const FAV_KEY = 'segc_favorites_v1';
export function loadFavorites(username) {
  if (!username) return [];
  const map = readJson(FAV_KEY, {});
  return Array.isArray(map[username]) ? map[username] : [];
}
export function isFavorite(username, type, id) {
  return loadFavorites(username).some((f) => f.type === type && f.id === id);
}
export function toggleFavorite(username, item) {
  if (!username || !item?.id) return loadFavorites(username);
  const map = readJson(FAV_KEY, {});
  const list = Array.isArray(map[username]) ? map[username] : [];
  const exists = list.some((f) => f.type === item.type && f.id === item.id);
  map[username] = exists
    ? list.filter((f) => !(f.type === item.type && f.id === item.id))
    : [{ ...item, savedAt: new Date().toISOString() }, ...list].slice(0, 200);
  writeJson(FAV_KEY, map);
  return map[username];
}

// ---- Daily challenge: 10 questions, date-seeded, streak ----
const DAILY_KEY = 'segc_daily_v1';
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
export function loadDaily(username) {
  const map = readJson(DAILY_KEY, {});
  return (username && map[username]) || { streak: 0, bestStreak: 0, lastDay: '', history: {} };
}
export function completeDaily(username, score20, today = dayKey()) {
  const map = readJson(DAILY_KEY, {});
  const cur = loadDaily(username);
  if (cur.lastDay === today) return cur; // already done today
  const yesterday = dayKey(new Date(Date.parse(today) - 86400000));
  const streak = cur.lastDay === yesterday ? cur.streak + 1 : 1;
  const next = {
    streak,
    bestStreak: Math.max(cur.bestStreak || 0, streak),
    lastDay: today,
    history: { ...(cur.history || {}), [today]: score20 },
  };
  if (username) { map[username] = next; writeJson(DAILY_KEY, map); }
  return next;
}
// Deterministic pick of 10 questions across the student's modules for a day.
export function dailyQuestions(modules, questionsOf, today = dayKey()) {
  let seed = 2166136261;
  const s = `${today}`;
  for (let i = 0; i < s.length; i++) { seed ^= s.charCodeAt(i); seed = Math.imul(seed, 16777619); }
  let state = seed >>> 0 || 1;
  const rand = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const pool = [...modules];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = [];
  for (const m of pool) {
    if (out.length >= 10) break;
    const bank = questionsOf(m);
    if (!bank.length) continue;
    const q = bank[Math.floor(rand() * bank.length)];
    if (out.some((x) => x.id === q.id)) continue;
    out.push({ ...q, moduleId: m.id, moduleName: m.name });
  }
  return out;
}

// ---- Recent activity (tests, shares, summaries, daily) ----
export function recentActivity(db, student, shared, summaries = [], limit = 8) {
  if (!student) return [];
  const items = [];
  (db.attempts || []).filter((a) => a.studentId === student.id).forEach((a) => items.push({
    id: `att-${a.id}`, icon: 'clipboard-check', tone: 'green',
    title: `اختبار: ${a.moduleName}`, sub: `النتيجة ${a.score20}/20 • ${a.correct}/${a.total} صحيحة`,
    at: a.createdAt, page: 'tests',
  }));
  (shared?.items || []).filter((i) => i.publisherId === student.id).forEach((i) => items.push({
    id: `shr-${i.id}`, icon: 'share', tone: 'teal',
    title: `نشرت: ${i.title}`, sub: i.kind || 'ملف / درس', at: i.createdAt, page: 'shared',
  }));
  (summaries || []).forEach((s) => items.push({
    id: `sum-${s.id}`, icon: 'notebook', tone: 'violet',
    title: `ملخص: ${s.title}`, sub: s.moduleName || s.folder || 'ملخصاتي',
    at: s.updatedAt || s.createdAt, page: 'summaries',
  }));
  return items
    .filter((i) => i.at)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, limit);
}

export function resultShareText(student, result) {
  return `نتيجتي في SEGC: ${result.score20}/20 في «${result.moduleName}» (${result.correct}/${result.total} إجابة صحيحة). جرّب بنفسك: https://is.gd/segcomarapp`;
}
