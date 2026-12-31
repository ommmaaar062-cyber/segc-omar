// SEGC v2.0 catalog — restructured per segc-specialties-review.md, cross-checked
// against Algerian universities (Algiers 3, Tipaza, Tizi Ouzou, Constantine 2,
// Blida 2, Tlemcen, Setif 1, Guelma, Oum El Bouaghi, Adrar). Starter curriculum:
// specialties/modules vary between universities; this is a national library,
// not one university's official program (عرض التكوين يختلف من جامعة لأخرى).
import { SPECIALTY_CORE, SPECIALTY_RENAMES } from './catalog-data.js';
export { SPECIALTY_RENAMES };

export const UNIVERSITIES = [
  'البرنامج العام (كل الجامعات)',
  'جامعة الجزائر 3 — إبراهيم سلطان شيبوط',
  'جامعة البليدة 2 — لونيسي علي',
  'جامعة قسنطينة 2 — عبد الحميد مهري',
  'جامعة وهران 2 — محمد بن أحمد',
  'جامعة سطيف 1 — فرحات عباس',
  'جامعة عنابة — باجي مختار',
  'جامعة تلمسان — أبو بكر بلقايد',
  'جامعة ورقلة — قاصدي مرباح',
  'جامعة بجاية — عبد الرحمان ميرة',
  'جامعة مستغانم — عبد الحميد بن باديس',
  'جامعة تيزي وزو — مولود معمري',
  'جامعة المسيلة — محمد بوضياف',
  'جامعة الأغواط — عمار ثليجي',
  'جامعة بسكرة — محمد خيضر',
  'جامعة الشلف — حسيبة بن بوعلي',
  'جامعة الجلفة — زيان عاشور',
];

export const LEVELS = [
  { id: '1L', name: 'السنة الأولى ليسانس', semesters: ['S1', 'S2'] },
  { id: '2L', name: 'السنة الثانية ليسانس', semesters: ['S3', 'S4'] },
  { id: '3L', name: 'السنة الثالثة ليسانس', semesters: ['S5', 'S6'] },
  { id: 'M1', name: 'السنة الأولى ماستر', semesters: ['S1', 'S2'] },
  { id: 'M2', name: 'السنة الثانية ماستر', semesters: ['S3', 'S4'] },
];

export const COMMON_DEPT_ID = 'common';
export const COMMON_SPECIALTY = 'جذع مشترك';
export const DEPARTMENTS = [
  {
    id: 'common', name: 'جذع مشترك علوم اقتصادية والتسيير والعلوم التجارية', icon: 'graduation-cap',
    specialties: [],
  },
  {
    id: 'econ', name: 'العلوم الاقتصادية', icon: 'trending-up',
    specialties: Object.keys(SPECIALTY_CORE.econ),
  },
  {
    id: 'comm', name: 'العلوم التجارية', icon: 'shopping-cart',
    specialties: Object.keys(SPECIALTY_CORE.comm),
  },
  {
    id: 'acct', name: 'المحاسبة والمالية', icon: 'receipt',
    specialties: Object.keys(SPECIALTY_CORE.acct),
  },
  {
    id: 'mgmt', name: 'علوم التسيير', icon: 'building',
    specialties: Object.keys(SPECIALTY_CORE.mgmt),
  },
];
// Departments a student belongs to from L2 onward (common trunk is Year 1 only).
export const BRANCH_DEPARTMENTS = DEPARTMENTS.filter((d) => d.id !== COMMON_DEPT_ID);

// 1L — ONE common trunk (جذع مشترك) for the whole field, 18 modules (9+9),
// as verified across Algerian universities. No macroeconomics in Year 1.
const COMMON_1L = [
  ['مدخل إلى علم الاقتصاد', 'S1'], ['اقتصاد جزئي 01', 'S1'], ['محاسبة مالية 01', 'S1'],
  ['إحصاء 01', 'S1'], ['رياضيات 01', 'S1'], ['مدخل إلى القانون', 'S1'],
  ['مدخل إلى علم اجتماع المنظمات', 'S1'], ['تاريخ الوقائع الاقتصادية', 'S1'], ['لغة أجنبية 01', 'S1'],
  ['اقتصاد جزئي 02', 'S2'], ['محاسبة مالية 02', 'S2'], ['اقتصاد المؤسسة', 'S2'],
  ['تاريخ الفكر الاقتصادي', 'S2'], ['إحصاء 02', 'S2'], ['رياضيات 02', 'S2'],
  ['قانون تجاري', 'S2'], ['إعلام آلي 01', 'S2'], ['لغة أجنبية 02', 'S2'],
];

