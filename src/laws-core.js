// SEGC v2.6 laws engine (symbols/formulas corrected against Algerian university مطبوعات): expanded ملخص القوانين per module (toward 50 genuine
// laws/rules where the field has them; honest count otherwise — never padded),
// standard symbols as taught in Algerian universities, symbols glossary first.
// Banks are original SEGC content; formulas are standard and unchanged.
import { BANKS_A } from './laws-part-a.js';
import { BANKS_B } from './laws-part-b.js';
import { BANKS_C } from './laws-part-c.js';
import { BANKS_D } from './laws-part-d.js';

export const LAW_BANKS = { ...BANKS_A, ...BANKS_B, ...BANKS_C, ...BANKS_D };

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
};

export function lawBankKeyFor(mod) {
  const n = mod.name;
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
