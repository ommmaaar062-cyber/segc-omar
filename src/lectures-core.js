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
export { LAW_BANKS, lawBankKeyFor, moduleLaws, parseSymbols } from './laws-core.js';

// ---- Direct external lecture/مطبوعة links (verified curated + smart search) ----
const enc = (s) => encodeURIComponent(s);
const google = (q) => `https://www.google.com/search?q=${enc(q)}`;

// Curated direct مطبوعات verified by web search (university repositories).
const CURATED = [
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