// 2L — four branches, 16 modules each (8/semester) + رياضيات مالية in S4 for
// every branch (v2.7, Omar): mgmt/acct already had it inside the 16, econ/comm
// gain it as a 9th S4 module (17 in branch) — no module removed, new IDs only.
// Macroeconomics 01/02 live here (S3/S4), as in Algerian universities.
const TRACKS_2L = {
  econ: [
    ['اقتصاد كلي 01', 'S3'], ['إحصاء 03', 'S3'], ['منهجية البحث العلمي', 'S3'], ['مالية عمومية', 'S3'],
    ['اقتصاد نقدي وأسواق رأس المال', 'S3'], ['محاسبة التسيير', 'S3'], ['تاريخ الوقائع الاقتصادية المعاصرة', 'S3'], ['لغة أجنبية 03', 'S3'],
    ['اقتصاد كلي 02', 'S4'], ['إحصاء 04', 'S4'], ['اقتصاد الجزائر', 'S4'], ['رياضيات المؤسسة', 'S4'],
    ['إعلام آلي 02', 'S4'], ['أخلاقيات العمل ومكافحة الفساد', 'S4'], ['اقتصاد التنمية', 'S4'], ['مقدمة في الذكاء الاصطناعي', 'S4'],
    ['رياضيات مالية', 'S4'],
  ],
  comm: [
    ['اقتصاد كلي 01', 'S3'], ['أساسيات التسويق 01', 'S3'], ['مدخل إدارة الأعمال', 'S3'], ['إحصاء 03', 'S3'],
    ['منهجية البحث العلمي', 'S3'], ['محاسبة التسيير', 'S3'], ['مالية وتجارة دولية', 'S3'], ['لغة أجنبية 03', 'S3'],
    ['اقتصاد كلي 02', 'S4'], ['أساسيات التسويق 02', 'S4'], ['بحوث العمليات', 'S4'], ['ريادة الأعمال', 'S4'],
    ['قانون تجاري معمق', 'S4'], ['إحصاء 04', 'S4'], ['سلوك المستهلك', 'S4'], ['إعلام آلي 02', 'S4'],
    ['رياضيات مالية', 'S4'],
  ],
  mgmt: [
    ['اقتصاد كلي 01', 'S3'], ['مدخل إدارة الأعمال', 'S3'], ['إحصاء 03', 'S3'], ['منهجية البحث العلمي', 'S3'],
    ['محاسبة التسيير', 'S3'], ['اقتصاد نقدي وأسواق رأس المال', 'S3'], ['إدارة الموارد البشرية', 'S3'], ['لغة أجنبية 03', 'S3'],
    ['اقتصاد كلي 02', 'S4'], ['تسيير المؤسسة', 'S4'], ['رياضيات مالية', 'S4'], ['قانون الأعمال', 'S4'],
    ['إحصاء 04', 'S4'], ['نظرية المنظمة', 'S4'], ['أخلاقيات العمل ومكافحة الفساد', 'S4'], ['إعلام آلي 02', 'S4'],
  ],
  acct: [
    ['اقتصاد كلي 01', 'S3'], ['محاسبة الشركات', 'S3'], ['محاسبة تحليلية', 'S3'], ['إحصاء 03', 'S3'],
    ['منهجية البحث العلمي', 'S3'], ['اقتصاد نقدي وأسواق رأس المال', 'S3'], ['جباية المؤسسة 01', 'S3'], ['لغة أجنبية 03', 'S3'],
    ['اقتصاد كلي 02', 'S4'], ['محاسبة التكاليف', 'S4'], ['رياضيات مالية', 'S4'], ['قانون الشركات', 'S4'],
    ['إحصاء 04', 'S4'], ['مالية المؤسسة', 'S4'], ['جباية المؤسسة 02', 'S4'], ['إعلام آلي 02', 'S4'],
  ],
};

// Module type by meaning (not rotation): core = تخصصي/أساسي, methodology =
// منهجي, language/IT = أفقي, law/ethics/AI/digital = استكشافي.
export function moduleType(name, index = 0) {
  if (/منهجية|تقنيات البحث|حلقة بحث|مذكرة|تربص|مهارات العرض/.test(name)) return 'منهجي';
  if (/لغة أجنبية|إعلام آلي/.test(name)) return 'أفقي';
  if (/أخلاقيات|قانون|ذكاء اصطناعي|تطبيقات رقمية|تشريعات/.test(name)) return 'استكشافي';
  return index === 0 ? 'أساسي' : 'تخصصي';
}

function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '');
}

