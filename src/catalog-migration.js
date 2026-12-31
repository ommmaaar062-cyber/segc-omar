// SEGC v2.0 catalog migration: old module IDs (v1.x, 786 modules) -> new IDs
// (1414 modules). Runs once on first load after the update, backs up all
// segc_* localStorage first, and rewrites module IDs + renamed specialties in
// attempts/progress/favorites/summaries/planner/shared tags so no student
// progress is lost. Cloud shared_items keep their text tags and display
// gracefully (specialty names are mapped on display where shown).
import { buildCatalog, SPECIALTY_RENAMES } from './catalog.js';

const OLD_DEPTS = {"econ": [["اقتصاد نقدي وبنكي", "اقتصاد دولي", "اقتصاد كمي", "اقتصاد تطبيقي", "اقتصاد التنمية", "اقتصاد المؤسسة", "اقتصاد الطاقة", "اقتصاد مالي", "اقتصاد إسلامي", "تحليل اقتصادي واستشراف"], ["اقتصاد جزئي", "اقتصاد كلي", "الاقتصاد النقدي", "الاقتصاد الدولي", "الاقتصاد القياسي", "اقتصاد التنمية", "اقتصاد الجزائر", "اقتصاد المؤسسة", "اقتصاد الطاقة", "المالية العامة", "السياسات الاقتصادية", "النقود والبنوك", "الأسواق المالية", "المالية الدولية", "النمذجة الاقتصادية", "التحليل الاقتصادي", "الاقتصاد الرقمي", "الإحصاء التطبيقي", "الرياضيات الاقتصادية"]], "comm": [["التسويق", "التسويق الاستراتيجي", "التسويق الرقمي", "التجارة الدولية", "التجارة الإلكترونية", "مالية التجارة الدولية", "تسويق الخدمات", "التسويق السياحي والفندقي", "التوزيع واللوجستيك"], ["مبادئ التسويق", "سلوك المستهلك", "بحوث التسويق", "التسويق الاستراتيجي", "التسويق الدولي", "التسويق الرقمي", "التسويق الخدماتي", "التجارة الدولية", "تقنيات التجارة الدولية", "التجارة الإلكترونية", "إدارة المبيعات", "الاتصال التسويقي", "اللوجستيك", "إدارة العلامة التجارية", "التفاوض التجاري", "تسيير قنوات التوزيع", "إدارة المنتجات", "استراتيجيات التسويق"]], "acct": [["محاسبة ومالية", "محاسبة وتدقيق", "محاسبة وجباية", "مالية المؤسسة", "مالية وبنوك", "مالية وأسواق مالية", "محاسبة معمقة"], ["محاسبة مالية", "محاسبة تحليلية", "محاسبة التكاليف", "محاسبة الشركات", "محاسبة معمقة", "المحاسبة الدولية", "المحاسبة العمومية", "التدقيق المحاسبي", "المراجعة المحاسبية", "مراقبة التسيير", "الجباية", "مالية المؤسسة", "التحليل المالي", "الأسواق المالية", "التسيير المالي", "المعايير المحاسبية الدولية IAS/IFRS", "تقنيات التمويل", "إدارة المخاطر المالية", "الرياضيات المالية", "المحاسبة البنكية"]], "mgmt": [["إدارة الأعمال", "إدارة الموارد البشرية", "إدارة استراتيجية", "إدارة مالية", "إدارة الإنتاج", "إدارة المشاريع", "تسيير المؤسسات", "ريادة الأعمال", "إدارة الجودة", "إدارة الأعمال الرقمية", "تسيير عمومي"], ["مدخل إلى علم التسيير", "مبادئ التسيير", "نظرية المنظمة", "إدارة الموارد البشرية", "إدارة الإنتاج", "الإدارة الاستراتيجية", "إدارة المشاريع", "إدارة الجودة", "إدارة الأعمال الدولية", "المقاولاتية", "تسيير المؤسسات الصغيرة والمتوسطة", "نظم المعلومات الإدارية", "السلوك التنظيمي", "مراقبة التسيير", "إدارة الابتكار", "إدارة التغيير", "تسيير المؤسسات", "إدارة العمليات", "الاتصال الإداري"]]};
const OLD_COMMON = [
  ['مدخل إلى علم الاقتصاد','S1'],['اقتصاد جزئي 01','S1'],['رياضيات 01','S1'],['إحصاء 01','S1'],
  ['محاسبة مالية 01','S1'],['مدخل إلى علم التسيير','S1'],['مدخل إلى القانون','S1'],
  ['تاريخ الوقائع الاقتصادية','S1'],['منهجية البحث العلمي','S1'],['لغة أجنبية','S1'],
  ['اقتصاد جزئي 02','S2'],['اقتصاد كلي 01','S2'],['رياضيات 02','S2'],['إحصاء 02','S2'],
  ['محاسبة مالية 02','S2'],['تاريخ الفكر الاقتصادي','S2'],['اقتصاد المؤسسة','S2'],
  ['إعلام آلي','S2'],['مدخل إلى علم الاجتماع','S2'],['اقتصاد كلي 02','S2'],
];
const OLD_TRACKS = {
  econ: [['اقتصاد كلي 01','S3'],['اقتصاد جزئي','S3'],['إحصاء','S3'],['رياضيات','S3'],['اقتصاد المؤسسة','S3'],['اقتصاد كلي 02','S4'],['اقتصاد قياسي','S4'],['محاسبة','S4'],['مالية عامة','S4'],['النقود والبنوك','S4']],
  comm: [['اقتصاد كلي 01','S3'],['التسويق','S3'],['محاسبة مالية','S3'],['إحصاء','S3'],['رياضيات','S3'],['اقتصاد كلي 02','S4'],['مالية المؤسسة','S4'],['قانون تجاري','S4'],['بحوث التسويق','S4'],['سلوك المستهلك','S4']],
  mgmt: [['اقتصاد كلي 01','S3'],['محاسبة مالية','S3'],['إحصاء','S3'],['رياضيات','S3'],['اقتصاد المؤسسة','S3'],['اقتصاد كلي 02','S4'],['إدارة الأعمال','S4'],['تسيير الموارد البشرية','S4'],['مالية المؤسسة','S4'],['نظرية المنظمة','S4']],
  acct: [['اقتصاد كلي 01','S3'],['محاسبة مالية','S3'],['محاسبة تحليلية','S3'],['إحصاء','S3'],['رياضيات مالية','S3'],['اقتصاد كلي 02','S4'],['محاسبة التكاليف','S4'],['مالية المؤسسة','S4'],['قانون تجاري','S4'],['جباية','S4']],
};
const DEPT_NAMES = { econ: 'العلوم الاقتصادية', comm: 'العلوم التجارية', acct: 'المحاسبة والمالية', mgmt: 'علوم التسيير' };
// Old name -> new name (same meaning) for trunk / L2 migration.
const NAME_MAP = {
  'لغة أجنبية': 'لغة أجنبية 01', 'إعلام آلي': 'إعلام آلي 01',
  'مدخل إلى علم الاجتماع': 'مدخل إلى علم اجتماع المنظمات',
  'مدخل إلى علم التسيير': 'مدخل إلى علم اجتماع المنظمات',
  'منهجية البحث العلمي': 'تاريخ الوقائع الاقتصادية',
  'إحصاء': 'إحصاء 03', 'رياضيات': 'رياضيات المؤسسة', 'اقتصاد جزئي': 'اقتصاد كلي 01',
  'محاسبة': 'محاسبة التسيير', 'مالية عامة': 'مالية عمومية', 'النقود والبنوك': 'اقتصاد نقدي وأسواق رأس المال',
  'التسويق': 'أساسيات التسويق 01', 'محاسبة مالية': 'محاسبة التسيير', 'قانون تجاري': 'قانون تجاري معمق',
  'بحوث التسويق': 'أساسيات التسويق 02', 'اقتصاد قياسي': 'إحصاء 04',
  'تسيير الموارد البشرية': 'إدارة الموارد البشرية', 'إدارة الأعمال': 'مدخل إدارة الأعمال',
  'نظرية المنظمة': 'نظرية المنظمة', 'جباية': 'جباية المؤسسة 02',
};
const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '');
const oldId = (level, deptId, specialty, name, sem) => `${level}-${deptId}-${slugify(specialty)}-${slugify(name)}-${sem}`;

