// Coins v3.4 tests: rates, idempotency, anti-farm caps, badge shop,
// migration, leaderboard with cloud badges.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
const {
  COIN_RULES, BADGE_SHOP, loadCoins, awardPostCoins, awardCommentCoins,
  awardLikeCoins, awardCorrectAnswers, migratePointsToCoins,
  buildCoinLeaderboard, buyBadge, equipBadge, equippedBadgeFor,
  mergeCloudCoinState, QUESTION_CORRECT_MODULE_DAILY_CAP,
} = await import('../src/coins-core.js');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails += 1; console.error('FAIL', msg); } };

ok(COIN_RULES.post === 10 && COIN_RULES.shared === 10 && COIN_RULES.comment === 1
  && COIN_RULES.like === 2 && COIN_RULES.correct === 5, 'rates 10/10/1/2/5');
ok(BADGE_SHOP.map((b) => b.price).join(',') === '100,300,700,1500,3000', 'badge prices');

// Migration once.
let r = migratePointsToCoins('omar', 120);
ok(r.gained === 120 && loadCoins('omar').balance === 120, 'migration seeds balance');
r = migratePointsToCoins('omar', 999);
ok(r.gained === 0 && loadCoins('omar').balance === 120, 'migration runs once');

// Post/shared +10, comment +1, like +2 — all one balance, idempotent.
ok(awardPostCoins('omar', 'post', 'p1', 'سؤال').gained === 10, 'post +10');
ok(awardPostCoins('omar', 'post', 'p1', 'سؤال').gained === 0, 'post duplicate pays 0');
ok(awardPostCoins('omar', 'shared', 's1', 'ملخص').gained === 10, 'shared +10');
ok(awardCommentCoins('omar', 'post', 'c1').gained === 1, 'comment +1');
ok(awardCommentCoins('omar', 'post', 'c1').gained === 0, 'comment duplicate pays 0');
ok(awardLikeCoins('omar', 'post', 'p9').gained === 2, 'like +2');
ok(awardLikeCoins('omar', 'post', 'p9').gained === 0, 're-like pays 0');
ok(awardLikeCoins('omar', 'post', 'mine', { own: true }).gained === 0, 'own like pays 0');
ok(loadCoins('omar').balance === 143, `one balance accumulates (got ${loadCoins('omar').balance})`);

// Comment/like daily caps.
for (let i = 0; i < 25; i += 1) awardCommentCoins('capper', 'post', `cc${i}`);
ok(loadCoins('capper').balance === 20, 'comment cap 20/day');
for (let i = 0; i < 25; i += 1) awardLikeCoins('capper', 'post', `lp${i}`);
ok(loadCoins('capper').balance === 60, 'like cap 20 paid/day = +40');

// Correct answers +5 each; wrong pays 0; same question same day pays once.
const qs = [
  { id: 'q1', moduleId: 'm1', correctIndex: 0 },
  { id: 'q2', moduleId: 'm1', correctIndex: 1 },
  { id: 'q3', moduleId: 'm1', correctIndex: 2 },
];
r = awardCorrectAnswers('omar', qs, { q1: 0, q2: 1, q3: 0 }, 'اختبار');
ok(r.gained === 10 && r.correctCount === 2, `2 correct = 10 coins (got ${r.gained})`);
r = awardCorrectAnswers('omar', qs, { q1: 0, q2: 1, q3: 2 }, 'اختبار');
ok(r.gained === 5 && r.repeats === 2, 'repeat questions capped same day');
r = awardCorrectAnswers('omar', qs, { q1: 0 }, 'اختبار', new Date(Date.now() + 86400000));
ok(r.gained === 5, 'same question earns again next day');

// Per-module daily cap: 20 correct = 100 coins.
const many = Array.from({ length: 30 }, (_, i) => ({ id: `x${i}`, moduleId: 'mx', correctIndex: 0 }));
const answers = Object.fromEntries(many.map((q) => [q.id, 0]));
r = awardCorrectAnswers('sara', many, answers, 'اختبار');
ok(r.correctCount === QUESTION_CORRECT_MODULE_DAILY_CAP && r.gained === 100,
  `module cap 20 correct = 100 coins (got ${r.gained})`);

// Badge shop: insufficient, buy deducts + equips, re-buy free, equip switch.
r = buyBadge('sara', 'silver');
ok(!r.ok && r.reason === 'insufficient' && r.missing === 200, 'insufficient coins blocked');
r = buyBadge('sara', 'bronze');
ok(r.ok && loadCoins('sara').balance === 0, 'buy bronze deducts 100');
ok(equippedBadgeFor('sara')?.id === 'bronze', 'bought badge equipped beside account');
ok(loadCoins('sara').history[0].amount === -100, 'purchase in history as -100');
r = buyBadge('sara', 'bronze');
ok(r.ok && r.already && loadCoins('sara').balance === 0, 'owned badge re-equips free');
ok(equipBadge('sara', 'gold').ok === false, 'cannot equip unowned badge');
ok(equipBadge('sara', null).ok && equippedBadgeFor('sara') === null, 'hide badge');
ok(equipBadge('sara', 'bronze').ok && equippedBadgeFor('sara')?.id === 'bronze', 're-equip owned');

// Cloud merge: owned union, equipped adopted, spent coins not resurrected.
mergeCloudCoinState('sara', { coins: 5000, ownedBadges: ['gold'], equippedBadge: 'gold' });
ok(loadCoins('sara').ownedBadges.includes('gold'), 'cloud owned badge merged');
ok(loadCoins('sara').balance === 0, 'cloud balance does not resurrect spent coins');
mergeCloudCoinState('newdev', { coins: 250, ownedBadges: ['bronze'], equippedBadge: 'bronze' });
ok(loadCoins('newdev').balance === 250 && equippedBadgeFor('newdev')?.id === 'bronze',
  'fresh device adopts cloud balance + badge');

// Leaderboard: derived publishing, cloud balance + badge, weekly earnings.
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
  myLedger: loadCoins('omar'),
  cloudProfiles: { sara: { username: 'sara', name: 'سارة', coins: 55, equippedBadge: 'bronze' } },
  period: 'all', now,
});
ok(rows[0].username === 'omar' && rows[0].isMe, 'me first by local balance');
ok(rows.find((x) => x.username === 'sara').coins === 55, 'cloud balance merges (max)');
ok(rows.find((x) => x.username === 'sara').badge?.id === 'bronze', 'cloud badge on leaderboard');
rows = buildCoinLeaderboard({
  shared, postsData, student: { username: 'omar', name: 'عمر' },
  myLedger: loadCoins('omar'), period: 'week', now,
});
ok(rows.find((x) => x.username === 'sara').coins === 10, 'weekly excludes old share');
ok(rows.find((x) => x.username === 'omar').coins >= 38, 'weekly mine = all earnings together');

console.log(fails ? `${fails} FAILURES` : 'ALL COIN TESTS OK');
process.exit(fails ? 1 : 0);