// v2.4 «مقاييس جديدة»: 24 new modules (6 per department) aligned with recent
// Algerian university adjustments (digital economy, AI, startups, sustainable
// development, e-commerce, data, governance, Islamic finance). They form a
// «مقاييس جديدة» track inside each department; new IDs only, no progress loss.
export const NEW_SPECIALTY = 'مقاييس جديدة';
export const NEW_MODULES = {
  econ: [
    ['الاقتصاد الرقمي والتحول الرقمي', '3L', 'S5'], ['الذكاء الاصطناعي في الاقتصاد', '3L', 'S6'],
    ['تحليل البيانات الاقتصادية التطبيقية', 'M1', 'S1'], ['الاقتصاد الأخضر والتنمية المستدامة', 'M1', 'S2'],
    ['اقتصاد المنصات والابتكار', 'M2', 'S3'], ['السياسات الاقتصادية الرقمية في الجزائر', 'M2', 'S3'],
  ],
  comm: [
    ['التسويق الرقمي المتقدم', '3L', 'S5'], ['التجارة الإلكترونية وإدارة المتاجر الرقمية', '3L', 'S6'],
    ['تسويق المحتوى والشبكات الاجتماعية', 'M1', 'S1'], ['إدارة تجربة الزبون الرقمية', 'M1', 'S2'],
    ['الأمن السيبراني في التجارة الإلكترونية', 'M2', 'S3'], ['تحليلات التسويق والبيانات', 'M2', 'S3'],
  ],
  acct: [
    ['المحاسبة الرقمية والفوترة الإلكترونية', '3L', 'S5'], ['التمويل الإسلامي والبنوك الإسلامية', '3L', 'S6'],
    ['الحوكمة والامتثال المالي', 'M1', 'S1'], ['تحليل البيانات المالية', 'M1', 'S2'],
    ['التكنولوجيا المالية FinTech', 'M2', 'S3'], ['التدقيق الرقمي والرقابة الداخلية الحديثة', 'M2', 'S3'],
  ],
  mgmt: [
    ['ريادة الأعمال والمؤسسات الناشئة', '3L', 'S5'], ['إدارة المشاريع والمنهجيات الرشيقة', '3L', 'S6'],
    ['الابتكار وإدارة التغيير الرقمي', 'M1', 'S1'], ['إدارة الموارد البشرية الرقمية', 'M1', 'S2'],
    ['الحوكمة والمسؤولية الاجتماعية للمؤسسات', 'M2', 'S3'], ['الذكاء الاصطناعي في التسيير واتخاذ القرار', 'M2', 'S3'],
  ],
};
export const NEW_MODULES_COUNT = Object.values(NEW_MODULES).reduce((a, x) => a + x.length, 0); // 24

// Build the seeded module catalog deterministically:
// 18 common-trunk + 66 L2 branch + 37 specialties x 36 + 24 new = 1440 modules.
export function buildCatalog() {
  const modules = [];
  const push = (name, level, semester, deptId, specialty, index = 0, isNew = false) => {
    modules.push({
      id: `${level}-${deptId}-${slugify(specialty)}-${slugify(name)}-${semester}`,
      name, level, semester, deptId, specialty,
      type: moduleType(name, index), university: UNIVERSITIES[0], seeded: true, isNew,
    });
  };
  COMMON_1L.forEach(([name, sem], i) => push(name, '1L', sem, COMMON_DEPT_ID, COMMON_SPECIALTY, i % 9));
  for (const dept of BRANCH_DEPARTMENTS) {
    TRACKS_2L[dept.id].forEach(([name, sem], i) => push(name, '2L', sem, dept.id, `مسار ${dept.name}`, i % 8, name === 'رياضيات مالية'));
  }
  const levelSem = { '3L': ['S5', 'S6'], M1: ['S1', 'S2'], M2: ['S3', 'S4'] };
  for (const dept of BRANCH_DEPARTMENTS) {
    for (const spec of dept.specialties) {
      const core = SPECIALTY_CORE[dept.id][spec];
      for (const level of ['3L', 'M1', 'M2']) {
        core[level].forEach((names, si) => {
          names.forEach((name, i) => push(name, level, levelSem[level][si], dept.id, spec, i));
        });
      }
    }
  }
  for (const dept of BRANCH_DEPARTMENTS) {
    NEW_MODULES[dept.id].forEach(([name, level, sem], i) => push(name, level, sem, dept.id, NEW_SPECIALTY, i, true));
  }
  const seen = new Set();
  return modules.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
}

export const SPECIALTIES_COUNT = BRANCH_DEPARTMENTS.reduce((a, d) => a + d.specialties.length, 0); // 37 تخصصاً + جذع مشترك

