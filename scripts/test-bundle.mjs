// Logic tests for SEGC v1.5 bundle core. Run: node scripts/test-bundle.mjs
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const assert = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exit(1); } console.log('ok -', msg); };

const { buildCatalog, generateQuestions, LEVELS } = await import('../src/catalog.js');
const core = await import('../src/bundle-core.js');
const modules = buildCatalog();
const student = { id: 's1', username: 'omar', name: 'Omar', level: '1L', deptId: 'econ', specialty: 'جذع مشترك' };
const questionsOf = (m) => generateQuestions(m, 50);

// Mock exam scoring + chapter breakdown
const mod = modules[0];
const bank = questionsOf(mod);
assert(bank.length === 50, 'module bank has 50 questions');
const allRight = Object.fromEntries(bank.map((q) => [q.id, q.correctIndex]));
const perfect = core.scoreQuestions(bank, allRight);
assert(perfect.correct === 50 && perfect.score20 === 20 && perfect.wrong.length === 0, 'perfect mock score 20/20');
assert(perfect.chapters.length === 5 && perfect.chapters.every((c) => c.pct === 100), 'chapter breakdown 5 chapters at 100%');
const half = core.scoreQuestions(bank, Object.fromEntries(bank.slice(0, 25).map((q) => [q.id, q.correctIndex])));
assert(half.correct === 25 && half.score20 === 10 && half.wrong.length === 25, 'half mock score 10/20, 25 wrong');

// 7-day plan
const today = new Date('2026-12-31T10:00:00');
const mods = core.studentModules(modules, student).slice(0, 3);
const plan = core.generateSevenDayPlan({ examDate: '2027-01-10', modules: mods, today });
assert(plan.days.length === 7, 'plan has 7 days');
assert(plan.days[6].date === '2027-01-09', 'plan ends day before exam');
assert(plan.days[0].date === '2027-01-03', 'plan starts 7 days before exam');
assert(plan.days.every((d) => d.tasks.length >= 3), 'each day has a task per module');
assert(plan.days.some((d) => d.tasks.some((t) => t.kind === 'mock-exam')), 'plan includes mock exam task');
assert(plan.days[6].kind === 'final', 'last day is final review');
const short = core.generateSevenDayPlan({ examDate: '2027-01-03', modules: mods, today });
assert(short.days.length === 3 && short.days[2].date === '2027-01-02', 'short plan shrinks to remaining days');
const prog = core.sevenDayProgress(plan, { [plan.days[0].tasks[0].id]: true });
assert(prog.finished === 1 && prog.total > 20, 'plan progress counts done tasks');

// Daily question: deterministic, once a day, streak + points
const dq1 = core.dailyQuestionOf(modules, questionsOf, student, '2026-12-31');
const dq2 = core.dailyQuestionOf(modules, questionsOf, student, '2026-12-31');
assert(dq1 && dq1.id === dq2.id && dq1.options.length === 4, 'daily question deterministic with 4 options');
const a1 = core.answerDailyQuestion('omar', true, '2026-12-31');
assert(a1.gained === 10 && a1.streak === 1 && a1.points === 10, 'daily correct +10 points, streak 1');
const a2 = core.answerDailyQuestion('omar', true, '2026-12-31');
assert(a2.already && a2.gained === 0 && a2.points === 10, 'daily answer once per day');
const a3 = core.answerDailyQuestion('omar', false, '2027-01-01');
assert(a3.streak === 2 && a3.gained === 2 && a3.points === 12, 'daily streak continues, wrong +2');

