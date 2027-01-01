// SEGC v2.6: external lectures/مطبوعات direct links per module (the built-in
// 20 lectures were removed at Omar's request) + laws summary re-export.
// Links point to universities'/authors' own files and to targeted searches;
// SEGC does not rehost university files.

export const CURRICULUM_SOURCES = [
  ['وزارة التعليم العالي والبحث العلمي — برامج الجذع المشترك لميدان العلوم الاقتصادية والتسيير والعلوم التجارية', ''],
  ['جامعة الجزائر 3 — كلية العلوم الاقتصادية والعلوم التجارية وعلوم التسيير', 'https://fsecg.univ-alger3.dz/?page_id=434'],
  ['المركز الجامعي تيبازة — الجذع المشترك والسداسي الثالث', 'https://segc.cu-tipaza.dz/%d8%a7%d9%84%d8%b3%d8%af%d8%a7%d8%b3%d9%8a-%d8%a7%d9%84%d8%ab%d8%a7%d9%84%d8%ab/'],
  ['جامعة تيزي وزو — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://www.ummto.dz/fsecsg/wp-content/uploads/2025/10/Emploi-du-temps-L1-C1.pdf'],
  ['جامعة قسنطينة 2 — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://segc.univ-constantine2.dz/dep_economie/'],
  ['جامعة البليدة 2 — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://en.univ-blida2.dz/faculty-of-economics-commerce-and-management-sciences/'],
  ['جامعة تلمسان — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://fseg.univ-tlemcen.dz/fr/pages/25/portrait-de-la-facult'],
  ['جامعة سطيف 1 — قسم علوم التسيير', 'https://eco.univ-setif.dz/t-ryf-balqsm-t'],
  ['جامعة قالمة — شعبة العلوم التجارية', 'https://ent.univ-guelma.dz/portes/direct/uploads/Filiere_36.pdf'],
  ['جامعة أم البواقي — الاقتصاد الكمي', 'https://www.univ-oeb.dz/fsecg/%d9%84%d9%8a%d8%b3%d8%a7%d9%86%d8%b3-%d9%81%d9%8a-%d8%a7%d9%84%d8%a7%d9%82%d8%aa%d8%b5%d8%a7%d8%af-%d8%a7%d9%84%d9%83%d9%85%d9%8a/'],
  ['النظام المحاسبي المالي SCF (الجزائر) ومعايير IAS/IFRS للمقاييس المحاسبية', ''],
  ['قوانين المالية السنوية للجمهورية الجزائرية — النسب والجداول الجبائية (تتغير سنويًا)', ''],
  ['جامعات أخرى قورنت بها البنية: وهران 2، عنابة، بجاية، ورقلة، مستغانم، المسيلة، الأغواط، بسكرة، الشلف، الجلفة، أدرار', ''],
  ['بنك الجزائر — السياسة النقدية والإحصائيات النقدية والمالية', 'https://www.bank-of-algeria.dz/'],
  ['الديوان الوطني للإحصائيات ONS — المؤشرات الاقتصادية والاجتماعية', 'https://www.ons.dz/'],
  ['وزارة اقتصاد المعرفة والمؤسسات الناشئة والمؤسسات المصغرة — ريادة الأعمال والابتكار', ''],
  ['المحافظة السامية للرقمنة — الاستراتيجية الوطنية للتحول الرقمي', ''],
];
// Official faculty/program pages where Algerian universities publish their own
// lecture files. SEGC links to them; it does not rehost university files.
export const UNIVERSITY_FILE_LINKS = [
  ['جامعة الجزائر 3 — كلية العلوم الاقتصادية والعلوم التجارية وعلوم التسيير', 'https://fsecg.univ-alger3.dz/?page_id=434'],
  ['جامعة قسنطينة 2 — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://segc.univ-constantine2.dz/dep_economie/'],
  ['جامعة البليدة 2 — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://en.univ-blida2.dz/faculty-of-economics-commerce-and-management-sciences/'],
  ['جامعة تلمسان — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://fseg.univ-tlemcen.dz/fr/pages/25/portrait-de-la-facult'],
  ['جامعة سطيف 1 — قسم علوم التسيير', 'https://eco.univ-setif.dz/t-ryf-balqsm-t'],
  ['جامعة تيزي وزو — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://www.ummto.dz/fsecsg/wp-content/uploads/2025/10/Emploi-du-temps-L1-C1.pdf'],
  ['المركز الجامعي تيبازة — الجذع المشترك والسداسي الثالث', 'https://segc.cu-tipaza.dz/%d8%a7%d9%84%d8%b3%d8%af%d8%a7%d8%b3%d9%8a-%d8%a7%d9%84%d8%ab%d8%a7%d9%84%d8%ab/'],
  ['جامعة قالمة — شعبة العلوم التجارية', 'https://ent.univ-guelma.dz/portes/direct/uploads/Filiere_36.pdf'],
  ['جامعة أم البواقي — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://www.univ-oeb.dz/fsecg/%d9%84%d9%8a%d8%b3%d8%a7%d9%86%d8%b3-%d9%81%d9%8a-%d8%a7%d9%84%d8%a7%d9%82%d8%aa%d8%b5%d8%a7%d8%af-%d8%a7%d9%84%d9%83%d9%85%d9%8a/'],
  ['جامعة وهران 2 — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://fscg.univ-oran2.dz/'],
  ['جامعة عنابة (باجي مختار) — كلية العلوم الاقتصادية والتجارية وعلوم التسيير', 'https://facsceg.univ-annaba.dz/'],
  ['جامعة بجاية (عبد الرحمن ميرة) — عروض التكوين', 'https://offres-formations.univ-bejaia.dz/'],
];
export const UNIVERSITY_FILES_NOTE = 'ملفات ومحاضرات الجامعات الرسمية ملك للجامعات وأساتذتها؛ هذه روابط صفحات الكليات والبرامج الرسمية حيث تنشر كل جامعة ملفاتها، ولا نعيد نشر ملفاتها داخل SEGC.';
export const LECTURES_NOTE = 'روابط مباشرة لمحاضرات ومطبوعات منشورة في مواقع الجامعات الجزائرية ومواقع أخرى، وروابط بحث موجهة باسم المقياس لتنزيل المطبوعات PDF. الملفات ملك للجامعات وأساتذتها، وتحقّق دائمًا من أستاذك وبرنامج جامعتك فالمحاور تختلف قليلًا بين الجامعات.';

// Hand-written 10-lecture topic progressions for common-trunk + L2 core modules.

// ---- ملخص القوانين: expanded banks + symbols glossary in laws-core.js ----
import { lawBankKeyFor } from './laws-core.js';
export { LAW_BANKS, lawBankKeyFor, moduleLaws, parseSymbols } from './laws-core.js';