// ---- Concept banks (term + definition) used for lessons & QCM generation ----
export const CONCEPTS = {
  econ: [
    ['الندرة', 'محدودية الموارد المتاحة مقارنة بالحاجات الإنسانية غير المحدودة'],
    ['تكلفة الفرصة البديلة', 'قيمة أفضل بديل يتم التخلي عنه عند اتخاذ قرار اقتصادي'],
    ['الطلب', 'الكمية التي يرغب المستهلكون ويقدرون على شرائها عند كل سعر خلال فترة معينة'],
    ['العرض', 'الكمية التي يرغب المنتجون ويقدرون على بيعها عند كل سعر خلال فترة معينة'],
    ['سعر التوازن', 'السعر الذي تتساوى عنده الكمية المطلوبة مع الكمية المعروضة'],
    ['مرونة الطلب السعرية', 'نسبة التغير في الكمية المطلوبة إلى نسبة التغير في السعر'],
    ['المنفعة الحدية', 'المنفعة الإضافية الناتجة عن استهلاك وحدة إضافية من السلعة'],
    ['الناتج المحلي الإجمالي', 'القيمة السوقية لجميع السلع والخدمات النهائية المنتجة داخل حدود دولة خلال فترة معينة'],
    ['التضخم', 'الارتفاع المستمر والعام في مستوى الأسعار مما يخفض القوة الشرائية للنقود'],
    ['البطالة', 'حالة الأشخاص القادرين على العمل والباحثين عنه دون أن يجدوه'],
    ['السياسة النقدية', 'إجراءات البنك المركزي للتحكم في عرض النقود وسعر الفائدة لتحقيق الاستقرار'],
    ['السياسة المالية', 'استخدام الحكومة للإنفاق العام والضرائب للتأثير في النشاط الاقتصادي'],
    ['سعر الفائدة', 'ثمن استخدام النقود أو العائد على الاقتراض والإقراض خلال فترة معينة'],
    ['سعر الصرف', 'ثمن عملة دولة ما مقوماً بعملة دولة أخرى'],
    ['الميزان التجاري', 'الفرق بين قيمة صادرات دولة ووارداتها من السلع خلال فترة معينة'],
    ['الاحتكار', 'سوق يوجد فيه بائع واحد لسلعة ليس لها بدائل قريبة'],
    ['المنافسة الكاملة', 'سوق فيه عدد كبير من البائعين والمشترين وسلعة متجانسة وحرية دخول وخروج'],
    ['الإنتاجية', 'نسبة المخرجات المحققة إلى المدخلات المستخدمة في الإنتاج'],
    ['الدورة الاقتصادية', 'التقلبات الدورية في النشاط الاقتصادي بين التوسع والانكماش'],
    ['المضاعف الكينزي', 'نسبة التغير في الدخل إلى التغير الأولي في الإنفاق المستقل'],
  ],
  comm: [
    ['التسويق', 'عملية تخطيط وتنفيذ تصور المنتجات وتسعيرها وترويجها وتوزيعها لخلق تبادل يشبع حاجات الأفراد والمنظمات'],
    ['المزيج التسويقي', 'مجموعة الأدوات التسويقية: المنتج والسعر والترويج والتوزيع التي تستخدمها المؤسسة لتحقيق أهدافها'],
    ['تجزئة السوق', 'تقسيم السوق إلى مجموعات متجانسة من المستهلكين لاستهداف كل مجموعة بعرض مناسب'],
    ['التموضع', 'المكانة التي يحتلها المنتج في ذهن المستهلك مقارنة بالمنافسين'],
    ['سلوك المستهلك', 'دراسة كيفية اختيار الأفراد للمنتجات وشرائها واستخدامها والتخلص منها'],
    ['العلامة التجارية', 'اسم أو رمز أو تصميم يميز منتجات مؤسسة عن منتجات المنافسين'],
    ['قناة التوزيع', 'المسار الذي تنتقل عبره السلعة من المنتج إلى المستهلك النهائي'],
    ['الترويج', 'الاتصالات التسويقية الهادفة إلى إعلام المستهلكين وإقناعهم بشراء المنتج'],
    ['بحوث التسويق', 'جمع وتحليل المعلومات المتعلقة بالسوق والمستهلكين لدعم القرارات التسويقية'],
    ['دورة حياة المنتج', 'مراحل مرور المنتج من التقديم إلى النمو ثم النضج فالتدهور'],
    ['التجارة الإلكترونية', 'بيع وشراء السلع والخدمات عبر الشبكات الإلكترونية والإنترنت'],
    ['اللوجستيك', 'إدارة تدفق المواد والمنتجات والمعلومات من المصدر إلى المستهلك بكفاءة'],
    ['رضا الزبون', 'مدى تطابق أداء المنتج المدرك مع توقعات الزبون'],
    ['الحصة السوقية', 'نسبة مبيعات المؤسسة إلى إجمالي مبيعات السوق'],
    ['التسعير', 'تحديد الثمن الذي يدفعه المستهلك مقابل المنتج أو الخدمة'],
    ['الخدمة', 'نشاط أو منفعة غير ملموسة يقدمها طرف لطرف آخر دون انتقال ملكية'],
    ['الولاء للعلامة', 'تكرار شراء المستهلك لعلامة معينة وتفضيلها على المنافسين'],
    ['التفاوض التجاري', 'عملية تبادل العروض بين طرفين للوصول إلى اتفاق تجاري مقبول'],
    ['إدارة المبيعات', 'تخطيط وتنظيم وتوجيه ورقابة نشاط قوة البيع في المؤسسة'],
    ['الاستهداف', 'اختيار الشريحة أو الشرائح السوقية التي ستوجه إليها المؤسسة عروضها'],
  ],
  acct: [
    ['الأصول', 'الموارد الاقتصادية التي تمتلكها المؤسسة ويتوقع أن تحقق منافع مستقبلية'],
    ['الخصوم', 'التزامات المؤسسة تجاه الغير الناتجة عن معاملات سابقة'],
    ['رأس المال', 'حقوق الملاك في أصول المؤسسة بعد طرح الخصوم'],
    ['الميزانية', 'قائمة مالية تعرض أصول المؤسسة وخصومها وحقوق ملكيتها في تاريخ معين'],
    ['جدول حسابات النتائج', 'قائمة تعرض إيرادات المؤسسة ومصروفاتها ونتيجتها خلال فترة معينة'],
    ['الإهلاك', 'التوزيع المنهجي لتكلفة الأصل الثابت على سنوات عمره الإنتاجي'],
    ['المخصص', 'مبلغ يحتجز لمواجهة التزام أو خسارة محتملة غير مؤكدة القيمة أو التوقيت'],
    ['التدقيق', 'فحص مستقل للقوائم المالية لإبداء رأي حول عدالة عرضها'],
    ['نقطة التعادل', 'مستوى النشاط الذي تتساوى عنده الإيرادات الكلية مع التكاليف الكلية'],
    ['هامش المساهمة', 'الفرق بين سعر بيع الوحدة وتكلفتها المتغيرة'],
    ['رأس المال العامل', 'الفرق بين الأصول المتداولة والخصوم المتداولة'],
    ['السيولة', 'قدرة المؤسسة على الوفاء بالتزاماتها قصيرة الأجل عند استحقاقها'],
    ['المردودية', 'قدرة المؤسسة على تحقيق أرباح مقارنة بالموارد المستثمرة'],
    ['الجباية', 'مجموعة القواعد المتعلقة بفرض الضرائب والرسوم وتحصيلها'],
    ['الضريبة على القيمة المضافة', 'ضريبة غير مباشرة تفرض على استهلاك السلع والخدمات في كل مرحلة إنتاج وتوزيع'],
    ['التكلفة الثابتة', 'تكلفة لا تتغير بتغير حجم النشاط ضمن مدى معين'],
    ['التكلفة المتغيرة', 'تكلفة تتغير تناسبياً مع تغير حجم النشاط'],
    ['التدفقات النقدية', 'الحركات الداخلة والخارجة للنقد وما يعادله خلال فترة معينة'],
    ['القيمة الحالية', 'قيمة مبلغ مستقبلي مخصوماً بمعدل فائدة إلى الوقت الحاضر'],
    ['المخزون', 'السلع المحتفظ بها للبيع أو للاستخدام في الإنتاج'],
  ],
  mgmt: [
    ['التخطيط', 'تحديد الأهداف المستقبلية ووسائل تحقيقها مسبقاً'],
    ['التنظيم', 'ترتيب الموارد والأنشطة وتحديد العلاقات والمسؤوليات لتحقيق الأهداف'],
    ['التوجيه', 'قيادة الأفراد وتحفيزهم والاتصال بهم لتنفيذ الخطط'],
    ['الرقابة', 'قياس الأداء ومقارنته بالمعايير وتصحيح الانحرافات'],
    ['القيادة', 'القدرة على التأثير في سلوك الآخرين وتوجيههم نحو تحقيق الأهداف'],
    ['التحفيز', 'العوامل التي تدفع الفرد إلى بذل جهد أكبر في العمل'],
    ['الهيكل التنظيمي', 'الإطار الرسمي الذي يحدد تقسيم العمل والسلطة والعلاقات داخل المنظمة'],
    ['الثقافة التنظيمية', 'القيم والمعتقدات والسلوكيات المشتركة التي تميز منظمة عن غيرها'],
    ['إدارة الجودة الشاملة', 'فلسفة إدارية تركز على التحسين المستمر ورضا الزبون بمشاركة جميع العاملين'],
    ['الإدارة الاستراتيجية', 'صياغة وتنفيذ وتقييم القرارات التي تحقق أهداف المنظمة طويلة الأجل'],
    ['تحليل SWOT', 'تحليل نقاط القوة والضعف الداخلية والفرص والتهديدات الخارجية'],
    ['إدارة المشروع', 'تخطيط وتنظيم ورقابة موارد مشروع لتحقيق أهدافه ضمن الوقت والتكلفة والجودة'],
    ['المقاولاتية', 'إنشاء مؤسسة جديدة وتحمل مخاطرها بحثاً عن الربح وخلق القيمة'],
    ['نظم المعلومات الإدارية', 'أنظمة تجمع البيانات وتعالجها وتقدم معلومات لدعم اتخاذ القرار'],
    ['السلوك التنظيمي', 'دراسة سلوك الأفراد والجماعات داخل المنظمات'],
    ['إدارة التغيير', 'قيادة انتقال المنظمة من وضع حالي إلى وضع مستقبلي مرغوب'],
    ['تفويض السلطة', 'منح المرؤوس صلاحية اتخاذ قرارات في نطاق محدد مع بقاء المسؤولية'],
    ['اتخاذ القرار', 'اختيار بديل من بين عدة بدائل لتحقيق هدف معين'],
    ['تقييم الأداء', 'قياس مدى إنجاز العامل لمهامه مقارنة بمعايير محددة'],
    ['الابتكار', 'تطبيق أفكار جديدة في منتجات أو عمليات أو أساليب تنظيمية'],
  ],
  general: [
    ['المنهجية العلمية', 'خطوات منظمة للبحث تبدأ بتحديد المشكلة وصياغة الفرضيات وجمع البيانات وتحليلها'],
    ['الفرضية', 'تفسير مؤقت قابل للاختبار لظاهرة أو علاقة بين متغيرات'],
    ['المتغير', 'خاصية أو كمية قابلة للتغير والقياس في الدراسة'],
    ['العينة', 'جزء من المجتمع يتم اختياره لتمثيله في الدراسة'],
    ['المتوسط الحسابي', 'مجموع القيم مقسوماً على عددها'],
    ['الوسيط', 'القيمة التي تقسم البيانات المرتبة إلى نصفين متساويين'],
    ['الانحراف المعياري', 'مقياس لتشتت القيم حول متوسطها الحسابي'],
    ['الاحتمال', 'قياس إمكانية وقوع حدث ما يتراوح بين الصفر والواحد'],
    ['الدالة', 'علاقة تربط كل عنصر من مجموعة الانطلاق بعنصر وحيد من مجموعة الوصول'],
    ['المشتقة', 'معدل تغير الدالة اللحظي بالنسبة لمتغيرها'],
    ['التكامل', 'عملية عكسية للاشتقاق تستخدم لحساب المساحات والتراكمات'],
    ['القانون', 'قاعدة عامة ومجردة تنظم سلوك الأفراد في المجتمع وتقترن بجزاء'],
    ['العقد', 'اتفاق بين طرفين أو أكثر ينشئ التزامات قانونية'],
    ['المعلومة', 'بيانات تمت معالجتها لتصبح ذات معنى قابل للاستخدام'],
    ['قاعدة البيانات', 'مجموعة منظمة من البيانات المخزنة إلكترونياً لسهولة الوصول إليها'],
  ],
};

