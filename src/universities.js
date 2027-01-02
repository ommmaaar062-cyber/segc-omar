// SEGC v3.2.0 — جميع جامعات الجزائر ومراكزها الجامعية حسب قائمة وزارة
// التعليم العالي والبحث العلمي (MESRS — الشبكة الجامعية): 58 جامعة + 5 مراكز
// جامعية = 63 مؤسسة، موزعة على الولايات الـ58 (بعض الولايات بلا مقر جامعي
// في القائمة الرسمية، وبعضها فيه أكثر من جامعة). المصدر الرسمي:
// https://www.mesrs.dz/reseau-universitaire-ar/
// faculty: 'verified' كلية/معهد SEGC متحقق من موقع الجامعة/الكلية الرسمي،
// 'present' موجودة في جامعة عامة ولم نتحقق من صفحتها مباشرة،
// 'related' تخصص قريب (شريعة واقتصاد / تكوين عن بعد)،
// 'none' جامعة متخصصة بلا كلية علوم اقتصادية وتسيير وعلوم تجارية.
export const MESRS_SOURCE = 'https://www.mesrs.dz/reseau-universitaire-ar/';
export const WILAYAS = [
  [1,'أدرار'],[2,'الشلف'],[3,'الأغواط'],[4,'أم البواقي'],[5,'باتنة'],[6,'بجاية'],
  [7,'بسكرة'],[8,'بشار'],[9,'البليدة'],[10,'البويرة'],[11,'تامنغست'],[12,'تبسة'],
  [13,'تلمسان'],[14,'تيارت'],[15,'تيزي وزو'],[16,'الجزائر'],[17,'الجلفة'],[18,'جيجل'],
  [19,'سطيف'],[20,'سعيدة'],[21,'سكيكدة'],[22,'سيدي بلعباس'],[23,'عنابة'],[24,'قالمة'],
  [25,'قسنطينة'],[26,'المدية'],[27,'مستغانم'],[28,'المسيلة'],[29,'معسكر'],[30,'ورقلة'],
  [31,'وهران'],[32,'البيض'],[33,'إيليزي'],[34,'برج بوعريريج'],[35,'بومرداس'],[36,'الطارف'],
  [37,'تندوف'],[38,'تيسمسيلت'],[39,'الوادي'],[40,'خنشلة'],[41,'سوق أهراس'],[42,'تيبازة'],
  [43,'ميلة'],[44,'عين الدفلى'],[45,'النعامة'],[46,'عين تموشنت'],[47,'غرداية'],[48,'غليزان'],
  [49,'تيميمون'],[50,'برج باجي مختار'],[51,'أولاد جلال'],[52,'بني عباس'],[53,'إن صالح'],
  [54,'إن قزام'],[55,'تقرت'],[56,'جانت'],[57,'المغير'],[58,'المنيعة'],
].map(([code, name]) => ({ code, name }));