export function buildMigrationMap(catalog = buildCatalog()) {
  const byKey = new Map();
  for (const m of catalog) byKey.set(`${m.level}|${m.deptId}|${m.specialty}|${m.name}|${m.semester}`, m.id);
  const byName = (level, deptId, specialty, name, sem) => byKey.get(`${level}|${deptId}|${specialty}|${name}|${sem}`);
  const map = {};
  // 1L: four old copies -> one common trunk; macro -> student's L2 branch.
  for (const deptId of Object.keys(OLD_DEPTS)) {
    for (const [name, sem] of OLD_COMMON) {
      const from = oldId('1L', deptId, 'جذع مشترك', name, sem);
      let to;
      if (name === 'اقتصاد كلي 01' || name === 'اقتصاد كلي 02') {
        to = byName('2L', deptId, `مسار ${DEPT_NAMES[deptId]}`, name, name.endsWith('01') ? 'S3' : 'S4');
      } else {
        to = byName('1L', 'common', 'جذع مشترك', NAME_MAP[name] || name, sem)
          || byName('1L', 'common', 'جذع مشترك', NAME_MAP[name] || name, sem === 'S1' ? 'S2' : 'S1');
      }
      if (to) map[from] = to;
    }
    // 2L tracks -> new branch modules (same/closest name).
    for (const [name, sem] of OLD_TRACKS[deptId]) {
      const from = oldId('2L', deptId, `مسار ${DEPT_NAMES[deptId]}`, name, sem);
      const spec = `مسار ${DEPT_NAMES[deptId]}`;
      const to = byName('2L', deptId, spec, name, sem)
        || byName('2L', deptId, spec, NAME_MAP[name] || name, sem)
        || catalog.find((m) => m.level === '2L' && m.deptId === deptId && m.semester === sem)?.id;
      if (to) map[from] = to;
    }
    // Specialties: old 6/level by position -> new core module same position.
    const [specs, pool] = OLD_DEPTS[deptId];
    specs.forEach((spec, si) => {
      const newSpec = SPECIALTY_RENAMES[spec] || spec;
      ['3L', 'M1', 'M2'].forEach((level, li) => {
        const [semA, semB] = { '3L': ['S5', 'S6'], M1: ['S1', 'S2'], M2: ['S3', 'S4'] }[level];
        const suffix = level === 'M1' ? ' — متقدم' : level === 'M2' ? ' — معمق' : '';
        const names = [
          `مدخل إلى ${spec}${suffix}`,
          pool[(si * 3 + li * 5) % pool.length] + suffix,
          pool[(si * 3 + li * 5 + 1) % pool.length] + suffix,
          `تطبيقات ${spec}${suffix}`,
          pool[(si * 3 + li * 5 + 2) % pool.length] + suffix,
          level === 'M2' ? 'منهجية إعداد مذكرة التخرج' : 'منهجية البحث العلمي',
        ];
        const newMods = catalog.filter((m) => m.deptId === deptId && m.specialty === newSpec && m.level === level);
        names.forEach((name, i) => {
          const sem = i < 3 ? semA : semB;
          const target = newMods.filter((m) => m.semester === sem)[i % 3];
          if (target) map[oldId(level, deptId, spec, name, sem)] = target.id;
        });
      });
    });
  }
  return map;
}