// ---- Direct external lecture/مطبوعة links (verified curated + smart search) ----
const enc = (s) => encodeURIComponent(s);
const google = (q) => `https://www.google.com/search?q=${enc(q)}`;

// Curated direct مطبوعات verified by web search (university repositories).
const CURATED = [
  [/تاريخ وقائع الجزائر/, [
    ['مطبوعة تاريخ الجزائر العام — جامعة غليزان، سنة أولى جذع مشترك (مصدر رسمي جامعي)', 'https://dspace48.univ-relizane.dz/bitstreams/3d22392e-c2d6-4830-8f84-2d98fed8f154/download'],
    ['مطبوعة تاريخ الجزائر السياسي — جامعة سطيف 2، سنة أولى جذع مشترك (PDF رسمي)', 'https://cte.univ-setif2.dz/moodle/pluginfile.php/404490/mod_resource/content/0/%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9%20%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE%20%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%20%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B3%D9%8A.pdf'],
    ['برنامج Histoire de l\'Algérie — جامعة بشار، سداسي أول وحدة أفقية (مصدر رسمي جامعي)', 'https://elearn.univ-bechar.dz/course/index.php?categoryid=6518&lang=ar'],
    ['وزارة التعليم العالي والبحث العلمي — ستينية استقلال الجزائر 5 جويلية 1962 (مصدر رسمي)', 'https://www.mesrs.dz/60eme-anniversaire-de-lindependance-de-lalgerie-ar/'],
  ]],
  [/بايثون/, [
    ['وثائق بايثون الرسمية — الدليل التعليمي Python Tutorial (python.org)', 'https://docs.python.org/release/3.9.20/tutorial/index.html'],
    ['وثائق بايثون الرسمية — مدخل إلى بايثون: أعداد ونصوص وقوائم (python.org)', 'https://docs.python.org/release/3.9.20/tutorial/introduction.html'],
    ['أساسيات البرمجة بلغة بايثون، سنة أولى جذع مشترك — جامعة الوادي (مصدر رسمي جامعي)', 'https://e-learning.univ-eloued.dz/course/index.php?categoryid=149'],
    ['أساسيات البرمجة بالبايثون 2، سداسي ثانٍ — جامعة الأغواط (مصدر رسمي جامعي)', 'https://e-learning.lagh-univ.dz/course/index.php?categoryid=4219&lang=ar'],
    ['مطبوعة Python Programming وفق برنامج وزارة التعليم العالي — جامعة تيارت (PDF رسمي)', 'https://fsa.univ-tiaret.dz/images/doc/COURS/Polycopie-PythonProgramming.pdf'],
  ]],
  [/اقتصاد جزئي/, [
    ['مطبوعة محاضرات في الاقتصاد الجزئي مع أمثلة محلولة — جامعة سكيكدة (PDF)', 'http://dspace.univ-skikda.dz:4000/bitstreams/51b7d6a2-bc7e-46f7-a08f-e8fbe163c3dd/download'],
    ['مطبوعة بيداغوجية في الاقتصاد الجزئي 1 — جامعة الأمير عبد القادر قسنطينة (PDF)', 'http://dspace.univ-emir-constantine.edu.dz/jspui/bitstream/123456789/5815/1/%d9%85%d8%b7%d8%a8%d9%88%d8%b9%d8%a9%20%d8%a7%d9%82%d8%aa%d8%b5%d8%a7%d8%af%20%d8%ac%d8%b2%d8%a6%d9%8a%201.pdf'],
    ['مطبوعة الاقتصاد الجزئي — جامعة وهران 2 (PDF)', 'https://ds.univ-oran2.dz:8443/bitstream/123456789/6260/1/POLYCOPIE-9-marscomit%c3%a9%20du%20depart-convertiPDF.pdf'],
  ]],
  [/اقتصاد كلي/, [
    ['مطبوعة الاقتصاد الكلي 2: دروس وتمارين محلولة — جامعة تبسة (PDF)', 'http://oldspace.univ-tebessa.dz:8080/xmlui/bitstream/handle/123456789/12458/%d8%a7%d9%84%d8%a7%d9%82%d8%aa%d8%b5%d8%a7%d8%af%20%d8%a7%d9%84%d9%83%d9%84%d9%8a%202%20%d8%af%d8%b1%d9%88%d8%b3%20%d9%88%d8%aa%d9%85%d8%a7%d8%b1%d9%8a%d9%86%20%d9%85%d8%ad%d9%84%d9%88%d9%84%d8%a9%20.pdf?sequence=1&isAllowed=y'],
  ]],
  [/محاسبة مالية|تسيير مالي|تحليل مالي/, [
    ['سلسلة الميزانية المالية ورأس المال العامل FRng وBFR وTN — جامعة بسكرة (PDF)', 'http://archive.univ-biskra.dz/moodle2023/pluginfile.php/610168/mod_resource/content/1/%D8%AD%D9%84%20%D8%A7%D9%84%D8%B3%D9%84%D8%B3%D8%A9%20%D8%A7%D9%84%D8%A3%D9%88%D9%84%D9%89.pdf'],
  ]],
  [/رياضيات مالية/, [
    ['مطبوعة الرياضيات المالية لطلبة السنة الثانية ليسانس — جامعة الجزائر 3 (PDF)', 'https://dspace.univ-alger3.dz/jspui/bitstream/123456789/9066/1/%d9%85%d8%b7%d8%a8%d9%88%d8%b9%d8%a9%20%d8%a7%d9%84%d8%b1%d9%8a%d8%a7%d8%b6%d9%8a%d8%a7%d8%aa%20%d8%a7%d9%84%d9%85%d8%a7%d9%84%d9%8a%d8%a9.pdf'],
    ['محاضرات في الرياضيات المالية: دروس وتمارين محلولة — جامعة الجزائر 3 (PDF)', 'https://dspace.univ-alger3.dz/jspui/bitstream/123456789/7810/1/%d9%85%d8%b7%d8%a8%d9%88%d8%b9%d8%a9%20%d9%81%d9%8a%20%d8%a7%d9%84%d8%b1%d9%8a%d8%a7%d8%b6%d9%8a%d8%a7%d8%aa%20%d8%a7%d9%84%d9%85%d8%a7%d9%84%d9%8a%d8%a9506.pdf'],
    ['مطبوعة الرياضيات المالية لأقسام المحاسبة والتسيير والتجارية والاقتصادية — جامعة الجزائر 3 (PDF)', 'https://dspace.univ-alger3.dz/jspui/bitstream/123456789/10475/1/%d9%85%d8%b7%d8%a8%d9%88%d8%b9%d8%a9%20%d8%b7%d8%a7%d9%84%d9%85%20%d8%b2%d9%8a%d9%86%20%d8%a7%d9%84%d8%af%d9%8a%d9%86%20%d8%a7%d9%84%d8%b1%d9%8a%d8%a7%d8%b6%d9%8a%d8%a7%d8%aa%20%d8%a7%d9%84%d9%85%d8%a7%d9%84%d9%8a%d8%a9.pdf'],
  ]],
  [/مالية المؤسسة|اختيار الاستثمار|تقييم المشاريع/, [
    ['معايير تقييم واختيار الاستثمارات VAN وTRI — جامعة بسكرة (PDF)', 'http://archive.univ-biskra.dz/moodle2020/pluginfile.php/332751/mod_resource/content/1/%D8%A7%D9%84%D9%81%D8%B5%D9%84%20%D8%A7%D9%84%D8%B1%D8%A7%D8%A8%D8%B9%20%D9%85%D8%B9%D8%A7%D9%8A%D9%8A%D8%B1%20%D8%AA%D9%82%D9%8A%D9%8A%D9%85%20%D9%88%D8%A7%D8%AE%D8%AA%D9%8A%D8%A7%D8%B1%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%AB%D9%85%D8%A7%D8%B1%D8%A7%D8%AA.pdf'],
    ['محاضرة تقييم المشاريع: VAN وTRI — جامعة البليدة 2 (PDF)', 'https://elearning.univ-blida2.dz/pluginfile.php/245220/mod_resource/content/1/المحاضرة 09.pdf?forcedownload=1'],
  ]],
];

