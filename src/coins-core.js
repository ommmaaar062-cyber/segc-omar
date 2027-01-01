// SEGC coins (v3.3.0): +10 per published post/shared item, +1 per correct
// QCM answer. Local ledger per username (works offline / before the
// optional Supabase coins column exists); balance is mirrored to
// profiles.coins when supabase/coins.sql has been run.
// Anti-farm: a question earns once per day, max 20 question-coins per
// module per day and 100 question-coins per day in total.
export const COIN_RULES = { post: 10, shared: 10, correct: 1 };
export const QUESTION_COIN_DAILY_CAP = 100;
export const QUESTION_COIN_MODULE_DAILY_CAP = 20;
const COINS_KEY = 'segc_coins_v1';

const readJson = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
};
const writeJson = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full/blocked */ }
  try { window.dispatchEvent(new CustomEvent('segc-coins')); } catch { /* node */ }
};
export const coinDayKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const emptyLedger = () => ({
  balance: 0, history: [], awarded: {}, questionDays: {}, migratedFromPoints: null,
});
export function loadCoins(username) {
  if (!username) return emptyLedger();
  const map = readJson(COINS_KEY, {});
  return { ...emptyLedger(), ...(map[String(username).toLowerCase()] || {}) };
}
function saveCoins(username, ledger) {
  if (!username) return ledger;
  const map = readJson(COINS_KEY, {});
  map[String(username).toLowerCase()] = ledger;
  writeJson(COINS_KEY, map);
  return ledger;
}
export const coinBalance = (username) => loadCoins(username).balance || 0;

// One-time migration: existing points become the starting coin balance,
// so long-time students keep their progress. Runs once per username.
export function migratePointsToCoins(username, pointsTotal) {
  const ledger = loadCoins(username);
  if (ledger.migratedFromPoints !== null && ledger.migratedFromPoints !== undefined) {
    return { ledger, gained: 0, already: true };
  }
  const gained = Math.max(0, Math.floor(pointsTotal || 0));
  ledger.migratedFromPoints = gained;
  if (gained > 0) {
    ledger.balance += gained;
    ledger.history = [{
      id: 'migration', type: 'migration', amount: gained,
      label: 'رصيد منتقل من نقاطك السابقة', at: new Date().toISOString(),
    }, ...ledger.history].slice(0, 200);
  }
  saveCoins(username, ledger);
  return { ledger, gained, already: false };
}

// Idempotent award keyed by eventId (a post/shared item can never pay twice).
export function awardCoins(username, { eventId, type, amount, label }) {
  const ledger = loadCoins(username);
  if (!username || !eventId || !(amount > 0)) return { ledger, gained: 0 };
  if (ledger.awarded[eventId]) return { ledger, gained: 0, duplicate: true };
  ledger.awarded[eventId] = 1;
  ledger.balance += amount;
  ledger.history = [{
    id: eventId, type, amount, label, at: new Date().toISOString(),
  }, ...ledger.history].slice(0, 200);
  saveCoins(username, ledger);
  return { ledger, gained: amount };
}
export const awardPostCoins = (username, kind, id, title) => awardCoins(username, {
  eventId: `${kind}:${id}`,
  type: kind === 'post' ? 'post' : 'shared',
  amount: kind === 'post' ? COIN_RULES.post : COIN_RULES.shared,
  label: kind === 'post' ? `منشور جديد: ${title || ''}`.trim() : `مشاركة منشورة: ${title || ''}`.trim(),
});

