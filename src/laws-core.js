// SEGC v2.6 laws engine (symbols/formulas corrected against Algerian university مطبوعات): expanded ملخص القوانين per module (toward 50 genuine
// laws/rules where the field has them; honest count otherwise — never padded),
// standard symbols as taught in Algerian universities, symbols glossary first.
// Banks are original SEGC content; formulas are standard and unchanged.
import { BANKS_A } from './laws-part-a.js';
import { BANKS_B } from './laws-part-b.js';
import { BANKS_C } from './laws-part-c.js';
import { BANKS_D } from './laws-part-d.js';


// v3.1 official-source banks: Python syntax per docs.python.org tutorial +
// جامعة الوادي/الأغواط/تيارت programs; Algeria history dates per MESRS +
// جامعة غليزان/سطيف 2/بشار مطبوعات وبرامج تاريخ الجزائر.
const OFFICIAL_BANKS = {
  python: [
    ['عرض قيمة على الشاشة','print(x)','print: دالة العرض (affichage); x: القيمة المعروضة (valeur affichée)','عرض علامة طالب مخزنة في متغير',null,null,'تعليمة'],
    ['قراءة مدخل من المستخدم','x = input("الاسم: ")','input: دالة الإدخال وتعيد نصا دائما (saisie, retourne str); x: المتغير المستقبل (variable)','قراءة اسم الطالب من لوحة المفاتيح',null,null,'تعليمة'],
    ['إسناد قيمة لمتغير','x = 10','x: اسم المتغير (variable); =: عامل الإسناد (affectation)','تخزين العدد عشرة في متغير',null,null,'تعليمة'],
    ['تحويل نص إلى عدد صحيح','n = int(input())','int: تحويل إلى عدد صحيح (conversion en entier); n: العدد الناتج (nombre)','قراءة عمر الطالب عددا لا نصا',null,null,'تعليمة'],
    ['القسمة العشرية','a / b','a: المقسوم (dividende); b: المقسوم عليه (diviseur); /: قسمة تعيد float دائما','قسمة مجموع العلامات على عددها',null,null,'عملية'],
    ['القسمة الصحيحة','a // b','a: المقسوم (dividende); b: المقسوم عليه (diviseur); //: الجزء الصحيح من القسمة (quotient entier)','عدد المجموعات الكاملة من الطلبة',null,null,'عملية'],
    ['باقي القسمة','a % b','a: المقسوم (dividende); b: المقسوم عليه (diviseur); %: باقي القسمة (reste)','اختبار زوجية عدد بباقي قسمته على اثنين',null,null,'عملية'],
    ['رفع إلى قوة','a ** b','a: الأساس (base); b: الأس (exposant); **: عامل القوة (puissance)','حساب مربع عدد بأس اثنين',null,null,'عملية'],
    ['التعليق','# تعليق','#: بداية تعليق يتجاهله المفسر حتى نهاية السطر (commentaire)','شرح سطر برمجي دون تنفيذه',null,null,'قاعدة'],
    ['الشرط','if x >= 10:','if: تعليمة الشرط (condition); x: القيمة المختبرة (valeur testée); >=: أكبر من أو يساوي (supérieur ou égal)','النجاح إذا بلغت العلامة عشرة فأكثر',null,null,'بنية'],
    ['حلقة التكرار على مجال','for i in range(5):','for: حلقة تكرار (boucle); i: متغير الحلقة (variable de boucle); range: مجال الأعداد (intervalle)','تكرار تعليمة خمس مرات',null,null,'بنية'],
    ['حلقة الشرط','while x > 0:','while: حلقة ما دام الشرط صحيحا (tant que); x: القيمة المختبرة (valeur testée)','العد التنازلي حتى الصفر',null,null,'بنية'],
    ['طول سلسلة أو قائمة','len(x)','len: دالة الطول (longueur); x: النص أو القائمة (chaîne ou liste)','عدد حروف اسم أو عناصر قائمة علامات',null,null,'دالة'],
    ['نوع قيمة','type(x)','type: دالة النوع (type); x: القيمة (valeur)','معرفة هل القيمة عدد أم نص',null,null,'دالة'],
    ['إضافة عنصر لقائمة','liste.append(x)','liste: القائمة (liste); append: إضافة في النهاية (ajout en fin); x: العنصر المضاف (élément)','إضافة علامة جديدة لقائمة العلامات',null,null,'طريقة'],
    ['الوصول لعنصر قائمة','liste[0]','liste: القائمة (liste); 0: دليل أول عنصر لأن الترقيم يبدأ من الصفر (indice)','أول علامة في القائمة',null,null,'قاعدة'],
    ['قاموس مفتاح وقيمة','d = {"nom": "Omar"}','d: القاموس (dictionnaire); nom: المفتاح (clé)','ربط اسم الطالب بعلامته',null,null,'بنية'],
    ['تعريف دالة','def f(x):','def: تعريف دالة (définition de fonction); f: اسم الدالة (nom); x: المعامل (paramètre)','دالة تحسب معدل علامتين',null,null,'بنية'],
    ['إرجاع قيمة من دالة','return x','return: إرجاع القيمة لمكان الاستدعاء (retour); x: القيمة المرجعة (valeur retournée)','إرجاع المعدل المحسوب',null,null,'تعليمة'],
    ['فتح ملف بأمان','with open("f.txt") as f:','with: إغلاق تلقائي للملف (fermeture automatique); open: فتح ملف (ouverture); f: متغير الملف (fichier)','قراءة ملف علامات ثم إغلاقه تلقائيا',null,null,'بنية'],
    ['معالجة خطأ','try: ... except: ...','try: كتلة المحاولة (essai); except: كتلة معالجة الاستثناء (exception)','تفادي توقف البرنامج عند مدخل غير صالح',null,null,'بنية'],
    ['استيراد مكتبة','import math','import: استيراد وحدة (importation); math: وحدة الرياضيات (module mathématique)','استعمال دوال رياضية جاهزة',null,null,'تعليمة'],
    ['الإزاحة البادئة','Indentation: أربعة فراغات قبل أسطر الكتلة','Indentation: إزاحة موحدة تجمع تعليمات الكتلة (indentation)','أسطر جسم الشرط أو الحلقة أو الدالة',null,null,'قاعدة'],
    ['مقارنة التساوي','x == y','x: القيمة الأولى (première valeur); y: القيمة الثانية (deuxième valeur); ==: اختبار التساوي (égalité)','اختبار تساوي علامتين',null,null,'عملية'],
  ],
  history: [
    ['احتلال مدينة الجزائر','1830','1830: سنة نزول القوات الفرنسية بسيدي فرج واحتلال مدينة الجزائر','بداية الاحتلال الفرنسي للجزائر',null,null,'تاريخ'],
    ['مبايعة الأمير عبد القادر','1832','1832: سنة مبايعة الأمير عبد القادر لقيادة المقاومة','تنظيم المقاومة ضد الاحتلال الفرنسي',null,null,'تاريخ'],
    ['معاهدة التافنة','1837','1837: سنة معاهدة التافنة بين الأمير عبد القادر وفرنسا','اعتراف فرنسي بسلطة الأمير على جزء من البلاد',null,null,'تاريخ'],
    ['استسلام الأمير عبد القادر','1847','1847: سنة توقف الأمير عبد القادر عن المقاومة','نهاية مقاومة الأمير بعد سنوات من القتال',null,null,'تاريخ'],
    ['ثورة المقراني والحداد','1871','1871: سنة الثورة الشعبية الكبرى بقيادة المقراني والشيخ الحداد','مقاومة شعبية واسعة ضد الاحتلال',null,null,'تاريخ'],
    ['تأسيس جمعية العلماء المسلمين','1931','1931: سنة تأسيس جمعية العلماء المسلمين الجزائريين برئاسة ابن باديس','نشر التعليم والدفاع عن الهوية الوطنية',null,null,'تاريخ'],
    ['مجازر 8 ماي','1945','1945: سنة مجازر سطيف وقالمة وخراطة ضد مظاهرات المطالبة بالحرية','منعطف حاسم في الحركة الوطنية',null,null,'تاريخ'],
    ['تأسيس المنظمة الخاصة','1947','1947: سنة تأسيس المنظمة الخاصة للتحضير للعمل المسلح','التحضير السري للثورة التحريرية',null,null,'تاريخ'],
    ['اندلاع الثورة التحريرية','1 نوفمبر 1954','1954: سنة اندلاع ثورة أول نوفمبر بقيادة جبهة التحرير الوطني','بداية الكفاح المسلح من أجل الاستقلال',null,null,'تاريخ'],
    ['يوم الطالب','19 ماي 1956','1956: سنة إضراب الطلبة الجزائريين والتحاقهم بالثورة','التحاق الطلبة بصفوف الثورة التحريرية',null,null,'تاريخ'],
    ['مؤتمر الصومام','1956','1956: سنة مؤتمر الصومام لتنظيم الثورة سياسيا وعسكريا','تنظيم مؤسسات الثورة التحريرية',null,null,'تاريخ'],
    ['اتفاقيات إيفيان','1962','1962: سنة اتفاقيات إيفيان بين جبهة التحرير الوطني وفرنسا','إنهاء الحرب والتمهيد للاستقلال',null,null,'تاريخ'],
    ['استقلال الجزائر','5 جويلية 1962','1962: سنة استرجاع السيادة الوطنية وإعلان الاستقلال','عيد الاستقلال الوطني',null,null,'تاريخ'],
    ['العهد العثماني','القرن 16 إلى 1830','القرن 16: بداية الحكم العثماني في الجزائر; 1830: نهايته بالاحتلال الفرنسي','مرحلة الدايات وآخرهم الداي حسين',null,null,'فترة'],
    ['الدولة الرستمية','تيهرت — القرنان 8 و9 ميلادي','تيهرت: عاصمة الدولة الرستمية الإباضية','دولة مستقلة في المغرب الأوسط',null,null,'فترة'],
    ['الدولة الحمادية','قلعة بني حماد وبجاية — القرنان 11 و12 ميلادي','قلعة بني حماد وبجاية: عاصمتا الدولة الحمادية الصنهاجية','دولة مستقلة في المغرب الأوسط',null,null,'فترة'],
    ['الدولة الزيانية','تلمسان — القرون 13 إلى 16 ميلادي','تلمسان: عاصمة الدولة الزيانية','دولة مستقلة في المغرب الأوسط',null,null,'فترة'],
    ['توحيد نوميديا','ماسينيسا وسيرتا — القرن 2 قبل الميلاد','ماسينيسا: الملك الذي وحد نوميديا; سيرتا: عاصمتها وهي قسنطينة','قيام مملكة نوميدية موحدة',null,null,'فترة'],
    ['الفتح الإسلامي','القرن 7 ميلادي','القرن 7: دخول الإسلام إلى شمال إفريقيا وانتشاره','انتشار الإسلام واللغة العربية في المنطقة',null,null,'فترة'],
    ['بيان أول نوفمبر','1954','1954: وثيقة إعلان الثورة وتحديد هدف الاستقلال الوطني','الوثيقة المؤسسة للثورة التحريرية',null,null,'وثيقة'],
  ],
};
export const LAW_BANKS = { ...BANKS_A, ...BANKS_B, ...BANKS_C, ...BANKS_D, ...OFFICIAL_BANKS };


