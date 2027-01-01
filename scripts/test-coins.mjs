// Coins tests: rules, idempotency, anti-farm caps, migration, leaderboard.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
const {
  COIN_RULES, loadCoins, awardPostCoins, awardCorrectAnswers,
  migratePointsToCoins, buildCoinLeaderboard,
  QUESTION_COIN_MODULE_DAILY_CAP,
} = await import('../src/coins-core.js');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails += 1; console.error('FAIL', msg); } };

ok(COIN_RULES.post === 10 && COIN_RULES.shared === 10 && COIN_RULES.correct === 1, 'rules 10/10/1');

// Migration once.
let r = migratePointsToCoins('omar', 120);
ok(r.gained === 120 && loadCoins('omar').balance === 120, 'migration seeds balance');
r = migratePointsToCoins('omar', 999);
ok(r.gained === 0 && loadCoins('omar').balance === 120, 'migration runs once');

// Post/shared +10, idempotent.
ok(awardPostCoins('omar', 'post', 'p1', 'سؤال').gained === 10, 'post +10');
ok(awardPostCoins('omar', 'post', 'p1', 'سؤال').gained === 0, 'post duplicate pays 0');
ok(awardPostCoins('omar', 'shared', 's1', 'ملخص').gained === 10, 'shared +10');
ok(loadCoins('omar').balance === 140, 'balance after publishing');

// Correct answers +1 each; wrong pays 0; same question same day pays once.
const qs = [
  { id: 'q1', moduleId: 'm1', correctIndex: 0 },
  { id: 'q2', moduleId: 'm1', correctIndex: 1 },
  { id: 'q3', moduleId: 'm1', correctIndex: 2 },
];
r = awardCorrectAnswers('omar', qs, { q1: 0, q2: 1, q3: 0 }, 'اختبار');
ok(r.gained === 2, `2 correct = 2 coins (got ${r.gained})`);
r = awardCorrectAnswers('omar', qs, { q1: 0, q2: 1, q3: 2 }, 'اختبار');
ok(r.gained === 1 && r.repeats === 2, 'repeat questions capped same day');
// Next day the same question can earn again.
r = awardCorrectAnswers('omar', qs, { q1: 0 }, 'اختبار', new Date(Date.now() + 86400000));
ok(r.gained === 1, 'same question earns again next day');

// Per-module daily cap.
const many = Array.from({ length: 30 }, (_, i) => ({ id: `x${i}`, moduleId: 'mx', correctIndex: 0 }));
const answers = Object.fromEntries(many.map((q) => [q.id, 0]));
r = awardCorrectAnswers('sara', many, answers, 'اختبار');
ok(r.gained === QUESTION_COIN_MODULE_DAILY_CAP, `module cap ${QUESTION_COIN_MODULE_DAILY_CAP} (got ${r.gained})`);
ok(loadCoins('sara').history[0].amount === QUESTION_COIN_MODULE_DAILY_CAP, 'history records batch');

// Leaderboard: derived publishing coins, cloud merge, my local balance, week filter.
const now = Date.now();
const shared = { items: [
  { id: 'a', publisherUsername: 'sara', publisher: 'سارة', createdAt: new Date(now).toISOString() },
  { id: 'b', publisherUsername: 'sara', publisher: 'سارة', createdAt: new Date(now - 30 * 86400000).toISOString() },
] };
const postsData = { posts: [
  { id: 'p', authorUsername: 'omar', author: 'عمر', createdAt: new Date(now).toISOString() },
] };
let rows = buildCoinLeaderboard({
  shared, postsData, student: { username: 'omar', name: 'عمر' },
  myLedger: loadCoins('omar'), cloudCoins: { sara: 55 }, period: 'all', now,
});
ok(rows[0].username === 'omar' && rows[0].isMe, 'me first by local balance');
ok(rows.find((x) => x.username === 'sara').coins === 55, 'cloud balance merges (max, no double count)');
rows = buildCoinLeaderboard({
  shared, postsData, student: { username: 'omar', name: 'عمر' },
  myLedger: loadCoins('omar'), period: 'week', now,
});
ok(rows.find((x) => x.username === 'sara').coins === 10, 'weekly excludes old share');
ok(rows.find((x) => x.username === 'omar').coins >= 12, 'weekly mine = post 10 + question coins');

console.log(fails ? `${fails} FAILURES` : 'ALL COIN TESTS OK');
process.exit(fails ? 1 : 0);