CONCEPTS.common = [...CONCEPTS.econ.slice(0, 8), ...CONCEPTS.acct.slice(0, 6), ...CONCEPTS.mgmt.slice(0, 6)];

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let s = seed || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function shuffle(arr, rand) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function moduleChapters(mod) {
  const base = mod.name.replace(/ — (متقدم|معمق)$/, '');
  return [
    `مدخل ومفاهيم أساسية في ${base}`,
    `النظريات والنماذج في ${base}`,
    `التطبيقات العملية في ${base}`,
    `التحليل والحساب في ${base}`,
    `دراسات حالة ومراجعة شاملة في ${base}`,
  ];
}

// 20 lectures per module (v2.4). Full structured lecture content lives in
// lectures-core.js (lazy); this lightweight list feeds summaries/progress.
// Lecture ids 1..10 are unchanged so existing completion progress is kept.
export function moduleLessons(mod) {
  const concepts = [...(CONCEPTS[mod.deptId] || []), ...CONCEPTS.general];
  const chapters = moduleChapters(mod);
  return Array.from({ length: 20 }, (_, i) => {
    const title = `المحاضرة ${i + 1}: ${chapters[i % chapters.length]}`;
    return {
      id: `${mod.id}-lecture-${i + 1}`,
      title,
      summary: `ملخص مقياس ${mod.name} مع المفاهيم الأساسية، وروابط محاضرات ومطبوعات خارجية، وملخص قوانين المقياس برموزه.`,
      concepts: [0,1,2].map(k => concepts[(i*3+k)%concepts.length]).map(([term, def]) => ({ term, def })),
    };
  });
}