export function curatedLinks(mod) {
  const hit = CURATED.find(([re]) => re.test(mod.name));
  return hit ? hit[1].map(([label, url]) => ({ label, url, kind: 'direct' })) : [];
}

// Smart direct search links generated from the module name for EVERY module.
export function moduleExternalLinks(mod) {
  const n = mod.name;
  return [
    ...curatedLinks(mod),
    { label: `تنزيل مطبوعة ${n} PDF`, url: google(`filetype:pdf مطبوعة ${n} جامعة الجزائر`), kind: 'pdf' },
    { label: `محاضرات ${n} PDF من الجامعات الجزائرية`, url: google(`filetype:pdf محاضرات ${n} جامعة`), kind: 'pdf' },
    { label: `ملفات ${n} في مواقع الجامعات الجزائرية`, url: google(`"${n}" محاضرات site:dz`), kind: 'uni' },
    { label: `دروس وتمارين محلولة في ${n}`, url: google(`filetype:pdf دروس وتمارين محلولة ${n}`), kind: 'pdf' },
    { label: `محاضرات فيديو في ${n}`, url: `https://www.youtube.com/results?search_query=${enc(`محاضرات ${n} جامعة الجزائر`)}`, kind: 'video' },
    { label: `بحوث ومقالات في ${n} — Google Scholar`, url: `https://scholar.google.com/scholar?q=${enc(n)}`, kind: 'scholar' },
    { label: `منشورات ${n} في المجلات العلمية الجزائرية ASJP`, url: google(`site:asjp.cerist.dz ${n}`), kind: 'asjp' },
    { label: `برنامج ${n} الرسمي — وزارة التعليم العالي`, url: google(`site:mesrs.dz ${n} progression`), kind: 'official' },
  ];
}

// «مطبوعات فيها القوانين» links for the laws summary.
export function lawPolycopieLinks(mod) {
  const n = mod.name;
  return [
    ...curatedLinks(mod),
    { label: `مطبوعة ${n} فيها القوانين PDF`, url: google(`filetype:pdf مطبوعة ${n} قوانين ملخص`), kind: 'pdf' },
    { label: `ملخص قوانين ${n} PDF`, url: google(`"ملخص قوانين" ${n} filetype:pdf`), kind: 'pdf' },
    { label: `قوانين ورموز ${n} في مطبوعات الجامعات`, url: google(`filetype:pdf ${n} الرموز القوانين جامعة site:dz`), kind: 'uni' },
    { label: `مقالات فيها قوانين ${n} — ASJP`, url: google(`site:asjp.cerist.dz ${n} قوانين`), kind: 'asjp' },
  ];
}

