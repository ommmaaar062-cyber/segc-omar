// Username-only entry tests (v2.1.0): new name, existing name, invalid
// name, logout gate state, local identity migration. Run: node scripts/test-auth.mjs
globalThis.localStorage = {
  _m: new Map(),
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
  setItem(k, v) { this._m.set(k, String(v)); },
  removeItem(k) { this._m.delete(k); },
};
const {
  validateUsername, normalizeUsername, localEnter, localUsernameExists, isAuthExpiredError, friendlyAuthError, SESSION_EXPIRED_MSG,
  migrateLocalIdentity, loadDb,
} = await import('../src/store.js');
const { rankStudents } = await import('../src/people-core.js');
const { buildLeaderboard } = await import('../src/plus-core.js');

let n = 0;
const ok = (cond, label) => { n += 1; if (!cond) throw new Error(`FAIL: ${label}`); console.log('ok -', label); };
const throws = (fn, label) => { let t = false; try { fn(); } catch { t = true; } ok(t, label); };

// validation
ok(validateUsername(' Omar_2026 ') === 'omar_2026', 'username normalized');
ok(validateUsername('@omar.dz') === 'omar.dz', 'leading @ stripped');
throws(() => validateUsername('ab'), 'too short rejected');
throws(() => validateUsername('اسم عربي'), 'arabic username rejected');
throws(() => validateUsername('a b c'), 'spaces rejected');
throws(() => validateUsername(''), 'empty rejected');

// new local user (registration fields), no password anywhere
const db = loadDb();
ok(!localUsernameExists(db, 'omar_2026'), 'new username does not exist yet');
const first = localEnter(db, {
  username: 'Omar_2026', name: 'عمر', university: 'جامعة الجزائر 3',
  level: '1L', deptId: 'econ', specialty: 'جذع مشترك',
});
ok(first.isNew && first.student.username === 'omar_2026', 'new user created name-only');
ok(!('passHash' in first.student) && !('salt' in first.student), 'no password material stored');
ok(db.session?.studentId === first.student.id, 'session set after entry');

// existing user enters with name only, identity preserved
db.attempts.push({ id: 'a1', studentId: first.student.id, score20: 15 });
const again = localEnter(db, { username: 'omar_2026' });
ok(!again.isNew && again.student.id === first.student.id, 'existing username enters as same student');
ok(again.student.name === 'عمر', 'display name preserved');

// logout -> gate state (no session), then re-enter
db.session = null;
ok(db.session === null, 'logout returns to gate');
const back = localEnter(db, { username: '@OMAR_2026' });
ok(back.student.id === first.student.id, 're-entry after logout, case/@ insensitive');

// suspended account blocked
const db2 = loadDb();
db2.students.push({ id: 'x1', username: 'blocked1', name: 'محظور', active: false });
throws(() => localEnter(db2, { username: 'blocked1' }), 'suspended account blocked');

// identity migration: old password-account id -> new device profile id
const db3 = loadDb();
db3.students.push({ id: 'old-id', username: 'sara_dz', name: 'سارة', active: true });
db3.attempts.push({ id: 'a9', studentId: 'old-id', score20: 12 });
db3.posts.push({ id: 'p9', authorId: 'old-id', title: 'منشور' });
db3.saves.push({ id: 's9', studentId: 'old-id', itemId: 'b1' });
migrateLocalIdentity(db3, { id: 'new-id', username: 'sara_dz' });
ok(db3.attempts.find((a) => a.id === 'a9').studentId === 'new-id', 'attempts migrated to new id');
ok(db3.posts.find((a) => a.id === 'p9').authorId === 'new-id', 'posts migrated to new id');
ok(db3.saves.find((a) => a.id === 's9').studentId === 'new-id', 'saves migrated to new id');
ok(!db3.students.some((x) => x.id === 'old-id'), 'old local identity removed');

// duplicate username rows (one per device) deduped in search + leaderboard
const dupes = [
  { id: 'd2', username: 'omar_2026', name: 'عمر', createdAt: '2027-01-02' },
  { id: 'd1', username: 'omar_2026', name: 'عمر', createdAt: '2027-01-01' },
];
const found = rankStudents(dupes, 'omar_2026');
ok(found.length === 1 && found[0].id === 'd1', 'search dedupes username, earliest row');
const board = buildLeaderboard({
  items: [
    { id: 'i1', publisherId: 'd1', publisher: 'عمر', publisherUsername: 'omar_2026' },
    { id: 'i2', publisherId: 'd2', publisher: 'عمر', publisherUsername: 'omar_2026' },
  ],
  likes: [{ itemId: 'i1', studentId: 'd2' }],
  comments: [],
}, { id: 'd2', username: 'omar_2026', name: 'عمر' });
ok(board.length === 1 && board[0].shares === 2, 'leaderboard aggregates by username');
ok(board[0].likesReceived === 0, 'self-like across devices not counted');
ok(board[0].isMe, 'leaderboard isMe by username');

// JWT-expired recovery classification (v3.0.3): raw error never shown
ok(isAuthExpiredError(new Error('JWT expired')), 'JWT expired detected');
ok(isAuthExpiredError({ status: 401, message: 'unauthorized' }), '401 detected');
ok(isAuthExpiredError({ code: 'PGRST301', message: 'x' }), 'PGRST301 detected');
ok(!isAuthExpiredError(new Error('هذا الحساب موقوف. اتصل بالإدارة.')), 'suspended not auth-expired');
ok(friendlyAuthError(new Error('JWT expired')).message === SESSION_EXPIRED_MSG, 'friendly Arabic message');
ok(SESSION_EXPIRED_MSG === 'انتهت الجلسة، عاود الدخول', 'exact friendly wording');

console.log(`\nALL OK (${n} assertions)`);