const DIFFS = ['سهل', 'متوسط', 'صعب'];

// Deterministic 50-question bank per module (generated on demand, seeded by module id).
export function generateQuestions(mod, count = 50) {
  const rand = rng(hashSeed(mod.id));
  const concepts = shuffle([...(CONCEPTS[mod.deptId] || []), ...CONCEPTS.general], rand);
  const chapters = moduleChapters(mod);
  const questions = [];
  const seenTexts = new Set();
  const quantitative = /رياضيات|إحصاء|محاسبة|مالية|اقتصاد|جباية|قياسي|تكاليف|تمويل/.test(mod.name);
  let n = 0;
  const makeOptions = (correct, pool) => {
    const wrong = shuffle(pool.filter((x) => x !== correct), rand).slice(0, 3);
    const options = shuffle([correct, ...wrong], rand);
    return { options, correctIndex: options.indexOf(correct) };
  };
  while (questions.length < count) {
    const [term, def] = concepts[n % concepts.length];
    const chapter = chapters[n % chapters.length];
    const difficulty = DIFFS[n % 3];
    const kind = n % 5;
    const variant = Math.floor(n / 5) % 5;
    const contexts = ['في محاضرة هذا الأسبوع', 'في تمرين تطبيقي', 'في امتحان سابق', 'أثناء مراجعة جماعية', 'في دراسة حالة لمؤسسة جزائرية', 'في بحثك الجامعي', 'أثناء تحضير مذكرتك', 'في حصة الأعمال الموجهة', 'في مناقشة مع زملائك', 'في تقريرك التطبيقي'];
    const ctx = contexts[n % contexts.length];
    let q;
    if (kind === 0) {
      const { options, correctIndex } = makeOptions(def, concepts.map((c) => c[1]));
      const phrasings = [`ما المقصود بـ «${term}» في إطار مقياس ${mod.name}؟`, `${ctx}، عرّف مصطلح «${term}» تعريفاً دقيقاً.`, `أي تعريف يعبّر بدقة عن «${term}»؟`, `عند دراسة ${chapter}، ما معنى «${term}»؟`, `اختر التعريف الصحيح لمفهوم «${term}».`];
      q = { text: phrasings[variant], options, correctIndex, explanation: `${term}: ${def}.` };
    } else if (kind === 1) {
      const { options, correctIndex } = makeOptions(term, concepts.map((c) => c[0]));
      q = { text: `${ctx}، أي مصطلح ينطبق عليه التعريف التالي: «${def}»؟`, options, correctIndex, explanation: `هذا التعريف يخص مصطلح «${term}».` };
    } else if (kind === 2 && quantitative) {
      const a = 20 + Math.floor(rand() * 180);
      const pct = [5, 10, 15, 20, 25][Math.floor(rand() * 5)];
      const ans = Math.round(a * (1 + pct / 100));
      // Guarantee 4 distinct numeric options (rounding can collide).
      const raw = [ans, Math.round(a * (1 - pct / 100)), a + pct, Math.round(a * pct / 100)];
      for (let i = 1; i < raw.length; i++) {
        while (raw.slice(0, i).includes(raw[i]) || raw[i] === ans) raw[i] += 7;
      }
      const opts = shuffle(raw, rand);
      q = {
        text: `إذا كانت قيمة مؤشر في ${mod.name} تساوي ${a} ثم ارتفعت بنسبة ${pct}%، فما قيمتها الجديدة؟`,
        options: opts.map(String), correctIndex: opts.indexOf(ans),
        explanation: `القيمة الجديدة = ${a} × (1 + ${pct}/100) = ${ans}.`,
      };
    } else if (kind === 3) {
      const other = concepts[(n + 7) % concepts.length];
      const { options, correctIndex } = makeOptions(`يرتبط «${term}» بـ: ${def}`, [
        `يرتبط «${term}» بـ: ${other[1]}`,
        `لا علاقة لـ«${term}» بمقياس ${mod.name}`,
        `«${term}» مصطلح قانوني فقط لا يستخدم في هذا المقياس`,
      ]);
      q = { text: `${ctx}، أي عبارة صحيحة بخصوص «${term}»؟`, options, correctIndex, explanation: `العبارة الصحيحة: ${term} هو ${def}.` };
    } else {
      const { options, correctIndex } = makeOptions(def, concepts.map((c) => c[1]));
      q = {
        text: `${ctx} ضمن ${mod.name}، طُلب منك توظيف مفهوم «${term}». ما التعريف الأدق الذي تعتمد عليه؟`,
        options, correctIndex, explanation: `التعريف الأدق: ${def}.`,
      };
    }
    // Guarantee unique question text and 4 unique options within the module:
    // on collision, skip this candidate and generate the next variant.
    if (seenTexts.has(q.text) || new Set(q.options).size !== 4) { n++; continue; }
    seenTexts.add(q.text);
    questions.push({ id: `${mod.id}-q${questions.length + 1}`, number: questions.length + 1, chapter, difficulty, ...q });
    n++;
  }
  return questions;
}