// ---- سلاسل TD وحلولها + امتحانات PDF من الجامعات (v2.8) ----
// Curated direct PDFs verified live (HTTP 200) on university domains.
export const SERIES_NOTE = 'سلاسل أعمال موجهة (TD) وحلولها من مواقع الجامعات الجزائرية، وروابط بحث موجهة باسم المقياس لتنزيل سلاسل وحلول PDF. الملفات ملك للجامعات وأساتذتها؛ تحقق من أستاذك فالسلاسل تختلف بين الجامعات والسنوات.';
export const EXAMS_NOTE = 'مواضيع امتحانات وإجابات نموذجية من مواقع الجامعات الجزائرية، وروابط بحث موجهة باسم المقياس لتنزيل امتحانات PDF مع الحل. الملفات ملك للجامعات وأساتذتها؛ تحقق من برنامج جامعتك وسنة الامتحان.';
const SERIES_CURATED = [
  [/اقتصاد جزئي/, [
    ['حلول تمارين سلسلة توازن المنتج في المنافسة التامة — جامعة الجزائر 3 (PDF)', 'https://portail.univ-alger3.dz/uploads/2024/04/1713976126.pdf'],
    ['تمارين الاقتصاد الجزئي 1 مع الحلول — جامعة تلمسان (PDF)', 'https://elearn.univ-tlemcen.dz/pluginfile.php/269543/mod_resource/content/1/coursmicro1_paper%20chap01.pdf'],
    ['تمارين محلولة في الاقتصاد الجزئي 1 — جامعة خميس مليانة (PDF)', 'http://moodle.univ-dbkm.dz/pluginfile.php/52367/mod_resource/content/1/Salhi%20Selma.pdf'],
  ]],
  [/محاسبة مالية|محاسبة عامة/, [
    ['حل سلسلة التمارين رقم 01 في المحاسبة العامة 1 — جامعة بسكرة (PDF)', 'http://archive.univ-biskra.dz/moodle2020/pluginfile.php/301049/mod_resource/content/1/1.pdf'],
  ]],
  [/إحصاء/, [
    ['سلسلة التمارين 01 في الإحصاء الوصفي مع حلولها — جامعة بسكرة (PDF)', 'http://archive.univ-biskra.dz/moodle2021/pluginfile.php/407679/mod_resource/content/1/%D8%A7%D9%84%D8%B3%D9%84%D8%B3%D9%84%D8%A9%2001%20%D9%85%D8%B9%20%D8%AD%D9%84%D9%88%D9%84%D9%87%D8%A7.pdf'],
  ]],
];
const EXAMS_CURATED = [
  [/رياضيات مالية/, [
    ['الإجابة النموذجية لامتحان الرياضيات المالية — جامعة أم البواقي (PDF)', 'https://www.univ-oeb.dz/fsecg/wp-content/uploads/2023/05/الاجابة-النموذجية-للرياضيات-مالية-2023.pdf'],
    ['التصحيح النموذجي لامتحان الرياضيات المالية — المركز الجامعي تيبازة (PDF)', 'https://segc.cu-tipaza.dz/wp-content/uploads/2023/05/التصحيح-النموذجي-لامتحان-الدورة-العادية-في-مقياس-الرياضيات-المالية-13.pdf'],
  ]],
  [/تسويق(?!.*رقمي|.*استراتيجي)/, [
    ['امتحان التسويق مع الإجابة النموذجية — جامعة بسكرة (ملف جامعي)', 'http://archive.univ-biskra.dz/moodle2022/pluginfile.php/544543/mod_resource/content/1/Exam2019%20Marketing.docx'],
  ]],
  [/جباية/, [
    ['امتحان جباية المؤسسة مع التصحيح النموذجي — جامعة أم البواقي (PDF)', 'https://www.univ-oeb.dz/fsecg/wp-content/uploads/2025/01/ثالثة-محاسبة-جباية-المؤسسة-2024-2025.pdf'],
  ]],
];
const curatedFrom = (table, mod) => {
  const hit = table.find(([re]) => re.test(mod.name));
  return hit ? hit[1].map(([label, url]) => ({ label, url, kind: 'direct' })) : [];
};
export function moduleSeriesLinks(mod) {
  const n = mod.name;
  return [
    ...curatedFrom(SERIES_CURATED, mod),
    { label: `سلسلة تمارين ${n} PDF من الجامعات`, url: google(`filetype:pdf "سلسلة" تمارين ${n} جامعة الجزائر`), kind: 'pdf' },
    { label: `حلول سلاسل ${n} PDF`, url: google(`filetype:pdf حلول سلسلة ${n}`), kind: 'pdf' },
    { label: `سلاسل ${n} في مواقع الجامعات الجزائرية`, url: google(`"${n}" سلسلة تمارين site:dz`), kind: 'uni' },
    { label: `TD ${n} corrigé — أعمال موجهة مع التصحيح`, url: google(`filetype:pdf TD corrigé ${n} université Algérie`), kind: 'pdf' },
    { label: `تمارين محلولة في ${n} PDF`, url: google(`filetype:pdf تمارين محلولة ${n} جامعة`), kind: 'pdf' },
  ];
}
export function moduleExamLinks(mod) {
  const n = mod.name;
  return [
    ...curatedFrom(EXAMS_CURATED, mod),
    { label: `امتحانات ${n} PDF من الجامعات`, url: google(`filetype:pdf امتحان ${n} جامعة الجزائر`), kind: 'pdf' },
    { label: `موضوع امتحان ${n} مع الحل PDF`, url: google(`filetype:pdf "موضوع امتحان" ${n} الحل`), kind: 'pdf' },
    { label: `الإجابة النموذجية لامتحان ${n}`, url: google(`filetype:pdf "الإجابة النموذجية" امتحان ${n} site:dz`), kind: 'uni' },
    { label: `امتحان استدراكي ${n} مع الحل`, url: google(`filetype:pdf امتحان استدراكي ${n} تصحيح`), kind: 'pdf' },
    { label: `Examen ${n} corrigé — مواضيع بالفرنسية`, url: google(`filetype:pdf examen corrigé ${n} université Algérie`), kind: 'pdf' },
  ];
}

