// Local AI assistant: works fully offline/on-device (extractive summary,
// term explanation from the catalog, flashcards, cloze QCM from pasted text).
// An optional external OpenAI-compatible API can be configured in settings;
// see README for the recommended server-proxy setup.
import { CONCEPTS } from './catalog.js';

const sentences = (text) => text.replace(/\s+/g, ' ').split(/(?<=[.!؟?。])\s+/).map((s) => s.trim()).filter((s) => s.length > 25);
const words = (text) => (text.toLowerCase().match(/[\u0600-\u06FFa-z]{3,}/g) || []);

export function summarize(text, maxSentences = 5) {
  const sents = sentences(text);
  if (!sents.length) return 'النص قصير جداً للتلخيص. الصق فقرة أطول من المحاضرة.';
  const freq = {};
  words(text).forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
  const scored = sents.map((s, i) => ({
    s, i, score: words(s).reduce((a, w) => a + (freq[w] || 0), 0) / Math.max(words(s).length, 1),
  }));
  return scored.sort((a, b) => b.score - a.score).slice(0, maxSentences)
    .sort((a, b) => a.i - b.i).map((x) => '• ' + x.s).join('\n');
}

export function keyPoints(text, max = 8) {
  const freq = {};
  words(text).forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, max).map(([w]) => w);
  return top.length ? 'أهم المصطلحات في النص:\n' + top.map((w) => `• ${w}`).join('\n') : 'لم أجد مصطلحات كافية في النص.';
}

export function explainTerm(term) {
  const q = term.trim();
  for (const list of Object.values(CONCEPTS)) {
    const hit = list.find(([t]) => t.includes(q) || q.includes(t));
    if (hit) return `${hit[0]}: ${hit[1]}.\n\nمثال تطبيقي: وظّف هذا المفهوم في تحليل حالة واقعية من تخصصك، واربطه بالمفاهيم المجاورة في نفس الدرس.`;
  }
  return `لم أجد «${q}» في قاموس المنصة بعد. جرّب مصطلحاً من مقياسك (مثل: التضخم، التسويق، الميزانية، التخطيط)، أو الصق فقرة الدرس وسألخّصها لك.`;
}

export function flashcards(text, max = 10) {
  const sents = sentences(text).slice(0, max);
  if (!sents.length) return [];
  return sents.map((s) => {
    const ws = words(s).sort((a, b) => b.length - a.length);
    const key = ws[0] || '';
    return { front: s.replace(key, '____'), back: key };
  }).filter((c) => c.back);
}

export function generateQcmFromText(text, max = 10) {
  const cards = flashcards(text, max * 2);
  const pool = [...new Set(cards.map((c) => c.back))];
  return cards.slice(0, max).map((c, i) => {
    const wrong = pool.filter((w) => w !== c.back).slice(i, i + 3);
    while (wrong.length < 3) wrong.push(['الطلب', 'العرض', 'التوازن', 'النمو'][wrong.length]);
    const options = [c.back, ...wrong].sort(() => 0.5 - Math.random());
    return {
      text: `أكمل الفراغ: ${c.front}`, options, correctIndex: options.indexOf(c.back),
      explanation: `الكلمة الصحيحة هي «${c.back}» كما وردت في النص.`,
      chapter: 'من النص المدخل', difficulty: 'متوسط',
    };
  });
}

export function solveExercise(text) {
  const nums = (text.match(/\d+(?:[.,]\d+)?/g) || []).map((n) => parseFloat(n.replace(',', '.')));
  let calc = '';
  if (nums.length >= 2) {
    const [a, b] = nums;
    calc = `\n\nحسابات مساعدة من أرقام التمرين (${a} و${b}):\n• المجموع = ${a + b}\n• الفرق = ${a - b}\n• النسبة = ${b ? ((a / b) * 100).toFixed(2) : '—'}%\n• معدل التغير من ${a} إلى ${b} = ${a ? (((b - a) / a) * 100).toFixed(2) : '—'}%`;
  }
  return `حل خطوة بخطوة:\n1) حدّد المعطيات والمطلوب في التمرين.\n2) اختر القانون أو العلاقة المناسبة من الدرس.\n3) عوّض بالأرقام مع احترام الوحدات.\n4) فسّر النتيجة اقتصادياً/محاسبياً ولا تكتفِ بالرقم.${calc}\n\nالصق نص التمرين كاملاً مع أرقامه لأحسب معك بدقة أكبر.`;
}

export async function externalAi(settings, prompt) {
  const { aiEndpoint, aiKey, aiModel } = settings || {};
  if (!aiEndpoint || !aiKey) return null;
  const res = await fetch(aiEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${aiKey}` },
    body: JSON.stringify({
      model: aiModel || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'أنت مساعد جامعي لطلبة SEGC في الجزائر. أجب بالعربية بوضوح ودقة، ولا تختلق مراجع.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`AI API error ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}
