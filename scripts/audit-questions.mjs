// Audit: every catalog module must have exactly 50 unique QCM questions,
// each with 4 unique options, a valid correctIndex and an explanation.
import { buildCatalog, generateQuestions } from '../src/catalog.js';

const mods = buildCatalog();
let bad = 0; let dup = 0; let optBad = 0; let total = 0;
for (const mod of mods) {
  const qs = generateQuestions(mod, 50);
  total += qs.length;
  if (qs.length !== 50) { bad++; console.error('COUNT', mod.id, qs.length); }
  if (new Set(qs.map((q) => q.text)).size !== qs.length) { dup++; console.error('DUP', mod.id); }
  for (const q of qs) {
    if (q.options.length !== 4 || new Set(q.options).size !== 4
      || q.correctIndex < 0 || q.correctIndex > 3 || !q.explanation) {
      optBad++; console.error('OPT', q.id);
    }
  }
}
console.log(`AUDIT modules=${mods.length} total=${total} badCount=${bad} dupModules=${dup} badOptions=${optBad}`);
if (bad || dup || optBad) process.exit(1);
console.log('AUDIT OK — 50 unique questions per module');
