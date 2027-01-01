// SEGC coins (v3.4.0): one balance for everything — post/shared +10,
// comment +1, like +2, correct QCM answer +5. Coins buy profile badges
// (وسام) shown beside the account. Local ledger per username (works
// offline / before the optional Supabase columns exist); balance and
// badge state mirror to profiles when supabase/coins.sql has been run.
// Anti-farm: a question earns once per day (max 20 correct/module/day =
// 100 coins, max 100 correct/day = 500 coins); comments cap 20/day;
// a like pays once per item ever, max 20 paid likes/day, never on own
// content.
export const COIN_RULES = { post: 10, shared: 10, comment: 1, like: 2, correct: 5 };
export const QUESTION_COIN_DAILY_CAP = 500;
export const QUESTION_COIN_MODULE_DAILY_CAP = 100;
export const QUESTION_CORRECT_DAILY_CAP = 100;
export const QUESTION_CORRECT_MODULE_DAILY_CAP = 20;
export const COMMENT_COIN_DAILY_CAP = 20;
export const LIKE_COIN_DAILY_CAP = 20;
export const BADGE_SHOP = [
  { id: 'bronze', label: 'وسام برونزي', price: 100, icon: 'medal', tone: 'amber', desc: 'بداية المشوار نحو القمة' },
  { id: 'silver', label: 'وسام فضي', price: 300, icon: 'medal', tone: 'sky', desc: 'طالب نشيط ومتفاعل' },
  { id: 'gold', label: 'وسام ذهبي', price: 700, icon: 'trophy', tone: 'gold', desc: 'من نجوم SEGC' },
  { id: 'diamond', label: 'وسام ماسي', price: 1500, icon: 'award', tone: 'violet', desc: 'تميّز نادر بين الطلبة' },
  { id: 'legend', label: 'وسام الأسطورة', price: 3000, icon: 'crown', tone: 'rose', desc: 'أعلى وسام في المنصة' },
];
export const badgeById = (id) => BADGE_SHOP.find((b) => b.id === id) || null;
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
  balance: 0, history: [], awarded: {}, questionDays: {}, activityDays: {}, migratedFromPoints: null, ownedBadges: [], equippedBadge: null,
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

// Daily-capped social awards (comment +1, like +2). Idempotent per item.
function awardSocialCoins(username, { kind, itemId, amount, cap, label, date = new Date() }) {
  const ledger = loadCoins(username);
  const eventId = `${kind}:${itemId}`;
  if (!username || !itemId) return { ledger, gained: 0 };
  if (ledger.awarded[eventId]) return { ledger, gained: 0, duplicate: true };
  const day = coinDayKey(date);
  const today = { comment: 0, like: 0, ...(ledger.activityDays?.[day] || {}) };
  if ((today[kind] || 0) >= cap) return { ledger, gained: 0, capped: true };
  today[kind] = (today[kind] || 0) + 1;
  ledger.activityDays = Object.fromEntries(
    Object.entries({ ...(ledger.activityDays || {}), [day]: today })
      .sort(([a], [b]) => a.localeCompare(b)).slice(-14),
  );
  ledger.awarded[eventId] = 1;
  ledger.balance += amount;
  ledger.history = [{
    id: eventId, type: kind, amount, label, at: new Date(date).toISOString(),
  }, ...ledger.history].slice(0, 200);
  saveCoins(username, ledger);
  return { ledger, gained: amount };
}
export const awardCommentCoins = (username, kind, commentId, date) => awardSocialCoins(username, {
  kind: 'comment', itemId: `${kind}:${commentId}`, amount: COIN_RULES.comment,
  cap: COMMENT_COIN_DAILY_CAP, label: 'تعليق جديد', date,
});
export const awardLikeCoins = (username, kind, itemId, { own = false, date } = {}) => {
  if (own) return { ledger: loadCoins(username), gained: 0, own: true };
  return awardSocialCoins(username, {
    kind: 'like', itemId: `${kind}:${itemId}`, amount: COIN_RULES.like,
    cap: LIKE_COIN_DAILY_CAP, label: 'إعجاب بمنشور زميل', date,
  });
};

