// SEGC v2.0 catalog structure + migration tests.
import { buildCatalog, DEPARTMENTS, SPECIALTIES_COUNT } from '../src/catalog.js';
import { buildMigrationMap, migrateLocalStorage } from '../src/catalog-migration.js';

let fail = 0;
const check = (name, cond) => { console.log(`${cond ? 'OK' : 'FAIL'} ${name}`); if (!cond) fail++; };
const mods = buildCatalog();
check('total 1443', mods.length === 1443);
check('unique ids', new Set(mods.map((m) => m.id)).size === mods.length);
check('37 specialties', SPECIALTIES_COUNT === 37);
check('common first', DEPARTMENTS[0].id === 'common');
const tronc = mods.filter((m) => m.deptId === 'common');
check('tronc 21 (11+10)', tronc.length === 21
  && tronc.filter((m) => m.semester === 'S1').length === 11
  && tronc.filter((m) => m.semester === 'S2').length === 10);
check('v3.1 modules official', tronc.some(m=>m.name==='تاريخ وقائع الجزائر'&&m.semester==='S1'&&m.isNew) && tronc.some(m=>m.name==='أساسيات بايثون 1'&&m.semester==='S1'&&m.isNew) && tronc.some(m=>m.name==='بايثون 2'&&m.semester==='S2'&&m.isNew));
check('no macro in L1', !tronc.some((m) => /اقتصاد كلي/.test(m.name)));
for (const d of ['econ', 'comm', 'acct', 'mgmt']) {
  const l2 = mods.filter((m) => m.level === '2L' && m.deptId === d);
  check(`L2 ${d} count`, l2.length === (['econ', 'comm'].includes(d) ? 17 : 16));
  check(`L2 ${d} رياضيات مالية S4 جديد`, l2.some((m) => m.name === 'رياضيات مالية' && m.semester === 'S4' && m.isNew));
  check(`L2 ${d} macro S3/S4`, l2.some((m) => m.name === 'اقتصاد كلي 01' && m.semester === 'S3')
    && l2.some((m) => m.name === 'اقتصاد كلي 02' && m.semester === 'S4'));
}
// 6 per semester for every specialty/level, no dup names inside a specialty.
const specs = new Map();
for (const m of mods.filter((x) => ['3L', 'M1', 'M2'].includes(x.level) && !x.isNew)) {
  const k = `${m.deptId}|${m.specialty}`;
  if (!specs.has(k)) specs.set(k, []);
  specs.get(k).push(m);
}
check('37 specialty groups', specs.size === 37);
for (const [k, list] of specs) {
  if (list.length !== 36) check(`${k} 36`, false);
  if (new Set(list.map((m) => m.name)).size !== 36) check(`${k} unique names`, false);
  for (const level of ['3L', 'M1', 'M2']) {
    const sems = {};
    list.filter((m) => m.level === level).forEach((m) => { sems[m.semester] = (sems[m.semester] || 0) + 1; });
    if (Object.values(sems).some((n) => n !== 6) || Object.keys(sems).length !== 2) check(`${k} ${level} 6/sem`, false);
  }
  const s4 = list.filter((m) => m.level === 'M2' && m.semester === 'S4').map((m) => m.name);
  if (!s4.some((n) => n.includes('حلقة بحث')) || !s4.some((n) => n.includes('تربص'))
    || !s4.some((n) => n.includes('مذكرة التخرج'))) check(`${k} M2S4 حلقة+تربص+مذكرة`, false);
}
check('no template مدخل إلى in master', !mods.some((m) => ['M1', 'M2'].includes(m.level) && m.name.startsWith('مدخل إلى')));
check('no متقدم/معمق suffix', !mods.some((m) => /— (متقدم|معمق)$/.test(m.name)));
check('24 new-track modules 6/dept', mods.filter((m) => m.isNew && m.specialty === 'مقاييس جديدة').length === 24
  && ['econ', 'comm', 'acct', 'mgmt'].every((d) => mods.filter((m) => m.isNew && m.specialty === 'مقاييس جديدة' && m.deptId === d).length === 6));
check('رياضيات مالية L2 in all 4 branches', ['econ', 'comm', 'acct', 'mgmt'].every((d) =>
  mods.filter((m) => m.level === '2L' && m.deptId === d && m.name === 'رياضيات مالية').length === 1));
// Migration: all 786 old ids mapped to existing new ids.
const map = buildMigrationMap(mods);
const newIds = new Set(mods.map((m) => m.id));
check('migration map 786', Object.keys(map).length === 786);
check('migration targets exist', Object.values(map).every((id) => newIds.has(id)));
// localStorage migration with fake storage.
const store = new Map();
const fake = {
  get length() { return store.size; },
  key: (i) => [...store.keys()][i],
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
const oldTronc = Object.keys(map).find((id) => id.startsWith('1L-econ-'));
fake.setItem('segc_db_v1', JSON.stringify({
  attempts: [{ moduleId: oldTronc, moduleName: 'x' }],
  students: [{ specialty: 'مالية التجارة الدولية' }],
}));
const r1 = migrateLocalStorage(fake);
const db = JSON.parse(fake.getItem('segc_db_v1'));
check('migration ran', r1.migrated === true);
check('attempt migrated to common', db.attempts[0].moduleId === map[oldTronc] && db.attempts[0].moduleId.includes('-common-'));
check('specialty renamed', db.students[0].specialty === 'التمويل التجاري الدولي');
check('backup saved', Boolean(fake.getItem('segc_backup_pre_v2')));
check('migration once only', migrateLocalStorage(fake).migrated === false);
console.log(fail ? `CATALOG TESTS FAILED ${fail}` : 'CATALOG TESTS ALL OK');
process.exit(fail ? 1 : 0);