// University library seed: well-known references (title/author only — no invented
// years, publishers or download links). Admins/students can add files or links.
export const BOOKS_SEED = [
  ['مبادئ الاقتصاد', 'N. Gregory Mankiw', 'econ'], ['الاقتصاد', 'Paul Samuelson & William Nordhaus', 'econ'],
  ['الاقتصاد الكلي', 'Olivier Blanchard', 'econ'], ['الاقتصاد الدولي', 'Paul Krugman & Maurice Obstfeld', 'econ'],
  ['الاقتصاد القياسي', 'Damodar Gujarati', 'econ'], ['مقدمة في الاقتصاد القياسي', 'Jeffrey Wooldridge', 'econ'],
  ['إدارة التسويق', 'Philip Kotler & Kevin Keller', 'comm'], ['مبادئ التسويق', 'Philip Kotler & Gary Armstrong', 'comm'],
  ['سلوك المستهلك', 'Michael Solomon', 'comm'], ['تسويق الخدمات', 'Christopher Lovelock', 'comm'],
  ['إدارة اللوجستيك وسلسلة الإمداد', 'Martin Christopher', 'comm'], ['الاستراتيجية التنافسية', 'Michael Porter', 'comm'],
  ['المحاسبة المالية', 'Jerry Weygandt, Paul Kimmel & Donald Kieso', 'acct'], ['محاسبة التكاليف', 'Charles Horngren', 'acct'],
  ['مبادئ مالية المؤسسة', 'Richard Brealey, Stewart Myers & Franklin Allen', 'acct'],
  ['مالية المؤسسة', 'Stephen Ross, Randolph Westerfield & Bradford Jordan', 'acct'],
  ['التدقيق وخدمات التأكيد', 'Alvin Arens', 'acct'], ['المعايير الدولية لإعداد التقارير المالية', 'IFRS Foundation', 'acct'],
  ['الإدارة', 'Stephen Robbins & Mary Coulter', 'mgmt'], ['مبادئ الإدارة', 'Henri Fayol', 'mgmt'],
  ['ممارسة الإدارة', 'Peter Drucker', 'mgmt'], ['بطاقة الأداء المتوازن', 'Robert Kaplan & David Norton', 'mgmt'],
  ['السلوك التنظيمي', 'Stephen Robbins & Timothy Judge', 'mgmt'], ['إدارة الموارد البشرية', 'Gary Dessler', 'mgmt'],
  ['إدارة المشاريع', 'Harold Kerzner', 'mgmt'], ['الجودة الشاملة', 'W. Edwards Deming', 'mgmt'],
  ['ريادة الأعمال', 'Robert Hisrich', 'mgmt'],
].map(([title, author, deptId], i) => ({
  id: `book-${i + 1}`, title, author, deptId, year: '', publisher: '', language: 'العربية / مترجم',
  description: `مرجع معروف في ${DEPARTMENTS.find((d) => d.id === deptId)?.name || ''}، يفيد طلبة هذا القسم في فهم الأسس النظرية والتطبيقات.`,
  link: '', seeded: true,
}));

// Research-type modules (v2.9): منهجية/مذكرة/حلقة بحث/بحوث — since v3.0
// every module has «مراجع وكتب وبحث»; research modules keep the deeper
// methodology set merged with their field bank.
const RESEARCH_MODULE_RE = /منهجية البحث|تقنيات البحث والتوثيق|منهجية إعداد مذكرة|حلقة بحث|مذكرة التخرج|بحوث التسويق|بحوث السوق|بحوث العمليات/;
export function isResearchModule(mod) {
  return RESEARCH_MODULE_RE.test(mod?.name || '');
}