const toLaw = (bank) => ([name, formula, symbols, example, calc, expect, unit]) =>
  ({ name, formula, symbols, example, calc, expect, unit, bank });

// Primary bank + genuinely related secondary bank, deduplicated, capped at 50.
const COMBOS = {
  stats: [['stats', 50]],
  math: [['math', 50]],
  micro: [['micro', 40], ['math', 20]],
  macro: [['macro', 40], ['finance', 20]],
  accounting: [['accounting', 50]],
  finance: [['finance', 50]],
  finmath: [['finmath', 50]],
  tax: [['tax', 32], ['accounting', 30]],
  marketing: [['marketing', 36], ['stats', 25]],
  management: [['management', 44], ['stats', 15]],
  law: [['law', 30]],
  method: [['method', 24], ['stats', 40]],
  it: [['it', 24], ['method', 6]],
  language: [['language', 20]],
  general: [['general', 16], ['macro', 14]],
  python: [['python', 24]],
  history: [['history', 20]],
};

export function lawBankKeyFor(mod) {
  const n = mod.name;
  if (/بايثون/.test(n)) return 'python';
  if (/تاريخ وقائع الجزائر/.test(n)) return 'history';
  // v2.4 new modules: field bank wins over generic «رقمي/بيانات» wording.
  if (/الأمن السيبراني/.test(n)) return 'it';
  if (/تحليل البيانات|تحليلات/.test(n)) return 'stats';
  if (/تسويق|التجارة الإلكترونية|تجربة الزبون/.test(n)) return 'marketing';
  if (/محاسبة|تدقيق/.test(n)) return 'accounting';
  if (/الاقتصاد الرقمي|اقتصاد المنصات|سياسات.*رقمية|الذكاء الاصطناعي في الاقتصاد/.test(n)) return 'macro';
  if (/ابتكار|الموارد البشرية|الذكاء الاصطناعي في التسيير/.test(n)) return 'management';
  if (/لغة أجنبية|لغة/.test(n)) return 'language';
  if (/إعلام آلي|بيانات|ذكاء اصطناعي|نظم معلومات|رقمي|برمجيات|تجارة إلكترونية|إدارة الأعمال الرقمية|تسويق رقمي/.test(n) && !/تسويق رقمي|تجارة إلكترونية/.test(n)) return 'it';
  if (/منهجية|بحث|مذكرة|تربص|حلقة|توثيق/.test(n)) return 'method';
  if (/جباية|ضريبة|رسوم|جمارك/.test(n)) return 'tax';
  if (/محاسبة|تدقيق|مراجعة|معايير|قوائم مالية|SCF|IAS/.test(n)) return 'accounting';
  if (/رياضيات مالية/.test(n)) return 'finmath';
  if (/مالية|تمويل|أسواق مالية|بورصة|استثمار|محفظة|بنوك|صيرفة|نقدي/.test(n) && !/مالية عمومية/.test(n)) return 'finance';
  if (/إحصاء|قياسي|احتمال|كمي|استشراف|تحليل البيانات/.test(n)) return 'stats';
  if (/رياضيات|بحوث العمليات|برمجة خطية/.test(n)) return 'math';
  if (/اقتصاد جزئي|جزئي/.test(n)) return 'micro';
  if (/قانون|تشريع|أخلاقيات|فساد/.test(n)) return 'law';
  if (/تسويق|مستهلك|مبيعات|علامة|ترويج|توزيع|تجارة|سياحي|فندقي/.test(n)) return 'marketing';
  if (/اقتصاد كلي|مالية عمومية|اقتصاد|تنمية|نمو|سياسات|طاقة|دولي|عولمة|تاريخ/.test(n)) return 'macro';
  if (/إدارة|تسيير|لوجستيك|إمداد|موارد بشرية|إنتاج|عمليات|جودة|مشروع|ريادة|استراتيج|منظمة|اجتماع|مؤسسة|مقاولاتية|عمومية|أعمال/.test(n)) return 'management';
  if (mod.deptId === 'acct') return 'accounting';
  if (mod.deptId === 'comm') return 'marketing';
  if (mod.deptId === 'econ') return 'macro';
  if (mod.deptId === 'mgmt') return 'management';
  return 'general';
}