// ---- Badge shop: spend accumulated coins on a وسام beside the account ----
export function buyBadge(username, badgeId) {
  const badge = badgeById(badgeId);
  const ledger = loadCoins(username);
  if (!username || !badge) return { ledger, ok: false, reason: 'unknown' };
  ledger.ownedBadges = ledger.ownedBadges || [];
  if (ledger.ownedBadges.includes(badgeId)) {
    ledger.equippedBadge = badgeId;
    saveCoins(username, ledger);
    return { ledger, ok: true, already: true, badge };
  }
  if ((ledger.balance || 0) < badge.price) {
    return { ledger, ok: false, reason: 'insufficient', badge, missing: badge.price - (ledger.balance || 0) };
  }
  ledger.balance -= badge.price;
  ledger.ownedBadges = [...ledger.ownedBadges, badgeId];
  ledger.equippedBadge = badgeId;
  ledger.history = [{
    id: `badge:${badgeId}:${Date.now()}`, type: 'badge-purchase', amount: -badge.price,
    label: `شراء ${badge.label}`, at: new Date().toISOString(),
  }, ...ledger.history].slice(0, 200);
  saveCoins(username, ledger);
  return { ledger, ok: true, badge };
}
export function equipBadge(username, badgeId) {
  const ledger = loadCoins(username);
  if (!username) return { ledger, ok: false };
  if (badgeId && !(ledger.ownedBadges || []).includes(badgeId)) return { ledger, ok: false, reason: 'not-owned' };
  ledger.equippedBadge = badgeId || null;
  saveCoins(username, ledger);
  return { ledger, ok: true };
}
export const equippedBadgeFor = (username) => badgeById(loadCoins(username).equippedBadge);
// Merge cloud badge state (other device) without resurrecting spent coins:
// owned badges union; equipped from cloud only when nothing equipped here;
// balance only adopted when this device has no ledger history yet.
export function mergeCloudCoinState(username, cloud) {
  if (!username || !cloud) return loadCoins(username);
  const ledger = loadCoins(username);
  const cloudOwned = (cloud.ownedBadges || []).filter((id) => badgeById(id));
  const owned = [...new Set([...(ledger.ownedBadges || []), ...cloudOwned])];
  let changed = owned.length !== (ledger.ownedBadges || []).length;
  ledger.ownedBadges = owned;
  if (!ledger.equippedBadge && cloud.equippedBadge && owned.includes(cloud.equippedBadge)) {
    ledger.equippedBadge = cloud.equippedBadge; changed = true;
  }
  if (!ledger.history.length && (cloud.coins || 0) > (ledger.balance || 0)) {
    ledger.balance = cloud.coins; changed = true;
  }
  if (changed) saveCoins(username, ledger);
  return ledger;
}

// +5 per correct answer, with same-question / per-module / per-day caps.
// questions: [{id, moduleId, moduleName, correctIndex}], answers: {id: idx}
export function awardCorrectAnswers(username, questions, answers, sourceLabel = 'اختبار', date = new Date()) {
  const ledger = loadCoins(username);
  const day = coinDayKey(date);
  const today = ledger.questionDays[day] || { ids: [], modules: {}, total: 0 };
  // v3.3 stored counts of correct answers in modules/total (1 coin each);
  // v3.4 keeps counting correct answers and pays 5 coins each.
  const seen = new Set(today.ids);
  let gained = 0; let correctCount = 0; let repeats = 0; let capped = 0;
  for (const q of questions || []) {
    if (!q || answers?.[q.id] !== q.correctIndex) continue;
    if (seen.has(q.id)) { repeats += 1; continue; }
    const mod = q.moduleId || q.moduleName || 'general';
    if ((today.modules[mod] || 0) >= QUESTION_CORRECT_MODULE_DAILY_CAP
      || today.total >= QUESTION_CORRECT_DAILY_CAP) { capped += 1; continue; }
    seen.add(q.id);
    today.modules[mod] = (today.modules[mod] || 0) + 1;
    today.total += 1;
    correctCount += 1;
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
      label: `${sourceLabel}: ${correctCount} إجابة صحيحة`, at: new Date(date).toISOString(),
    }, ...ledger.history].slice(0, 200);
  }
  saveCoins(username, ledger);
  return { ledger, gained, correctCount, repeats, capped };
}

// Coin leaderboard from cloud-visible publishing (posts + shared items,
// 10 coins each) merged with synced profile balances when available and
// with my local ledger. Question coins of other students only appear
// once their balance is synced (profiles.coins); nothing is invented.
export function buildCoinLeaderboard({
  shared, postsData, student, myLedger, cloudCoins = {}, cloudProfiles = {}, period = 'all', now = Date.now(),
}) {
  const since = period === 'week' ? now - 7 * 86400000 : 0;
  const people = new Map();
  const ensure = (username, name) => {
    const key = String(username || '').toLowerCase();
    if (!key) return null;
    if (!people.has(key)) {
      people.set(key, {
        username, name: name || username, posts: 0, shares: 0, coins: 0, badge: null,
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
    const cloud = cloudProfiles[key];
    const cloudBalance = cloud?.coins ?? cloudCoins[key];
    if (period === 'all' && cloudBalance > person.coins) person.coins = cloudBalance;
    person.badge = badgeById(cloud?.equippedBadge);
    person.isMe = key === myKey;
  }
  // Cloud-only students (coins/badges but no visible post) still rank.
  if (period === 'all') {
    for (const [key, cloud] of Object.entries(cloudProfiles)) {
      if (people.has(key) || !(cloud?.coins > 0)) continue;
      const person = ensure(cloud.username || key, cloud.name);
      if (person) { person.coins = cloud.coins; person.badge = badgeById(cloud.equippedBadge); person.isMe = key === myKey; }
    }
  }
  const me = people.get(myKey);
  if (me && myLedger) {
    if (period === 'all') {
      // Local balance includes migrated points + question coins; take the
      // higher of derived/synced/local so nothing is double-counted.
      me.coins = Math.max(me.coins, myLedger.balance || 0);
    } else {
      // Weekly earnings from my full history (post/comment/like/question),
      // never below the derived publishing coins.
      const earned = (myLedger.history || [])
        .filter((h) => h.amount > 0 && new Date(h.at).getTime() >= since)
        .reduce((a, h) => a + h.amount, 0);
      me.coins = Math.max(me.coins, earned);
    }
    me.badge = badgeById(myLedger.equippedBadge) || me.badge;
  }
  const rows = [...people.values()]
    .sort((a, b) => b.coins - a.coins || (b.posts + b.shares) - (a.posts + a.shares));
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
