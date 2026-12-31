// SEGC v1.5 bundle core logic (no JSX): mock exam, 7-day revision plan,
// daily question, friend challenge links, progress map, weekly reward
// chest, daily hikma, holiday countdown, student suggestions.
// Everything derives from existing data / localStorage — no schema change.

const readJson = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
};
const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full/blocked */ } };

export const dayKeyOf = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export function daysUntilDate(dateStr, today = new Date()) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const base = new Date(`${dayKeyOf(today)}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target - base) / 86400000);
}

/* ================= Seeded randomness ================= */
export function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0 || 1;
}
export function seededRand(seedStr) {
  let state = hashSeed(seedStr);
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
export function seededShuffle(arr, seedStr) {
  const rand = seededRand(seedStr);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const pickSeeded = (bank, seedStr, count) => seededShuffle(bank || [], seedStr).slice(0, count);

/* ================= Student modules ================= */
export function studentModules(modules, student) {
  if (!student) return modules || [];
  const mine = (modules || []).filter((m) => (m.deptId === student.deptId || m.deptId === 'common') && m.level === student.level
    && (m.specialty === student.specialty || m.specialty === 'جذع مشترك' || m.specialty.startsWith('مسار')));
  if (mine.length) return mine;
  const dept = (modules || []).filter((m) => (m.deptId === student.deptId || m.deptId === 'common'));
  return dept.length ? dept : (modules || []);
}

/* ================= Mock exam scoring ================= */
export function scoreQuestions(questions, answers) {
  const qs = questions || [];
  const correct = qs.filter((q) => answers?.[q.id] === q.correctIndex).length;
  const score20 = qs.length ? Math.round((correct / qs.length) * 20 * 100) / 100 : 0;
  const byChapter = new Map();
  for (const q of qs) {
    const key = q.chapter || 'عام';
    if (!byChapter.has(key)) byChapter.set(key, { chapter: key, total: 0, correct: 0 });
    const row = byChapter.get(key);
    row.total += 1;
    if (answers?.[q.id] === q.correctIndex) row.correct += 1;
  }
  const chapters = [...byChapter.values()].map((r) => ({
    ...r, pct: r.total ? Math.round((r.correct / r.total) * 100) : 0,
  }));
  const wrong = qs.filter((q) => answers?.[q.id] !== q.correctIndex);
  return { total: qs.length, correct, score20, chapters, wrong };
}
export const MOCK_EXAM = { questions: 50, minutes: 60 };

/* ================= 7-day pre-exam plan ================= */
const PLAN7_KEY = 'segc_plan7_v1';
const DAY_FOCUS = [
  { kind: 'lessons', label: 'مراجعة الدروس والملخصات الأساسية' },
  { kind: 'exercises', label: 'حل تمارين وامتحانات سابقة' },
  { kind: 'qcm', label: 'اختبار QCM وتصحيح الأخطاء' },
  { kind: 'deep', label: 'تعميق النقاط الصعبة وإعادة الأسئلة الخاطئة' },
  { kind: 'mixed', label: 'مراجعة مختلطة من كل المقاييس' },
  { kind: 'mock', label: 'امتحان محاكاة كامل بوقت حقيقي' },
  { kind: 'final', label: 'مراجعة أخيرة خفيفة وملخص سريع' },
];
// Build a day-by-day plan ending the day before the exam. If the exam is
// closer than 7 days, the plan shrinks to the remaining days (min 1 = today).
export function generateSevenDayPlan({ examDate, modules: mods, today = new Date() }) {
  const list = (mods || []).filter((m) => m && m.name);
  if (!list.length) return { days: [], examDate: examDate || '' };
  const until = examDate ? daysUntilDate(examDate, today) : 7;
  const span = Math.max(1, Math.min(7, until === null ? 7 : until));
  const days = [];
  for (let i = 0; i < span; i++) {
    const offset = span === 7 && until > 7 ? (until - 7 + i) : i;
    const date = new Date(today);
    date.setDate(date.getDate() + offset);
    const key = dayKeyOf(date);
    // Focus progresses across the plan; last day is always final review.
    const focusIdx = span === 1 ? 6 : Math.round((i / (span - 1)) * 6);
    const focus = DAY_FOCUS[focusIdx];
    const tasks = list.map((m, mi) => ({
      id: `plan7-${key}-${m.id || mi}-${focus.kind}`,
      moduleId: m.id || '', moduleName: m.name, kind: focus.kind,
      label: `${focus.label} — ${m.name}`,
    }));
    if (focus.kind === 'mock') {
      tasks.push({
        id: `plan7-${key}-mock-exam`, moduleId: list[0].id || '', moduleName: list[0].name,
        kind: 'mock-exam', label: `امتحان محاكاة 50 سؤالاً في ${list[0].name} (60 دقيقة)`,
      });
    }
    days.push({ date: key, dayNumber: i + 1, focus: focus.label, kind: focus.kind, tasks });
  }
  return { days, examDate: examDate || '' };
}
export function loadSevenDay(username) {
  const map = readJson(PLAN7_KEY, {});
  return (username && map[username]) || { examDate: '', moduleIds: [], done: {}, plan: null };
}
export function saveSevenDay(username, state) {
  if (!username) return state;
  const map = readJson(PLAN7_KEY, {});
  map[username] = state;
  writeJson(PLAN7_KEY, map);
  return state;
}
export function sevenDayProgress(plan, done) {
  const tasks = (plan?.days || []).flatMap((d) => d.tasks);
  const finished = tasks.filter((t) => done?.[t.id]).length;
  return { total: tasks.length, finished, pct: tasks.length ? Math.round((finished / tasks.length) * 100) : 0 };
}

/* ================= Daily question (سؤال اليوم) ================= */
const DAILY_Q_KEY = 'segc_daily_question_v1';
export const DAILY_Q_POINTS = { correct: 10, wrong: 2 };
export function dailyQuestionOf(modules, questionsOf, student, today = dayKeyOf()) {
  const pool = studentModules(modules, student);
  if (!pool.length) return null;
  const seed = `dailyq-${today}-${student?.deptId || ''}-${student?.specialty || ''}`;
  const mod = pickSeeded(pool, seed, 1)[0];
  const bank = questionsOf(mod) || [];
  if (!bank.length) return null;
  const q = pickSeeded(bank, `${seed}-${mod.id}`, 1)[0];
  return { ...q, moduleId: mod.id, moduleName: mod.name };
}
export function loadDailyQuestion(username) {
  const map = readJson(DAILY_Q_KEY, {});
  return (username && map[username]) || { streak: 0, bestStreak: 0, lastDay: '', points: 0, history: {} };
}
export function answerDailyQuestion(username, correct, today = dayKeyOf()) {
  const cur = loadDailyQuestion(username);
  if (cur.lastDay === today) return { ...cur, already: true, gained: 0 };
  const yesterday = dayKeyOf(new Date(Date.parse(`${today}T00:00:00`) - 86400000));
  const streak = cur.lastDay === yesterday ? (cur.streak || 0) + 1 : 1;
  const gained = correct ? DAILY_Q_POINTS.correct : DAILY_Q_POINTS.wrong;
  const next = {
    streak,
    bestStreak: Math.max(cur.bestStreak || 0, streak),
    lastDay: today,
    points: (cur.points || 0) + gained,
    history: { ...(cur.history || {}), [today]: correct ? 1 : 0 },
  };
  if (username) {
    const map = readJson(DAILY_Q_KEY, {});
    map[username] = next;
    writeJson(DAILY_Q_KEY, map);
  }
  return { ...next, already: false, gained };
}

/* ================= Friend challenge link ================= */
export const CHALLENGE_QUESTIONS = 10;
const b64urlEncode = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64urlDecode = (str) => {
  const b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};
export function encodeChallenge(payload) {
  return b64urlEncode(JSON.stringify({
    v: 1, moduleId: payload.moduleId, moduleName: payload.moduleName || '',
    seed: payload.seed, by: payload.by || '', byUsername: payload.byUsername || '',
    score: payload.score ?? null, total: payload.total || CHALLENGE_QUESTIONS,
  }));
}
export function decodeChallenge(code) {
  try {
    const data = JSON.parse(b64urlDecode(String(code || '').trim()));
    if (!data || data.v !== 1 || !data.moduleId || !data.seed) return null;
    return data;
  } catch { return null; }
}
export function challengeQuestions(bank, seed) {
  return pickSeeded(bank || [], `challenge-${seed}`, CHALLENGE_QUESTIONS);
}
export function buildChallengeUrl(baseUrl, payload) {
  const base = String(baseUrl || '').split('?')[0].split('#')[0];
  return `${base}?challenge=${encodeChallenge(payload)}`;
}
const CHALLENGE_KEY = 'segc_challenges_v1';
export function loadChallenges(username) {
  const map = readJson(CHALLENGE_KEY, {});
  return (username && Array.isArray(map[username])) ? map[username] : [];
}
export function saveChallengeResult(username, result) {
  if (!username) return loadChallenges(username);
  const map = readJson(CHALLENGE_KEY, {});
  const list = Array.isArray(map[username]) ? map[username] : [];
  map[username] = [{ ...result, at: new Date().toISOString() }, ...list].slice(0, 50);
  writeJson(CHALLENGE_KEY, map);
  return map[username];
}

/* ================= Progress map (خريطة تقدمي) ================= */
export const LEVEL_ORDER = ['1L', '2L', '3L', 'M1', 'M2'];
export function progressMap(modules, attempts, student, levels) {
  const myAttempts = (attempts || []).filter((a) => !student || a.studentId === student.id);
  const bestByModule = new Map();
  const countByModule = new Map();
  for (const a of myAttempts) {
    if (!a.moduleId) continue;
    countByModule.set(a.moduleId, (countByModule.get(a.moduleId) || 0) + 1);
    if ((bestByModule.get(a.moduleId) ?? -1) < a.score20) bestByModule.set(a.moduleId, a.score20);
  }
  const currentIdx = Math.max(0, LEVEL_ORDER.indexOf(student?.level || '1L'));
  return LEVEL_ORDER.map((levelId, idx) => {
    const levelMods = (modules || []).filter((m) => m.level === levelId
      && (!student || (m.deptId === student.deptId || m.deptId === 'common'))
      && (!student || m.specialty === student.specialty || m.specialty === 'جذع مشترك' || m.specialty.startsWith('مسار')));
    const attempted = levelMods.filter((m) => countByModule.has(m.id));
    const passed = levelMods.filter((m) => (bestByModule.get(m.id) ?? -1) >= 10);
    const levelAttempts = myAttempts.filter((a) => levelMods.some((m) => m.id === a.moduleId));
    const avg = levelAttempts.length
      ? Math.round((levelAttempts.reduce((s, a) => s + a.score20, 0) / levelAttempts.length) * 100) / 100
      : null;
    return {
      levelId,
      name: (levels || []).find((l) => l.id === levelId)?.name || levelId,
      totalModules: levelMods.length,
      attemptedModules: attempted.length,
      passedModules: passed.length,
      tests: levelAttempts.length,
      avg,
      pct: levelMods.length ? Math.round((passed.length / levelMods.length) * 100) : 0,
      state: idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : 'next',
    };
  });
}

/* ================= Weekly goals & reward chest ================= */
export const WEEKLY_GOALS = [
  { key: 'tests', label: 'أنجز 3 اختبارات', target: 3, icon: 'clipboard-check', tone: 'green' },
  { key: 'posts', label: 'انشر منشوراً واحداً', target: 1, icon: 'message-circle', tone: 'teal' },
  { key: 'shares', label: 'شارك ملفاً أو درساً', target: 1, icon: 'share', tone: 'sky' },
  { key: 'dailyQ', label: 'أجب عن سؤال اليوم 3 مرات', target: 3, icon: 'flame', tone: 'gold' },
];
export const CHEST_BONUS = 50;
export function weekStartKey(today = new Date()) {
  const d = new Date(`${dayKeyOf(today)}T00:00:00`);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - dow);
  return dayKeyOf(d);
}
const inWeek = (iso, weekStart) => {
  if (!iso) return false;
  const day = dayKeyOf(new Date(iso));
  const end = dayKeyOf(new Date(Date.parse(`${weekStart}T00:00:00`) + 7 * 86400000));
  return day >= weekStart && day < end;
};
export function weeklyStats({ db, student, shared, postsData, dailyQ }, weekStart = weekStartKey()) {
  const id = student?.id;
  const tests = (db?.attempts || []).filter((a) => a.studentId === id && inWeek(a.createdAt, weekStart)).length;
  const posts = (postsData?.posts || []).filter((p) => p.authorId === id && inWeek(p.createdAt, weekStart)).length;
  const shares = (shared?.items || []).filter((i) => i.publisherId === id && inWeek(i.createdAt, weekStart)).length;
  const history = dailyQ?.history || {};
  const dailyCount = Object.keys(history).filter((day) => inWeek(`${day}T12:00:00`, weekStart)).length;
  const counts = { tests, posts, shares, dailyQ: dailyCount };
  const goals = WEEKLY_GOALS.map((g) => ({
    ...g, count: counts[g.key] || 0, done: (counts[g.key] || 0) >= g.target,
  }));
  return { weekStart, counts, goals, allDone: goals.every((g) => g.done) };
}
const BONUS_KEY = 'segc_bonus_points_v1';
export function loadBonus(username) {
  const map = readJson(BONUS_KEY, {});
  return (username && map[username]) || { total: 0, claims: {} };
}
export function claimChest(username, weekStart = weekStartKey()) {
  const cur = loadBonus(username);
  if (!username || cur.claims?.[weekStart]) return { ...cur, claimed: false, gained: 0 };
  const next = {
    total: (cur.total || 0) + CHEST_BONUS,
    claims: { ...(cur.claims || {}), [weekStart]: CHEST_BONUS },
  };
  const map = readJson(BONUS_KEY, {});
  map[username] = next;
  writeJson(BONUS_KEY, map);
  return { ...next, claimed: true, gained: CHEST_BONUS };
}

/* ================= Daily hikma (حكمة اليوم) ================= */
export const QUOTES = [
  ['العلم في الصغر كالنقش على الحجر.', 'مثل عربي'],
  ['من جدّ وجد، ومن زرع حصد.', 'مثل عربي'],
  ['الوقت كالسيف، إن لم تقطعه قطعك.', 'حكمة عربية'],
  ['طلب العلم فريضة على كل مسلم.', 'حديث نبوي'],
  ['خير الكلام ما قلّ ودلّ.', 'حكمة عربية'],
  ['العقل السليم في الجسم السليم.', 'حكمة عربية'],
  ['لا تؤجل عمل اليوم إلى الغد.', 'حكمة عربية'],
  ['الصبر مفتاح الفرج.', 'مثل عربي'],
  ['من حفر حفرة لأخيه وقع فيها.', 'مثل عربي'],
  ['الصديق وقت الضيق.', 'مثل عربي'],
  ['العلم نور والجهل ظلام.', 'حكمة عربية'],
  ['اقرأ باسم ربك الذي خلق.', 'سورة العلق'],
  ['إن الله يحب إذا عمل أحدكم عملاً أن يتقنه.', 'حديث نبوي'],
  ['الدنيا ساعة فاجعلها طاعة.', 'حكمة عربية'],
  ['من طلب العلا سهر الليالي.', 'مثل عربي'],
  ['الحكمة ضالة المؤمن.', 'حديث نبوي'],
  ['لا يلدغ المؤمن من جحر واحد مرتين.', 'حديث نبوي'],
  ['خير جليس في الزمان كتاب.', 'المتنبي'],
  ['العلم بلا عمل كالشجر بلا ثمر.', 'حكمة عربية'],
  ['رأس الحكمة مخافة الله.', 'حكمة عربية'],
  ['من شبّ على شيء شاب عليه.', 'مثل عربي'],
  ['الاتحاد قوة والتفرق ضعف.', 'حكمة عربية'],
  ['الجار قبل الدار والرفيق قبل الطريق.', 'مثل عربي'],
  ['من كثر كلامه كثر خطؤه.', 'حكمة عربية'],
  ['القناعة كنز لا يفنى.', 'حكمة عربية'],
  ['العافية تاج على رؤوس الأصحاء.', 'حكمة عربية'],
  ['لا تنظر إلى من قال، وانظر إلى ما قال.', 'حكمة عربية'],
  ['العمل عبادة.', 'حكمة عربية'],
  ['من تعلم لغة قوم أمن مكرهم.', 'حكمة عربية'],
  ['خير الناس أنفعهم للناس.', 'حديث نبوي'],
  ['اليد العليا خير من اليد السفلى.', 'حديث نبوي'],
  ['ازرع جميلاً ولو في غير موضعه.', 'حكمة عربية'],
  ['النجاح لا يأتي إلا بالمثابرة والاجتهاد.', 'حكمة عربية'],
  ['كل يوم هو فرصة جديدة للتعلم.', 'حكمة عربية'],
  ['من راقب الناس مات هماً.', 'مثل عربي'],
  ['الابتسامة في وجه أخيك صدقة.', 'حديث نبوي'],
];
export function quoteOfDay(today = dayKeyOf()) {
  const idx = hashSeed(`hikma-${today}`) % QUOTES.length;
  const [text, source] = QUOTES[idx];
  return { text, source };
}

/* ================= Holiday countdown ================= */
const HOLIDAY_KEY = 'segc_holiday_v1';
export function loadHoliday(username) {
  const map = readJson(HOLIDAY_KEY, {});
  return (username && map[username]) || { date: '', label: 'العطلة' };
}
export function saveHoliday(username, holiday) {
  if (!username) return holiday;
  const map = readJson(HOLIDAY_KEY, {});
  map[username] = holiday;
  writeJson(HOLIDAY_KEY, map);
  return holiday;
}

/* ================= Student suggestions (صندوق الاقتراحات) ================= */
export const SUGGESTION_KIND = 'اقتراح';
export const isSuggestion = (post) => post?.kind === SUGGESTION_KIND;
export function sortSuggestions(posts, likes) {
  const votes = new Map();
  for (const l of likes || []) votes.set(l.postId, (votes.get(l.postId) || 0) + 1);
  return (posts || [])
    .filter(isSuggestion)
    .map((p) => ({ ...p, votes: votes.get(p.id) || 0 }))
    .sort((a, b) => b.votes - a.votes || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}