export function parseSymbols(symbols) {
  if (!symbols) return [];
  return symbols.split(/[;؛]/).map((part) => {
    const idx = part.indexOf(':');
    if (idx < 0) return null;
    const symbol = part.slice(0, idx).trim();
    const meaning = part.slice(idx + 1).trim();
    if (!symbol || symbol === '—' || !meaning) return null;
    return { symbol, meaning };
  }).filter(Boolean);
}

const _cache = new Map();
export function moduleLaws(mod) {
  if (_cache.has(mod.id)) return _cache.get(mod.id);
  const key = lawBankKeyFor(mod);
  const seen = new Set();
  const laws = [];
  for (const [bank, take] of COMBOS[key]) {
    for (const entry of LAW_BANKS[bank].slice(0, take)) {
      const law = toLaw(bank)(entry);
      const dedupe = law.name;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      laws.push(law);
      if (laws.length >= 50) break;
    }
    if (laws.length >= 50) break;
  }
  // معاني الرموز: every symbol used, in first-appearance order, before laws.
  const glossaryMap = new Map();
  for (const law of laws) {
    for (const { symbol, meaning } of parseSymbols(law.symbols)) {
      if (!glossaryMap.has(symbol)) glossaryMap.set(symbol, meaning);
    }
  }
  const glossary = [...glossaryMap.entries()].map(([symbol, meaning]) => ({ symbol, meaning }));
  const result = {
    title: `ملخص قوانين ${mod.name} — السداسي ${mod.semester}`,
    note: `قوانين وقواعد هذا المقياس في سداسيه (${laws.length} قانونًا/قاعدة حقيقية من مجاله، دون حشو). صيغ قياسية برموز معتادة في تدريس المقاييس بالجامعات الجزائرية (PIB، IPC، TVA، IBS، IRG، IFU، FRng/BFRg/TN، VAN/TRI، CMPC، SCF، IAS/IFRS) بعد مقارنتها بمطبوعات جامعات جزائرية وتصحيحها في v2.6 — ليست اعتمادًا رسميًا من كل جامعة على حدة. النسب والجداول الجبائية والتنظيمية تتغير بقوانين المالية، فتحقق من آخر تحديث ومن أستاذك.`,
    laws,
    glossary,
    count: laws.length,
    bankKey: key,
  };
  _cache.set(mod.id, result);
  return result;
}