export const MIGRATION_FLAG = 'segc_catalog_v2_migrated';
export function migrateLocalStorage(storage = globalThis.localStorage) {
  if (!storage) return { migrated: false, replaced: 0 };
  try {
    if (storage.getItem(MIGRATION_FLAG) === '1') return { migrated: false, replaced: 0 };
    const keys = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith('segc_') && k !== MIGRATION_FLAG && k !== 'segc_backup_pre_v2') keys.push(k);
    }
    if (keys.length) {
      const backup = {};
      keys.forEach((k) => { backup[k] = storage.getItem(k); });
      try { storage.setItem('segc_backup_pre_v2', JSON.stringify(backup)); } catch { /* quota */ }
    }
    const map = buildMigrationMap();
    const entries = Object.entries(map).sort((a, b) => b[0].length - a[0].length);
    let replaced = 0;
    for (const k of keys) {
      let value = storage.getItem(k);
      if (!value) continue;
      const before = value;
      for (const [from, to] of entries) {
        if (value.includes(from)) { value = value.split(from).join(to); replaced++; }
      }
      for (const [from, to] of Object.entries(SPECIALTY_RENAMES)) {
        value = value.split(`"${from}"`).join(`"${to}"`);
      }
      if (value !== before) storage.setItem(k, value);
    }
    storage.setItem(MIGRATION_FLAG, '1');
    return { migrated: true, replaced };
  } catch {
    return { migrated: false, replaced: 0 };
  }
}

// Display helper for cloud tags saved before v2.0.
export const migratedSpecialtyName = (name) => SPECIALTY_RENAMES[name] || name || '';