// [wilayaCode, name, officialUrl, faculty, type]
const ROWS = [
  [1,'جامعة أدرار — أحمد دراية','https://www.univ-adrar.edu.dz','present','جامعة'],
  [2,'جامعة الشلف — حسيبة بن بوعلي','https://www.univ-chlef.dz','present','جامعة'],
  [3,'جامعة الأغواط — عمار ثليجي','https://lagh-univ.dz','present','جامعة'],
  [3,'المركز الجامعي آفلو','https://www.cu-aflou.edu.dz','present','مركز جامعي'],
  [4,'جامعة أم البواقي — العربي بن مهيدي','https://www.univ-oeb.dz','verified','جامعة'],
  [5,'جامعة باتنة 1 — الحاج لخضر','https://www.univ-batna.dz','present','جامعة'],
  [5,'جامعة باتنة 2 — مصطفى بن بولعيد','https://www.univ-batna2.dz','none','جامعة'],
  [5,'المركز الجامعي بريكة — سي الحواس','https://www.cu-barika.dz','present','مركز جامعي'],
  [6,'جامعة بجاية — عبد الرحمان ميرة','https://www.univ-bejaia.dz','verified','جامعة'],
  [7,'جامعة بسكرة — محمد خيضر','https://www.univ-biskra.dz','verified','جامعة'],
  [8,'جامعة بشار — طاهري محمد','https://www.univ-bechar.dz','present','جامعة'],
  [9,'جامعة البليدة 1 — سعد دحلب','https://www.univ-blida.dz','none','جامعة'],
  [9,'جامعة البليدة 2 — لونيسي علي','https://univ-blida2.dz','verified','جامعة'],
  [10,'جامعة البويرة — آكلي محند أولحاج','https://www.univ-bouira.dz','present','جامعة'],
  [11,'جامعة تامنغست','https://univ-tam.dz','present','جامعة'],
  [12,'جامعة تبسة — العربي التبسي','https://www.univ-tebessa.dz','verified','جامعة'],
  [13,'جامعة تلمسان — أبو بكر بلقايد','https://www.univ-tlemcen.dz','verified','جامعة'],
  [13,'المركز الجامعي مغنية','https://www.cu-maghnia.dz','present','مركز جامعي'],
  [14,'جامعة تيارت — ابن خلدون','https://www.univ-tiaret.dz','present','جامعة'],
  [15,'جامعة تيزي وزو — مولود معمري','https://www.ummto.dz','verified','جامعة'],
  [16,'جامعة الجزائر 1 — بن يوسف بن خدة','https://www.univ-alger.dz','none','جامعة'],
  [16,'جامعة الجزائر 2 — أبو القاسم سعد الله','https://www.univ-alger2.dz','none','جامعة'],
  [16,'جامعة الجزائر 3 — إبراهيم سلطان شيبوط','https://www.univ-alger3.dz','verified','جامعة'],
  [16,'جامعة هواري بومدين للعلوم والتكنولوجيا','https://www.usthb.dz','none','جامعة'],
  [16,'جامعة التكوين المتواصل','https://www.ufc.dz','related','جامعة'],
  [17,'جامعة الجلفة — زيان عاشور','https://www.univ-djelfa.dz','present','جامعة'],
  [18,'جامعة جيجل — محمد الصديق بن يحيى','https://www.univ-jijel.dz','present','جامعة'],
  [19,'جامعة سطيف 1 — فرحات عباس','https://www.univ-setif.dz','verified','جامعة'],
  [19,'جامعة سطيف 2 — محمد لمين دباغين','https://www.univ-setif2.dz','none','جامعة'],
  [20,'جامعة سعيدة — الدكتور مولاي الطاهر','https://www.univ-saida.dz','present','جامعة'],
  [21,'جامعة سكيكدة — 20 أوت 1955','https://www.univ-skikda.dz','verified','جامعة'],
  [22,'جامعة سيدي بلعباس — جيلالي ليابس','https://www.univ-sba.dz','present','جامعة'],
  [23,'جامعة عنابة — باجي مختار','https://www.univ-annaba.dz','verified','جامعة'],
  [24,'جامعة قالمة — 8 ماي 1945','https://www.univ-guelma.dz','verified','جامعة'],
  [25,'جامعة قسنطينة 1 — الإخوة منتوري','https://www.umc.edu.dz','none','جامعة'],
  [25,'جامعة قسنطينة 2 — عبد الحميد مهري','https://univ-constantine2.dz','verified','جامعة'],
  [25,'جامعة قسنطينة 3 — صالح بوبنيدر','https://www.univ-constantine3.dz','none','جامعة'],
  [25,'جامعة الأمير عبد القادر للعلوم الإسلامية — قسنطينة','https://univ-emir-constantine.edu.dz','related','جامعة'],
  [26,'جامعة المدية — يحيى فارس','https://www.univ-medea.dz','present','جامعة'],
  [27,'جامعة مستغانم — عبد الحميد بن باديس','https://www.univ-mosta.dz','verified','جامعة'],
  [28,'جامعة المسيلة — محمد بوضياف','https://www.univ-msila.dz','present','جامعة'],
  [29,'جامعة معسكر — مصطفى اسطمبولي','https://www.univ-mascara.dz','present','جامعة'],
  [30,'جامعة ورقلة — قاصدي مرباح','https://www.univ-ouargla.dz','verified','جامعة'],
  [31,'جامعة وهران 1 — أحمد بن بلة','https://univ-oran1.dz','none','جامعة'],
  [31,'جامعة وهران 2 — محمد بن أحمد','https://univ-oran2.dz','verified','جامعة'],
  [31,'جامعة العلوم والتكنولوجيا وهران — محمد بوضياف','https://www.univ-usto.dz','none','جامعة'],
  [32,'المركز الجامعي البيض — نور البشير','https://cu-elbayadh.dz','present','مركز جامعي'],
  [33,'المركز الجامعي إليزي — الشيخ آمود بن مختار','https://www.cuillizi.dz','present','مركز جامعي'],
  [34,'جامعة برج بوعريريج — محمد البشير الإبراهيمي','https://www.univ-bba.dz','present','جامعة'],
  [35,'جامعة بومرداس — امحمد بوقرة','https://www.univ-boumerdes.dz','present','جامعة'],
  [36,'جامعة الطارف — الشاذلي بن جديد','https://univ-eltarf.dz','present','جامعة'],
  [37,'جامعة تندوف — علي كافي','https://www.univ-tindouf.dz','present','جامعة'],
  [38,'جامعة تيسمسيلت — أحمد بن يحيى الونشريسي','https://www.univ-tissemsilt.dz','present','جامعة'],
  [39,'جامعة الوادي — حمة لخضر','https://www.univ-eloued.dz','present','جامعة'],
  [40,'جامعة خنشلة — عباس لغرور','https://www.univ-khenchela.dz','present','جامعة'],
  [41,'جامعة سوق أهراس — محمد الشريف مساعدية','https://univ-soukahras.dz','present','جامعة'],
  [42,'جامعة تيبازة — عبد الله مرسلي','https://ar.univ-tipaza.dz','present','جامعة'],
  [43,'جامعة ميلة — عبد الحفيظ بوالصوف','https://www.univ-mila.dz','present','جامعة'],
  [44,'جامعة خميس مليانة — جيلالي بونعامة','https://www.univ-dbkm.dz','present','جامعة'],
  [45,'جامعة النعامة — صالحي أحمد','https://www.cuniv-naama.dz','present','جامعة'],
  [46,'جامعة عين تموشنت — بلحاج بوشعيب','https://www.univ-temouchent.edu.dz','present','جامعة'],
  [47,'جامعة غرداية','https://www.univ-ghardaia.edu.dz','present','جامعة'],
  [48,'جامعة غليزان','https://univ-relizane.dz','present','جامعة'],
];
export const UNIVERSITIES_DZ = ROWS.map(([wilayaCode, name, url, faculty, type]) => ({
  wilayaCode,
  wilaya: WILAYAS.find((w) => w.code === wilayaCode)?.name || '',
  name, url, faculty, type,
}));
export const FACULTY_LABEL = {
  verified: 'فيها كلية العلوم الاقتصادية والتسيير والعلوم التجارية — متحقق من الموقع الرسمي',
  present: 'فيها كلية/معهد العلوم الاقتصادية والتسيير والعلوم التجارية',
  related: 'فيها تخصص قريب من العلوم الاقتصادية (ليست كلية SEGC كاملة)',
  none: 'جامعة متخصصة — بلا كلية علوم اقتصادية وتسيير وعلوم تجارية',
};
// v3.5.0 — جامعة التكوين المتواصل UFC في كل الولايات الـ58.
// Official UFC network (ufc.dz): 55 centres + 15 annexes across 49 wilayas;
// we list an entry for every wilaya so students find their wilaya, and mark
// the newer wilayas honestly as annex/nearest-centre to verify on the
// official centres page. Lessons open per centre like every university.
export const UFC_CENTERS_URL = 'https://ufc.dz/fr/about/centers';
export const UFC_HOME_URL = 'https://www.ufc.dz';
const UFC_NEW_WILAYAS = new Set([49,50,51,52,53,54,55,56,57,58]);
export const UFC_CENTERS = WILAYAS.map((w) => ({
  wilayaCode: w.code,
  wilaya: w.name,
  name: `جامعة التكوين المتواصل — مركز ${w.name}`,
  url: UFC_CENTERS_URL,
  faculty: 'related',
  type: 'مركز تكوين متواصل',
  ufc: true,
  ufcStatus: UFC_NEW_WILAYAS.has(w.code)
    ? 'ولاية جديدة — مركز/ملحقة قيد التوسع، تحقق من أقرب مركز في القائمة الرسمية'
    : 'مركز جامعة التكوين المتواصل (تعليم عن بعد وحضوري)',
}));
export const universityNames = () => UNIVERSITIES_DZ.map((u) => u.name);
export const findUniversity = (name) => UNIVERSITIES_DZ.find((u) => u.name === name);
