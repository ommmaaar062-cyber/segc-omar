// Student search core (no JSX): username/name normalization, ranking,
// public-profile shaping and activity-points estimate.
// Privacy: only public fields already shown in the app are ever kept here —
// never email / synthetic email / password data.
import { normalizeAr, POINT_RULES } from './plus-core.js';

export const stripAt = (q) => String(q || '').trim().replace(/^@+/, '').trim();
export const normalizeUsernameQuery = (q) => stripAt(q).toLowerCase().replace(/\s+/g, '');

// Map a Supabase profiles row (or local student) to the public shape.
// Deliberately drops email and any credential fields.
export function publicStudent(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: String(row.username || '').toLowerCase(),
    name: row.name || row.username || 'طالب',
    university: row.university || '',
    level: row.level || '',
    deptId: row.dept_id || row.deptId || '',
    specialty: row.specialty || '',
    role: row.role || 'student',
    active: row.active !== false,
    createdAt: row.created_at || row.createdAt || '',
  };
}

const DEPT_ALIASES = {
  economics: 'econ', commerce: 'comm', commercial: 'comm',
  accounting: 'acct', finance: 'acct', management: 'mgmt',
};
export const deptIdOf = (id) => DEPT_ALIASES[id] || id || '';

// Rank students for a query: exact @username first, then username prefix,
// username contains, then Arabic-normalized display-name matches
// (exact, starts-with, contains). Case-insensitive, leading @ optional.
export function rankStudents(students, query, limit = 30) {
  const raw = stripAt(query);
  if (!raw) return [];
  const uq = normalizeUsernameQuery(query);
  const nq = normalizeAr(raw);
  const scored = [];
  const seenUsernames = new Set();
  const ordered = [...(students || [])].sort((a, b) =>
    String(a?.createdAt || '').localeCompare(String(b?.createdAt || '')));
  for (const s of ordered) {
    const uname = String(s?.username || '').toLowerCase();
    if (uname && seenUsernames.has(uname)) continue;
    if (uname) seenUsernames.add(uname);
    if (!s || s.active === false) continue;
    const username = String(s.username || '').toLowerCase();
    const name = normalizeAr(s.name || '');
    let score = -1;
    if (uq && username === uq) score = 0;
    else if (uq && username.startsWith(uq)) score = 1;
    else if (uq && username.includes(uq)) score = 2;
    else if (nq && name === nq) score = 3;
    else if (nq && name.startsWith(nq)) score = 4;
    else if (nq && name.includes(nq)) score = 5;
    else if (nq && normalizeAr(s.specialty || '').includes(nq)) score = 6;
    if (score >= 0) scored.push({ student: s, score });
  }
  return scored
    .sort((a, b) => a.score - b.score
      || String(a.student.name).localeCompare(String(b.student.name), 'ar'))
    .slice(0, limit)
    .map((x) => x.student);
}

// Activity-points estimate for a profile (cloud-visible activity only;
// tests/summaries are device-local and intentionally excluded).
export function activityPoints({ posts = 0, shares = 0, commentsMade = 0, likesReceived = 0, commentsReceived = 0 } = {}) {
  return posts * POINT_RULES.post
    + shares * POINT_RULES.share
    + commentsMade * POINT_RULES.commentMade
    + likesReceived * POINT_RULES.likeReceived
    + commentsReceived * POINT_RULES.commentReceived;
}