// +1 per correct answer, with same-question / per-module / per-day caps.
// questions: [{id, moduleId, moduleName, correctIndex}], answers: {id: idx}
export function awardCorrectAnswers(username, questions, answers, sourceLabel = 'اختبار', date = new Date()) {
  const ledger = loadCoins(username);
  const day = coinDayKey(date);
  const today = ledger.questionDays[day] || { ids: [], modules: {}, total: 0 };
  const seen = new Set(today.ids);
  let gained = 0; let repeats = 0; let capped = 0;
  for (const q of questions || []) {
    if (!q || answers?.[q.id] !== q.correctIndex) continue;
    if (seen.has(q.id)) { repeats += 1; continue; }
    const mod = q.moduleId || q.moduleName || 'general';
    if ((today.modules[mod] || 0) >= QUESTION_COIN_MODULE_DAILY_CAP
      || today.total >= QUESTION_COIN_DAILY_CAP) { capped += 1; continue; }
    seen.add(q.id);
    today.modules[mod] = (today.modules[mod] || 0) + 1;
    today.total += 1;
    gained += COIN_RULES.correct;
  }
  today.ids = [...seen];
  // Keep only the last 14 days of anti-farm state.
  ledger.questionDays = Object.fromEntries(
    Object.entries({ ...ledger.questionDays, [day]: today })
      .sort(([a], [b]) => a.localeCompare(b)).slice(-14),
  );
  if (gained > 0) {
    ledger.balance += gained;
    ledger.history = [{
      id: `q-${day}-${Date.now()}`, type: 'question', amount: gained,
      label: `${sourceLabel}: ${gained} إجابة صحيحة`, at: new Date(date).toISOString(),
    }, ...ledger.history].slice(0, 200);
  }
  saveCoins(username, ledger);
  return { ledger, gained, repeats, capped };
}

// Coin leaderboard from cloud-visible publishing (posts + shared items,
// 10 coins each) merged with synced profile balances when available and
// with my local ledger. Question coins of other students only appear
// once their balance is synced (profiles.coins); nothing is invented.
export function buildCoinLeaderboard({
  shared, postsData, student, myLedger, cloudCoins = {}, period = 'all', now = Date.now(),
}) {
  const since = period === 'week' ? now - 7 * 86400000 : 0;
  const people = new Map();
  const ensure = (username, name) => {
    const key = String(username || '').toLowerCase();
    if (!key) return null;
    if (!people.has(key)) {
      people.set(key, {
        username, name: name || username, posts: 0, shares: 0, coins: 0,
        avatar: (name || username || '؟').slice(0, 1),
      });
    }
    const p = people.get(key);
    if (name && (p.name === p.username)) p.name = name;
    p.avatar = (p.name || '؟').slice(0, 1);
    return p;
  };
  for (const p of postsData?.posts || []) {
    if (since && new Date(p.createdAt || 0).getTime() < since) continue;
    const person = ensure(p.authorUsername, p.author);
    if (person) { person.posts += 1; person.coins += COIN_RULES.post; }
  }
  for (const i of shared?.items || []) {
    if (since && new Date(i.createdAt || 0).getTime() < since) continue;
    const person = ensure(i.publisherUsername, i.publisher);
    if (person) { person.shares += 1; person.coins += COIN_RULES.shared; }
  }
  if (student?.username) ensure(student.username, student.name);
  const myKey = String(student?.username || '').toLowerCase();
  for (const [key, person] of people) {
    if (period === 'all' && cloudCoins[key] > person.coins) person.coins = cloudCoins[key];
    person.isMe = key === myKey;
  }
  const me = people.get(myKey);
  if (me && myLedger) {
    if (period === 'all') {
      // Local balance includes migrated points + question coins; take the
      // higher of derived/synced/local so nothing is double-counted.
      me.coins = Math.max(me.coins, myLedger.balance || 0);
    } else {
      const questionCoins = (myLedger.history || [])
        .filter((h) => h.type === 'question' && new Date(h.at).getTime() >= since)
        .reduce((a, h) => a + h.amount, 0);
      me.coins += questionCoins;
      me.questionCoins = questionCoins;
    }
  }
  const rows = [...people.values()]
    .sort((a, b) => b.coins - a.coins || (b.posts + b.shares) - (a.posts + a.shares));
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