// ---- مراجع وكتب وبحث (v3.0) — جميع المقاييس ----
// Omar: «دير جميع مقاييس مراجع وكتب وكل ما يتعلق ببحث»
// Every module gets the «مراجع وكتب وبحث» tab: field book bank + ASJP
// journals for its field + verified direct مطبوعات + smart search links +
// APA examples + downloadable references PDF. Research modules keep the
// deeper methodology set on top of their field bank.
export const REFS_NOTE = 'مراجع وكتب وكل ما يتعلق بالبحث في هذا المقياس: كتب معروفة في مجاله، مجلات علمية جزائرية محكمة (منصة ASJP)، مطبوعات جامعية PDF موثقة حيث وجدت، وروابط بحث موجهة باسم المقياس والتخصص. الكتب والمجلات والمطبوعات ملك لمؤلفيها وناشريها؛ نربط لصفحاتها الرسمية ولا نعيد نشرها، وتحقّق من أستاذك في أسلوب التوثيق المطلوب في جامعتك.';
export const RESEARCH_REFS_NOTE = REFS_NOTE;
import { isResearchModule } from './catalog.js';
export { isResearchModule };
// Curated methodology books: author/title verified; year/publisher only where
// verified by search (أنجرس 2006 دار القصبة؛ دليو 2021 جامعة الجزائر 3).
export const RESEARCH_BOOKS = [
  ['موريس أنجرس', 'منهجية البحث العلمي في العلوم الإنسانية: تدريبات عملية', 'ترجمة بوزيد صحراوي وكمال بوشرف وسعيد سبعون، إشراف مصطفى ماضي — دار القصبة، الجزائر 2006'],
  ['فضيل دليو', 'مدخل إلى منهجية البحث العلمي', 'جامعة الجزائر 3 — طبعة إلكترونية مفتوحة 2021'],
  ['عامر مصباح', 'منهجية البحث في العلوم السياسية والإعلام', 'ديوان المطبوعات الجامعية، الجزائر'],
  ['محمد عبيدات وآخرون', 'منهجية البحث العلمي: القواعد والمراحل والتطبيقات', 'مرجع عربي في خطوات البحث وأدواته'],
  ['جون كريسويل (John W. Creswell)', 'تصميم البحث: المنهج الكيفي والكمي والمختلط (Research Design)', 'مرجع عالمي في تصميم البحوث الكمية والكيفية والمختلطة'],
  ['Saunders, Lewis & Thornhill', 'Research Methods for Business Students', 'مرجع منهجية البحث في إدارة الأعمال والتسيير'],
  ['Thiétart et al.', 'Méthodes de recherche en management', 'مرجع فرنسي في منهجية البحث في التسيير'],
  ['Quivy & Van Campenhoudt', 'Manuel de recherche en sciences sociales', 'مرجع فرنسي في منهجية البحث في العلوم الاجتماعية'],
];
// Algerian peer-reviewed journals on ASJP (ids verified live, HTTP 200).
export const RESEARCH_JOURNALS = [
  ['المنصة الجزائرية للمجلات العلمية ASJP — كل المجلات', 'https://www.asjp.cerist.dz/', 'منصة وطنية للمجلات العلمية الجزائرية المحكمة'],
  ['مجلة العلوم الاقتصادية وعلوم التسيير — جامعة سطيف 1', 'https://www.asjp.cerist.dz/en/PresentationRevue/63', 'اقتصاد وتسيير'],
  ['مجلة علوم الاقتصاد والتسيير والتجارة (معهد العلوم الاقتصادية) — جامعة الجزائر 3', 'https://www.asjp.cerist.dz/en/PresentationRevue/258', 'اقتصاد وتسيير وتجارة'],
  ['مجلة الباحث الاقتصادي — جامعة سكيكدة', 'https://www.asjp.cerist.dz/en/PresentationRevue/85', 'اقتصاد وعلوم إدارية وتسويق ومحاسبة'],
  ['مجلة اقتصاد المال والأعمال — المركز الجامعي ميلة', 'https://www.asjp.cerist.dz/en/PresentationRevue/109', 'مالية ومحاسبة وتسويق وإدارة أعمال'],
  ['مجلة الدراسات المالية والمحاسبية والإدارية — جامعة أم البواقي', 'https://www.asjp.cerist.dz/en/PresentationRevue/58', 'مالية ومحاسبة وإدارة'],
  ['المجلة الجزائرية للدراسات المحاسبية والمالية — جامعة ورقلة', 'https://www.asjp.cerist.dz/en/PresentationRevue/328', 'محاسبة ومالية'],
  ['مجلة العلوم الاقتصادية — جامعة سيدي بلعباس', 'https://www.asjp.cerist.dz/en/PresentationRevue/341', 'اقتصاد وتسيير وتسويق'],
];
// Direct university مطبوعات منهجية البحث PDF verified live (HTTP 200).
export const RESEARCH_DIRECT_PDFS = [
  ['مطبوعة بيداغوجية في منهجية البحث العلمي — جامعة الجزائر 3 (PDF)', 'https://dspace.univ-alger3.dz/jspui/bitstream/123456789/10748/3/%d8%a7%d9%84%d9%85%d8%b7%d8%a8%d9%88%d8%b9%d8%a9%20%d8%a7%d9%84%d8%a8%d9%8a%d8%af%d8%a7%d8%ba%d9%88%d8%ac%d9%8a%d8%a9%20%d9%84%d9%84%d8%af%d9%83%d8%aa%d9%88%d8%b1%d9%82%d8%a7%d8%b3%d9%85%20%d8%a7%d9%84%d9%86%d8%b3%d8%ae%d8%a9%20%d8%a7%d9%84%d8%a7%d8%ae%d9%8a%d8%b1%d8%a9..pdf'],
  ['مطبوعة منهجية البحث في العلوم السياسية — جامعة الجزائر 3 (PDF)', 'http://dspace.univ-alger3.dz/jspui/bitstream/123456789/6428/1/%D9%85%D8%B7.419.pdf'],
];
export const APA_EXAMPLES = [
  'كتاب: أنجرس، م. (2006). منهجية البحث العلمي في العلوم الإنسانية: تدريبات عملية (ترجمة ب. صحراوي وآخرين). دار القصبة.',
  'مقال في مجلة: اسم المؤلف. (السنة). عنوان المقال. اسم المجلة، المجلد(العدد)، الصفحات. رابط ASJP للمقال.',
  'مذكرة تخرج: اسم الطالب. (السنة). عنوان المذكرة [مذكرة ماستر، اسم الجامعة]. مستودع الجامعة الرقمي.',
  'موقع إلكتروني: اسم الجهة. (السنة). عنوان الصفحة. الرابط',
  'داخل النص: (أنجرس، 2006) أو أنجرس (2006)؛ وعند ثلاثة مؤلفين فأكثر: (عبيدات وآخرون، السنة).',
];
export function moduleResearchRefs(mod) { return moduleRefs(mod); }