// Challenge link encode/decode + seeded questions
const payload = { moduleId: mod.id, moduleName: mod.name, seed: 'abc123', by: 'Omar', byUsername: 'omar', score: 7 };
const code = core.encodeChallenge(payload);
const decoded = core.decodeChallenge(code);
assert(decoded.moduleId === mod.id && decoded.score === 7 && decoded.byUsername === 'omar', 'challenge encode/decode roundtrip');
assert(core.decodeChallenge('not-a-code!!!') === null, 'invalid challenge code rejected');
const url = core.buildChallengeUrl('https://ommmaaar062-cyber.github.io/segc-omar/?old=1', payload);
assert(url.startsWith('https://ommmaaar062-cyber.github.io/segc-omar/?challenge='), 'challenge URL built');
const cq1 = core.challengeQuestions(bank, 'abc123').map((q) => q.id);
const cq2 = core.challengeQuestions(bank, 'abc123').map((q) => q.id);
assert(cq1.length === 10 && JSON.stringify(cq1) === JSON.stringify(cq2), 'challenge 10 seeded questions deterministic');
assert(new Set(cq1).size === 10, 'challenge questions unique');

// Progress map
const attempts = [
  { studentId: 's1', moduleId: mods[0].id, score20: 14 },
  { studentId: 's1', moduleId: mods[1].id, score20: 8 },
  { studentId: 'other', moduleId: mods[2].id, score20: 20 },
];
const map = core.progressMap(modules, attempts, student, LEVELS);
assert(map.length === 5 && map[0].levelId === '1L' && map[4].levelId === 'M2', 'progress map 5 stations 1L..M2');
assert(map[0].state === 'current' && map[1].state === 'next', 'current station is student level');
assert(map[0].passedModules === 1 && map[0].attemptedModules === 2 && map[0].tests === 2, 'passed >=10/20 counted, other student ignored');

// Weekly goals + chest claim once
const week = core.weekStartKey(new Date('2026-12-31T10:00:00')); // Thursday
assert(week === '2026-12-28', 'week starts Monday');
const db = { attempts: [0, 1, 2].map((i) => ({ studentId: 's1', createdAt: '2026-12-30T10:00:00' })) };
const stats = core.weeklyStats({
  db, student,
  shared: { items: [{ publisherId: 's1', createdAt: '2026-12-29T10:00:00' }] },
  postsData: { posts: [{ authorId: 's1', createdAt: '2026-12-31T09:00:00' }] },
  dailyQ: { history: { '2026-12-28': 1, '2026-12-29': 0, '2026-12-31': 1 } },
}, week);
assert(stats.allDone && stats.goals.every((g) => g.done), 'weekly goals all done');
const claim1 = core.claimChest('omar', week);
assert(claim1.claimed && claim1.gained === 50 && claim1.total === 50, 'chest claim +50');
const claim2 = core.claimChest('omar', week);
assert(!claim2.claimed && claim2.total === 50, 'chest claim once per week');

// Quote of day deterministic
const q1 = core.quoteOfDay('2026-12-31');
const q2 = core.quoteOfDay('2026-12-31');
assert(q1.text === q2.text && q1.text.length > 5 && core.QUOTES.length >= 30, 'hikma of day deterministic');

// Suggestions sort by votes
const posts = [
  { id: 'p1', kind: 'اقتراح', title: 'A', createdAt: '2026-12-30' },
  { id: 'p2', kind: 'اقتراح', title: 'B', createdAt: '2026-12-31' },
  { id: 'p3', kind: 'سؤال', title: 'C', createdAt: '2026-12-31' },
];
const likes = [
  { postId: 'p2', studentId: 'x' }, { postId: 'p2', studentId: 'y' }, { postId: 'p1', studentId: 'x' },
];
const sorted = core.sortSuggestions(posts, likes);
assert(sorted.length === 2 && sorted[0].id === 'p2' && sorted[0].votes === 2, 'suggestions sorted by votes, non-suggestions excluded');

// Holiday persistence
core.saveHoliday('omar', { date: '2027-01-15', label: 'عطلة الشتاء' });
assert(core.loadHoliday('omar').date === '2027-01-15', 'holiday saved per user');
assert(core.daysUntilDate('2027-01-15', today) === 15, 'countdown days correct');

console.log('ALL BUNDLE TESTS OK');
