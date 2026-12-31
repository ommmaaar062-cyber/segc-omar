// Community editing of ملخص القوانين (v2.6): any name-only logged-in student
// can edit a law or a symbol meaning. Edits are append-only rows in Supabase
// table law_edits (see supabase/law-edits.sql); the latest edit per law is
// applied for everyone as an overlay on the built-in laws, the original is
// always recoverable (revert = a new revert row). Local fallback in
// localStorage, labeled «محلي», when Supabase is not configured/reachable.
import { supabase, supabaseMode } from './store.js';

const LOCAL_KEY = 'segc_law_edits_v1';
export const lawKeyOf = (law) => `law:${law.bank}:${law.name}`;
export const symbolKeyOf = (symbol) => `symbol:${symbol}`;

function loadLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch { return []; }
}
function saveLocal(rows) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(rows)); } catch { /* full */ }
}

export function validateLawPayload(kind, payload) {
  const clean = (s, max) => String(s || '').replace(/[<>]/g, '').trim().slice(0, max);
  if (kind === 'report') {
    const reason = clean(payload?.reason, 300);
    if (!reason) throw new Error('اكتب سبب التبليغ.');
    return { reason };
  }
  if (kind === 'revert') return { reverted: true };
  if (payload?.symbolMeaning !== undefined) {
    const symbolMeaning = clean(payload.symbolMeaning, 300);
    if (!symbolMeaning) throw new Error('معنى الرمز مطلوب.');
    return { symbolMeaning };
  }
  const out = {
    name: clean(payload?.name, 120),
    formula: clean(payload?.formula, 300),
    symbols: clean(payload?.symbols, 600),
    example: clean(payload?.example, 500),
  };
  if (!out.name || !out.formula) throw new Error('اسم القانون وصيغته مطلوبان.');
  return out;
}

export async function fetchLawEdits(moduleId) {
  if (supabaseMode) {
    const { data, error } = await supabase.from('law_edits')
      .select('*').eq('module_id', moduleId).order('created_at', { ascending: true }).limit(1000);
    if (!error && data) return { edits: data, cloud: true };
    // table not activated yet / offline: fall back to local edits only
    return { edits: loadLocal().filter((e) => e.module_id === moduleId), cloud: false, pendingSql: true };
  }
  return { edits: loadLocal().filter((e) => e.module_id === moduleId), cloud: false };
}

let _allCache = null;
export async function fetchAllLawEdits() {
  if (_allCache) return _allCache;
  if (supabaseMode) {
    const { data, error } = await supabase.from('law_edits')
      .select('*').order('created_at', { ascending: true }).limit(5000);
    if (!error && data) { _allCache = data; return data; }
  }
  _allCache = loadLocal();
  return _allCache;
}

export async function insertLawEdit({ moduleId, lawKey, kind = 'edit', payload, username }) {
  const cleanPayload = validateLawPayload(kind, payload);
  if (supabaseMode) {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth?.user?.id;
    if (!uid) throw new Error('سجّل الدخول باسمك أولًا لتعديل القوانين.');
    const row = {
      module_id: moduleId, law_key: lawKey, kind, payload: cleanPayload,
      editor_id: uid, editor_username: String(username || '').slice(0, 40),
    };
    const { data, error } = await supabase.from('law_edits').insert(row).select('*').single();
    if (error) {
      if (/law_edits|relation|schema cache/i.test(error.message || '')) {
        throw new Error('تعديل القوانين يحتاج تفعيلًا لمرة واحدة في قاعدة البيانات (supabase/law-edits.sql). اتصل بالإدارة.');
      }
      throw new Error(error.message);
    }
    _allCache = null;
    return { edit: data, cloud: true };
  }
  const edit = {
    id: `local-${Date.now()}`, module_id: moduleId, law_key: lawKey, kind,
    payload: cleanPayload, editor_id: 'local', editor_username: String(username || ''),
    created_at: new Date().toISOString(), local: true,
  };
  const rows = loadLocal(); rows.push(edit); saveLocal(rows);
  _allCache = null;
  return { edit, cloud: false };
}

// Overlay latest edits on a moduleLaws() result. Returns a new object with
// edited laws/glossary, each carrying _editor/_editedAt/_history when edited.
export function applyLawEdits(lawsResult, edits) {
  if (!edits?.length) return lawsResult;
  const byKey = new Map();
  for (const e of edits) {
    if (e.kind === 'report') continue;
    if (!byKey.has(e.law_key)) byKey.set(e.law_key, []);
    byKey.get(e.law_key).push(e);
  }
  const latest = (key) => {
    const rows = byKey.get(key);
    return rows?.length ? rows[rows.length - 1] : null;
  };
  const laws = lawsResult.laws.map((law) => {
    const key = lawKeyOf(law);
    const e = latest(key);
    if (!e || e.kind === 'revert' || e.payload?.reverted) return law;
    return {
      ...law,
      name: e.payload.name || law.name,
      formula: e.payload.formula || law.formula,
      symbols: e.payload.symbols ?? law.symbols,
      example: e.payload.example ?? law.example,
      _editor: e.editor_username, _editedAt: e.created_at,
      _history: byKey.get(key).length, _local: Boolean(e.local),
    };
  });
  const glossary = lawsResult.glossary.map((g) => {
    const key = symbolKeyOf(g.symbol);
    const e = latest(key);
    if (!e || e.kind === 'revert' || e.payload?.reverted || !e.payload?.symbolMeaning) return g;
    return {
      ...g, meaning: e.payload.symbolMeaning,
      _editor: e.editor_username, _editedAt: e.created_at,
      _history: byKey.get(key).length, _local: Boolean(e.local),
    };
  });
  return { ...lawsResult, laws, glossary };
}

export function editHistoryFor(edits, lawKey) {
  return (edits || []).filter((e) => e.law_key === lawKey && e.kind !== 'report');
}