// ---- Field book banks (v3.0): real well-known books per field ----
// Author/title are established references; detail is descriptive only —
// year/publisher are stated solely where verified (methodology bank above).
// Field key = lawBankKeyFor(mod), the same classification as laws.
export const FIELD_LABELS = {
  micro: 'الاقتصاد الجزئي', macro: 'الاقتصاد الكلي والاقتصاد العام',
  accounting: 'المحاسبة والتدقيق', finance: 'المالية والبنوك والأسواق',
  finmath: 'الرياضيات المالية', tax: 'الجباية والمالية العمومية',
  marketing: 'التسويق والتجارة', management: 'التسيير وإدارة الأعمال',
  law: 'القانون', stats: 'الإحصاء والاقتصاد القياسي',
  math: 'الرياضيات وبحوث العمليات', method: 'منهجية البحث',
  it: 'الإعلام الآلي ونظم المعلومات', language: 'اللغات الأجنبية',
  general: 'الاقتصاد والتسيير — مراجع عامة',
  python: 'أساسيات البرمجة بلغة بايثون', history: 'تاريخ وقائع الجزائر',
};
export const FIELD_BOOKS = {
  micro: [
    ['N. Gregory Mankiw', 'مبادئ الاقتصاد (Principles of Economics)', 'مدخل جامعي شامل للاقتصاد الجزئي والكلي'],
    ['Hal R. Varian', 'الاقتصاد الجزئي المتوسط (Intermediate Microeconomics)', 'مرجع نظرية المستهلك والمنتج وتوازن السوق'],
    ['Robert S. Pindyck & Daniel L. Rubinfeld', 'الاقتصاد الجزئي (Microeconomics)', 'تطبيقات نظرية الأسواق والاحتكار والمنافسة'],
    ['Paul A. Samuelson & William D. Nordhaus', 'الاقتصاد (Economics)', 'مرجع كلاسيكي في مبادئ الاقتصاد'],
    ['Paul Krugman & Robin Wells', 'الاقتصاد الجزئي (Microeconomics)', 'شرح مبسط بنماذج وأمثلة تطبيقية'],
    ['Walter Nicholson & Christopher Snyder', 'النظرية الاقتصادية الجزئية (Microeconomic Theory)', 'مرجع متقدم في التحليل الجزئي الرياضي'],
  ],
  macro: [
    ['Olivier Blanchard', 'الاقتصاد الكلي (Macroeconomics)', 'النمو والبطالة والتضخم والسياسات الاقتصادية'],
    ['N. Gregory Mankiw', 'الاقتصاد الكلي (Macroeconomics)', 'نماذج التوازن الكلي والدورات الاقتصادية'],
    ['Andrew B. Abel, Ben S. Bernanke & Dean Croushore', 'الاقتصاد الكلي (Macroeconomics)', 'تحليل كلي حديث بالبيانات'],
    ['Rüdiger Dornbusch, Stanley Fischer & Richard Startz', 'الاقتصاد الكلي (Macroeconomics)', 'مرجع في السياستين النقدية والمالية'],
    ['Michael Burda & Charles Wyplosz', 'الاقتصاد الكلي: نص أوروبي (Macroeconomics: A European Text)', 'مقاربة أوروبية للاقتصاد الكلي المفتوح'],
    ['Paul Krugman & Maurice Obstfeld', 'الاقتصاد الدولي (International Economics)', 'التجارة الدولية والمالية الدولية وسعر الصرف'],
  ],
  accounting: [
    ['Jerry J. Weygandt, Paul D. Kimmel & Donald E. Kieso', 'المحاسبة المالية (Financial Accounting)', 'أساسيات المحاسبة المالية والقوائم المالية'],
    ['Charles T. Horngren', 'محاسبة التكاليف (Cost Accounting)', 'مرجع محاسبة التكاليف والتسيير'],
    ['Robert Libby, Patricia Libby & Frank Hodge', 'المحاسبة المالية (Financial Accounting)', 'تحليل القوائم المالية وقرارات المستثمرين'],
    ['Belverd E. Needles, Marian Powers & Susan V. Crosson', 'مبادئ المحاسبة (Principles of Accounting)', 'مدخل شامل للمحاسبة المالية والإدارية'],
    ['IFRS Foundation', 'المعايير الدولية لإعداد التقارير المالية (IFRS)', 'النص الرسمي لمعايير IAS/IFRS'],
    ['Alvin A. Arens, Randal J. Elder & Mark S. Beasley', 'التدقيق وخدمات التأكيد (Auditing and Assurance Services)', 'مرجع التدقيق الخارجي والرقابة الداخلية'],
  ],
  finance: [
    ['Richard A. Brealey, Stewart C. Myers & Franklin Allen', 'مبادئ مالية المؤسسة (Principles of Corporate Finance)', 'قرارات الاستثمار والتمويل وتقييم المشاريع'],
    ['Stephen A. Ross, Randolph W. Westerfield & Bradford D. Jordan', 'أساسيات مالية المؤسسة (Corporate Finance)', 'مالية المؤسسة والأسواق المالية'],
    ['Zvi Bodie, Alex Kane & Alan J. Marcus', 'الاستثمارات (Investments)', 'المحافظ المالية وتقييم الأصول والمخاطر'],
    ['Aswath Damodaran', 'تقييم الاستثمارات (Investment Valuation)', 'تقييم المؤسسات والأصول المالية'],
    ['Jonathan Berk & Peter DeMarzo', 'مالية المؤسسة (Corporate Finance)', 'قيمة الزمن للنقود والمخاطر والعائد'],
    ['John C. Hull', 'الخيارات والعقود المستقبلية والمشتقات (Options, Futures, and Other Derivatives)', 'مرجع المشتقات المالية وإدارة المخاطر'],
  ],
  finmath: [
    ['Stephen G. Kellison', 'نظرية الفائدة (The Theory of Interest)', 'مرجع الفائدة البسيطة والمركبة والدفعات والقروض'],
    ['Samuel A. Broverman', 'رياضيات الاستثمار والائتمان (Mathematics of Investment and Credit)', 'الفائدة والخصم واستهلاك القروض'],
    ['Joseph H. T. Kim', 'الرياضيات المالية (Financial Mathematics)', 'تطبيقات الفائدة والدفعات وتقييم السندات'],
    ['Wai-Sum Chan & Yiu-Kuen Tse', 'الرياضيات المالية للاكتواريين (Financial Mathematics for Actuaries)', 'الدفعات والقروض وتقييم التدفقات'],
    ['Richard A. Brealey, Stewart C. Myers & Franklin Allen', 'مبادئ مالية المؤسسة (Principles of Corporate Finance)', 'القيمة الحالية VAN ومعدل العائد الداخلي TRI'],
    ['Jonathan Berk & Peter DeMarzo', 'مالية المؤسسة (Corporate Finance)', 'قيمة الزمن للنقود والدفعات الثابتة'],
  ],
  tax: [
    ['المديرية العامة للضرائب — الجزائر', 'قانون الضرائب المباشرة والرسوم المماثلة', 'النص الرسمي لضرائب الدخل والأرباح في الجزائر'],
    ['المديرية العامة للضرائب — الجزائر', 'قانون الرسوم على رقم الأعمال', 'النص الرسمي للرسم على القيمة المضافة TVA في الجزائر'],
    ['الجمهورية الجزائرية', 'قوانين المالية السنوية', 'النسب والجداول الجبائية تتغير كل سنة بقانون المالية'],
    ['Harvey S. Rosen & Ted Gayer', 'المالية العمومية (Public Finance)', 'الضرائب والنفقات العمومية وتحليل السياسات الجبائية'],
    ['Joseph E. Stiglitz', 'اقتصاد القطاع العام (Economics of the Public Sector)', 'دور الدولة والضرائب والإنفاق العام'],
    ['Richard A. Musgrave & Peggy B. Musgrave', 'المالية العمومية في النظرية والتطبيق (Public Finance in Theory and Practice)', 'مرجع كلاسيكي في المالية العمومية والجباية'],
  ],
  marketing: [
    ['Philip Kotler & Kevin Lane Keller', 'إدارة التسويق (Marketing Management)', 'مرجع إدارة التسويق والاستراتيجيات التسويقية'],
    ['Philip Kotler & Gary Armstrong', 'مبادئ التسويق (Principles of Marketing)', 'مدخل شامل لأساسيات التسويق'],
    ['Michael R. Solomon', 'سلوك المستهلك (Consumer Behavior)', 'دراسة سلوك المستهلك وقرارات الشراء'],
    ['Christopher Lovelock & Jochen Wirtz', 'تسويق الخدمات (Services Marketing)', 'تسويق الخدمات وتجربة الزبون'],
    ['Naresh K. Malhotra', 'بحوث التسويق (Marketing Research)', 'منهجية بحوث التسويق وتحليل البيانات'],
    ['David A. Aaker', 'بناء العلامات التجارية القوية (Building Strong Brands)', 'إدارة العلامة التجارية وقيمتها'],
  ],
  management: [
    ['Stephen P. Robbins & Mary Coulter', 'الإدارة (Management)', 'وظائف الإدارة والتخطيط والتنظيم والقيادة'],
    ['Peter F. Drucker', 'ممارسة الإدارة (The Practice of Management)', 'مرجع كلاسيكي في فكر التسيير'],
    ['Michael E. Porter', 'الاستراتيجية التنافسية (Competitive Strategy)', 'تحليل المنافسة والميزة التنافسية'],
    ['Robert S. Kaplan & David P. Norton', 'بطاقة الأداء المتوازن (The Balanced Scorecard)', 'قياس الأداء الاستراتيجي للمؤسسات'],
    ['Gary Dessler', 'إدارة الموارد البشرية (Human Resource Management)', 'التوظيف والتكوين وتقييم الأداء'],
    ['Harold Kerzner', 'إدارة المشاريع (Project Management)', 'تخطيط المشاريع ومتابعتها وتقييمها'],
  ],
  law: [
    ['الجمهورية الجزائرية', 'القانون التجاري الجزائري', 'النص الرسمي للأعمال التجارية والشركات والأوراق التجارية'],
    ['الجمهورية الجزائرية', 'القانون المدني الجزائري', 'العقود والالتزامات والمسؤولية المدنية'],
    ['الجمهورية الجزائرية', 'قانون العمل والتشريعات الاجتماعية', 'علاقات العمل وحقوق العمال والضمان الاجتماعي'],
    ['الجمهورية الجزائرية', 'قانون الإجراءات المدنية والإدارية', 'إجراءات التقاضي أمام الجهات القضائية'],
    ['الجمهورية الجزائرية', 'قانون المنافسة والممارسات التجارية', 'حماية المنافسة والمستهلك في السوق الجزائرية'],
    ['الجمهورية الجزائرية', 'قانون الاستثمار', 'الإطار القانوني لتشجيع الاستثمار في الجزائر'],
  ],
  stats: [
    ['Damodar N. Gujarati & Dawn C. Porter', 'الاقتصاد القياسي الأساسي (Basic Econometrics)', 'مرجع الانحدار والاقتصاد القياسي التطبيقي'],
    ['Jeffrey M. Wooldridge', 'مدخل إلى الاقتصاد القياسي (Introductory Econometrics)', 'تحليل الانحدار والبيانات المقطعية والزمنية'],
    ['David S. Moore, George P. McCabe & Bruce A. Craig', 'مدخل إلى ممارسة الإحصاء (Introduction to the Practice of Statistics)', 'الإحصاء الوصفي والاستدلال الإحصائي'],
    ['Sheldon M. Ross', 'مدخل إلى الاحتمالات (A First Course in Probability)', 'نظرية الاحتمالات والمتغيرات العشوائية'],
    ['Douglas C. Montgomery & George C. Runger', 'الإحصاء التطبيقي والاحتمالات للمهندسين (Applied Statistics and Probability for Engineers)', 'تطبيقات إحصائية واختبارات الفرضيات'],
    ['William H. Greene', 'التحليل القياسي (Econometric Analysis)', 'مرجع متقدم في الاقتصاد القياسي'],
  ],
  math: [
    ['James Stewart', 'التفاضل والتكامل (Calculus)', 'مرجع التحليل الرياضي والدوال والمشتقات والتكامل'],
    ['Knut Sydsæter & Peter J. Hammond', 'الرياضيات للتحليل الاقتصادي (Mathematics for Economic Analysis)', 'رياضيات موجهة لطلبة الاقتصاد والتسيير'],
    ['Carl P. Simon & Lawrence Blume', 'الرياضيات للاقتصاديين (Mathematics for Economists)', 'الجبر الخطي والأمثلية في الاقتصاد'],
    ['Alpha C. Chiang & Kevin Wainwright', 'الطرق الأساسية في الاقتصاد الرياضي (Fundamental Methods of Mathematical Economics)', 'التحليل الاقتصادي بالنماذج الرياضية'],
    ['David C. Lay, Steven R. Lay & Judi J. McDonald', 'الجبر الخطي وتطبيقاته (Linear Algebra and Its Applications)', 'المصفوفات والفضاءات المتجهية'],
    ['Hamdy A. Taha', 'بحوث العمليات: مدخل (Operations Research: An Introduction)', 'البرمجة الخطية ونماذج الأمثلية'],
  ],
  method: RESEARCH_BOOKS,
  it: [
    ['Kenneth C. Laudon & Jane P. Laudon', 'نظم المعلومات الإدارية (Management Information Systems)', 'نظم المعلومات في المؤسسات والأعمال الرقمية'],
    ['Andrew S. Tanenbaum & David J. Wetherall', 'شبكات الحاسوب (Computer Networks)', 'مرجع شبكات الحاسوب والإنترنت'],
    ['Abraham Silberschatz, Henry F. Korth & S. Sudarshan', 'مفاهيم نظم قواعد البيانات (Database System Concepts)', 'قواعد البيانات ولغة SQL'],
    ['Stuart Russell & Peter Norvig', 'الذكاء الاصطناعي: مقاربة حديثة (Artificial Intelligence: A Modern Approach)', 'مرجع الذكاء الاصطناعي وتعلم الآلة'],
    ['Ian Sommerville', 'هندسة البرمجيات (Software Engineering)', 'تطوير البرمجيات وإدارة مشاريعها'],
    ['Ramesh Sharda, Dursun Delen & Efraim Turban', 'ذكاء الأعمال والتحليلات (Business Intelligence and Analytics)', 'تحليل البيانات ودعم اتخاذ القرار'],
  ],
  language: [
    ['Raymond Murphy', 'قواعد اللغة الإنجليزية قيد الاستعمال (English Grammar in Use)', 'مرجع قواعد الإنجليزية لطلبة الجامعة'],
    ['Michael Swan', 'الاستعمال العملي للإنجليزية (Practical English Usage)', 'دليل استعمال الإنجليزية الصحيح'],
    ['Betty Schrampfer Azar', 'فهم واستعمال قواعد الإنجليزية (Understanding and Using English Grammar)', 'تمارين قواعد الإنجليزية بمستويات متدرجة'],
    ['Michael McCarthy & Felicity O’Dell', 'المفردات الإنجليزية قيد الاستعمال (English Vocabulary in Use)', 'تنمية الرصيد اللغوي الإنجليزي'],
    ['Bescherelle', 'فن تصريف الأفعال الفرنسية (L’art de conjuguer)', 'مرجع تصريف الأفعال في اللغة الفرنسية'],
    ['Maurice Grevisse & André Goosse', 'الاستعمال الجيد للفرنسية (Le bon usage)', 'مرجع قواعد اللغة الفرنسية'],
  ],
  python: [
    ['Python Software Foundation', 'وثائق بايثون الرسمية والدليل التعليمي (docs.python.org)', 'المصدر الرسمي لصياغة لغة بايثون ودوالها'],
    ['جامعة الوادي', 'أساسيات البرمجة بلغة بايثون — سنة أولى جذع مشترك', 'برنامج جامعي رسمي: متغيرات وشروط وحلقات ودوال وملفات'],
    ['جامعة الأغواط', 'أساسيات البرمجة بالبايثون 2 — سداسي ثانٍ', 'برنامج جامعي رسمي: NumPy وPandas وMatplotlib وstatsmodels'],
    ['جامعة تيارت', 'مطبوعة Python Programming وفق برنامج وزارة التعليم العالي', 'مطبوعة جامعية رسمية في برمجة بايثون'],
    ['جامعة سوق أهراس', 'أساسيات البرمجة بالبايثون 1 — سداسي أول', 'مساق جامعي رسمي في الخوارزميات وأساسيات البرمجة'],
    ['Python Software Foundation', 'مرجع مكتبة بايثون القياسية (docs.python.org)', 'المصدر الرسمي لدوال ووحدات بايثون القياسية'],
  ],
  history: [
    ['جامعة غليزان', 'مطبوعة تاريخ الجزائر العام — سنة أولى جذع مشترك', 'مطبوعة بيداغوجية جامعية رسمية من ما قبل التاريخ إلى ما بعد الاستقلال'],
    ['جامعة سطيف 2', 'مطبوعة تاريخ الجزائر السياسي — سنة أولى جذع مشترك', 'مطبوعة جامعية رسمية: عثماني واحتلال ومقاومة وحركة وطنية وثورة'],
    ['جامعة بشار', 'برنامج Histoire de l\'Algérie — سداسي أول', 'برنامج جامعي رسمي في تاريخ الجزائر السياسي والاجتماعي والثقافي'],
    ['وزارة التعليم العالي والبحث العلمي', 'ستينية استقلال الجزائر', 'مصدر وزاري رسمي حول استقلال 5 جويلية 1962'],
    ['وزارة التعليم العالي والبحث العلمي', 'يوم الطالب 19 ماي 1956', 'مصدر وزاري رسمي حول إضراب الطلبة والتحاقهم بالثورة'],
    ['جامعة المسيلة', 'مطبوعة تاريخ الجزائر العام — سنة أولى علوم إنسانية', 'مطبوعة جامعية رسمية في مراحل تاريخ الجزائر'],
  ],
  general: [
    ['Paul A. Samuelson & William D. Nordhaus', 'الاقتصاد (Economics)', 'مرجع كلاسيكي في مبادئ الاقتصاد'],
    ['N. Gregory Mankiw', 'مبادئ الاقتصاد (Principles of Economics)', 'مدخل جامعي شامل للاقتصاد'],
    ['Stephen P. Robbins & Mary Coulter', 'الإدارة (Management)', 'وظائف الإدارة في المؤسسات'],
    ['Philip Kotler & Gary Armstrong', 'مبادئ التسويق (Principles of Marketing)', 'مدخل شامل لأساسيات التسويق'],
    ['Jerry J. Weygandt, Paul D. Kimmel & Donald E. Kieso', 'المحاسبة المالية (Financial Accounting)', 'أساسيات المحاسبة المالية'],
    ['موريس أنجرس', 'منهجية البحث العلمي في العلوم الإنسانية: تدريبات عملية', 'ترجمة بوزيد صحراوي وآخرين — دار القصبة، الجزائر 2006'],
  ],
};
// ASJP journal subsets per field (ids verified live in v2.9).
const J = Object.fromEntries(RESEARCH_JOURNALS.map((j) => [j[1].split('/').pop() || 'asjp', j]));
const journalSet = (ids) => [RESEARCH_JOURNALS[0], ...ids.map((id) => J[id]).filter(Boolean)];
export const FIELD_JOURNALS = {
  micro: journalSet(['63', '258', '85', '341']),
  macro: journalSet(['63', '258', '85', '341']),
  accounting: journalSet(['58', '328', '109', '85']),
  finance: journalSet(['58', '328', '109', '85']),
  finmath: journalSet(['58', '328', '109']),
  tax: journalSet(['58', '328', '109', '258']),
  marketing: journalSet(['85', '109', '258', '63']),
  management: journalSet(['63', '258', '58', '109']),
  law: journalSet(['258', '63', '85']),
  stats: journalSet(['63', '85', '341', '258']),
  math: journalSet(['63', '85', '341']),
  method: RESEARCH_JOURNALS,
  it: journalSet(['258', '63', '85']),
  language: journalSet(['258', '63', '85']),
  general: journalSet(['63', '258', '85', '109']),
  python: journalSet(['258', '63', '85']),
  history: journalSet(['258', '63', '85']),
};
export function refsFieldKeyFor(mod) {
  const key = lawBankKeyFor(mod);
  return FIELD_BOOKS[key] ? key : 'general';
}
// References for EVERY module; research modules keep the deeper methodology
// set (8 methodology books + full ASJP list + direct methodology PDFs)
// merged with their field bank.
export function moduleRefs(mod) {
  const n = mod.name;
  const spec = mod.specialty || '';
  const field = refsFieldKeyFor(mod);
  const research = isResearchModule(mod);
  const bookRows = research && field !== 'method'
    ? [...RESEARCH_BOOKS, ...FIELD_BOOKS[field]]
    : FIELD_BOOKS[field];
  const seen = new Set();
  const books = bookRows.filter(([author, title]) => { const k = author + '|' + title; return !seen.has(k) && seen.add(k); })
    .map(([author, title, detail]) => ({
      author, title, detail,
      url: google(`كتاب ${title} ${author} pdf`),
      kind: 'book',
    }));
  const journalRows = research ? RESEARCH_JOURNALS : FIELD_JOURNALS[field];
  const journals = journalRows.map(([label, url, f]) => ({ label, url, field: f, kind: 'journal' }));
  const directMap = new Map();
  for (const l of curatedLinks(mod)) directMap.set(l.url, l);
  if (research || field === 'method') {
    for (const [label, url] of RESEARCH_DIRECT_PDFS) {
      if (!directMap.has(url)) directMap.set(url, { label, url, kind: 'direct' });
    }
  }
  const searches = [
    { label: `كتاب ${n} PDF`, url: google(`filetype:pdf كتاب ${n}`), kind: 'pdf' },
    { label: `مراجع ${n} — كتب ومطبوعات`, url: google(`مراجع ${n} كتب مطبوعات جامعة الجزائر`), kind: 'pdf' },
    { label: `مقالات ${n} في مجلات ASJP`, url: google(`site:asjp.cerist.dz ${n}`), kind: 'asjp' },
    { label: `مذكرات تخرج في ${spec || n} PDF`, url: google(`filetype:pdf مذكرة تخرج ${spec || n} جامعة site:dz`), kind: 'pdf' },
    { label: `بحوث ومقالات في ${n} — Google Scholar`, url: `https://scholar.google.com/scholar?q=${enc(n + ' ' + spec)}`, kind: 'scholar' },
    { label: `مطبوعة ${n} PDF من الجامعات الجزائرية`, url: google(`filetype:pdf مطبوعة ${n} جامعة site:dz`), kind: 'uni' },
    ...(research ? [
      { label: 'كتاب منهجية البحث العلمي PDF', url: google('filetype:pdf كتاب منهجية البحث العلمي'), kind: 'pdf' },
      { label: 'دليل إعداد مذكرة التخرج PDF', url: google('filetype:pdf دليل إعداد مذكرة التخرج جامعة الجزائر'), kind: 'pdf' },
    ] : []),
  ];
  return {
    field, fieldLabel: FIELD_LABELS[field], research,
    books, journals, direct: [...directMap.values()], searches,
  };
}
