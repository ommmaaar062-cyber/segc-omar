import React, { useMemo, useState } from 'react';
import { Icon, IconTile } from './icons.jsx';
import { supabase, supabaseMode, uid } from './store.js';
import {
  loadFavorites, toggleFavorite, loadDaily, completeDaily, dailyQuestions,
  dayKey, resultShareText,
} from './elegance-core.js';
import { awardCorrectAnswers } from './coins-core.js';

// ---- «المفضلة»: bookmarked modules / lessons / shared items ----
export function FavoritesPage({ student, modules, openModule, go, setNotice }) {
  const [favs, setFavs] = useState(() => loadFavorites(student?.username));
  const groups = [
    ['module', 'المقاييس المفضلة', 'books', 'blue'],
    ['lesson', 'الدروس المفضلة', 'book-open', 'violet'],
    ['shared', 'ملفات ودروس الطلبة المفضلة', 'share', 'teal'],
  ];
  const remove = (f) => {
    setFavs(toggleFavorite(student.username, f));
    setNotice('حُذف من المفضلة.');
  };
  const open = (f) => {
    if (f.type === 'shared') { go('shared'); return; }
    const mod = modules.find((m) => m.id === (f.moduleId || f.id));
    if (mod) openModule(mod); else go('modules');
  };
  return (
    <>
      <h1 className="icon-title"><IconTile name="heart" tone="rose" size={48} /> المفضلة</h1>
      <p className="muted">مقاييسك ودروسك وملفات زملائك المحفوظة في مكان واحد. اضغط قلب أي مقياس أو درس أو مشاركة لإضافتها هنا.</p>
      {!favs.length && (
        <div className="card empty-state">
          <IconTile name="heart" tone="rose" size={56} />
          <h3>لا مفضلة بعد</h3>
          <p className="muted">تصفح المقاييس أو ملفات الطلبة واضغط زر القلب لحفظ ما يعجبك هنا.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={() => go('modules')}>تصفح المقاييس</button>
            <button className="btn secondary" onClick={() => go('shared')}>ملفات ودروس الطلبة</button>
          </div>
        </div>
      )}
      {groups.map(([type, label, ico, tone]) => {
        const list = favs.filter((f) => f.type === type);
        if (!list.length) return null;
        return (
          <section key={type}>
            <div className="section-head"><h2>{label}</h2><span className="muted">{list.length}</span></div>
            <div className="grid">
              {list.map((f) => (
                <div className="card fav-card" key={`${f.type}-${f.id}`}>
                  <IconTile name={ico} tone={tone} size={44} />
                  <h3>{f.title}</h3>
                  {f.subtitle && <p className="muted">{f.subtitle}</p>}
                  <div className="row">
                    <button className="btn small" onClick={() => open(f)}>فتح</button>
                    <button className="btn ghost small" onClick={() => remove(f)}>
                      <Icon name="trash" size={15} /> حذف من المفضلة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

// ---- «تحدي اليوم»: daily 10-question QCM from the student's specialty ----
export function DailyChallengePage({ db, update, student, modules, questionsOf, go, setNotice }) {
  const today = dayKey();
  const [daily, setDaily] = useState(() => loadDaily(student?.username));
  const [session, setSession] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const doneToday = daily.lastDay === today;

  const pool = useMemo(() => {
    if (!student) return modules;
    const mine = modules.filter((m) => (m.deptId === student.deptId || m.deptId === 'common') && m.level === student.level
      && (m.specialty === student.specialty || m.specialty === 'جذع مشترك' || m.specialty.startsWith('مسار')));
    const dept = modules.filter((m) => (m.deptId === student.deptId || m.deptId === 'common'));
    return mine.length >= 5 ? mine : (dept.length ? dept : modules);
  }, [modules, student]);

  const start = () => {
    const qs = dailyQuestions(pool, questionsOf, today);
    if (!qs.length) { setNotice('لا توجد أسئلة متاحة اليوم.'); return; }
    setSession(qs); setIdx(0); setAnswers({}); setResult(null);
  };

  const finish = () => {
    const correct = session.filter((q) => answers[q.id] === q.correctIndex).length;
    const score20 = Math.round((correct / session.length) * 20 * 100) / 100;
    const attempt = {
      id: uid(), studentId: student.id, moduleId: 'daily', moduleName: 'تحدي اليوم',
      total: session.length, correct, score20, seconds: 0, mode: 'daily',
      createdAt: new Date().toISOString(),
      details: session.map((q) => ({
        questionId: q.id, moduleId: q.moduleId, moduleName: q.moduleName,
        text: q.text, options: q.options, correctIndex: q.correctIndex,
        selectedIndex: answers[q.id] === undefined ? null : answers[q.id],
        chapter: q.chapter, difficulty: q.difficulty, explanation: q.explanation,
      })),
    };
    update((d) => { d.attempts.push(attempt); });
    const coins = awardCorrectAnswers(student.username, session, answers, 'تحدي اليوم');
    attempt.coinsGained = coins.gained;
    if (supabaseMode && student) {
      supabase.from('attempts').insert({
        student_id: student.id, module_id: 'daily', module_name: 'تحدي اليوم',
        total: attempt.total, correct, score20, seconds: 0, mode: 'daily',
      }).then(() => {});
    }
    setDaily(completeDaily(student.username, score20, today));
    setResult(attempt);
  };

  const shareResult = async () => {
    const text = resultShareText(student, result);
    try {
      if (navigator.share) await navigator.share({ title: 'نتيجتي في SEGC', text });
      else { await navigator.clipboard.writeText(text); setNotice('نُسخت نتيجتك، الصقها أين تشاء.'); }
    } catch { /* user cancelled */ }
  };
  const printCard = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html dir="rtl" lang="ar"><head><title>بطاقة نتيجتي — SEGC</title>
      <style>body{font-family:Tahoma,sans-serif;text-align:center;padding:48px;color:#12233f}
      .card{border:3px solid #0b53c4;border-radius:24px;padding:40px;max-width:520px;margin:auto}
      h1{color:#0b53c4}.score{font-size:64px;font-weight:800;color:#0b53c4}</style></head><body>
      <div class="card"><h1>SEGC — تحدي اليوم</h1><p>${student.name} (@${student.username})</p>
      <div class="score">${result.score20} / 20</div>
      <p>${result.correct} إجابة صحيحة من ${result.total} • سلسلة ${daily.streak} يوم</p>
      <p>https://is.gd/segcomarapp</p></div><script>window.print()</script></body></html>`);
    w.document.close();
  };

  return (
    <>
      <h1 className="icon-title"><IconTile name="flame" tone="gold" size={48} /> تحدي اليوم</h1>
      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card stat"><IconTile name="flame" tone="gold" size={44} /><b>{daily.streak}</b>يوم متتالٍ</div>
        <div className="card stat"><IconTile name="trophy" tone="gold" size={44} /><b>{daily.bestStreak || 0}</b>أفضل سلسلة</div>
        <div className="card stat"><IconTile name="target" tone="green" size={44} />
          <b>{doneToday ? `${daily.history?.[today] ?? '—'}/20` : '10'}</b>
          {doneToday ? 'نتيجة اليوم' : 'أسئلة اليوم من تخصصك'}
        </div>
      </div>

      {!session && !result && (
        <div className="card empty-state">
          <IconTile name="target" tone="green" size={56} />
          <h3>{doneToday ? 'أنجزت تحدي اليوم، أحسنت' : 'تحدي جديد بانتظارك اليوم'}</h3>
          <p className="muted">
            10 أسئلة QCM من مقاييس تخصصك، تتجدد كل يوم. إكماله يضيف نقاطاً إلى رصيدك
            ويحافظ على سلسلة أيامك المتتالية.
          </p>
          <button className="btn" onClick={start} disabled={doneToday}>
            <Icon name="target" size={18} /> {doneToday ? 'عد غداً لتحدٍّ جديد' : 'ابدأ تحدي اليوم'}
          </button>
        </div>
      )}

      {session && !result && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>السؤال {idx + 1} من {session.length}</b>
            <span className="chip amber">{session[idx].difficulty}</span>
          </div>
          <div className="progress"><div style={{ width: `${((idx + 1) / session.length) * 100}%` }} /></div>
          <p className="muted">{session[idx].moduleName} • {session[idx].chapter}</p>
          <h3>{session[idx].text}</h3>
          {session[idx].options.map((o, i) => (
            <button key={i} className={`option ${answers[session[idx].id] === i ? 'selected' : ''}`}
              onClick={() => setAnswers({ ...answers, [session[idx].id]: i })}>{o}</button>
          ))}
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
            <button className="btn secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>السابق</button>
            {idx < session.length - 1
              ? <button className="btn" onClick={() => setIdx(idx + 1)}>التالي</button>
              : <button className="btn" onClick={finish}>إنهاء وتصحيح</button>}
          </div>
        </div>
      )}

      {result && (
        <>
          <div className="card stat result-card">
            <IconTile name="award" tone="gold" size={52} />
            <b>{result.score20} / 20</b>
            <p className="muted">
              أجبت صحيحاً عن {result.correct} من {result.total}. سلسلتك الآن {daily.streak} يوم متتالٍ،
              وأُضيفت نقاط التحدي إلى رصيدك في «النقاط وترتيب الطلبة».
            </p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={shareResult}><Icon name="share" size={17} /> شارك نتيجتك</button>
              <button className="btn secondary" onClick={printCard}><Icon name="printer" size={17} /> بطاقة النتيجة / طباعة</button>
              <button className="btn ghost" onClick={() => go('leaderboard')}>ترتيب الطلبة</button>
            </div>
          </div>
          <h2>مراجعة الإجابات والشرح</h2>
          {session.map((q, i) => (
            <div className="card" key={q.id} style={{ marginBottom: 10 }}>
              <span className={`chip ${answers[q.id] === q.correctIndex ? 'green' : ''}`}>
                {answers[q.id] === q.correctIndex
                  ? <><Icon name="check-circle" size={15} /> صحيحة</>
                  : <><Icon name="x-circle" size={15} /> خاطئة</>}
              </span>
              <h3>{i + 1}. {q.text}</h3>
              {q.options.map((o, oi) => (
                <div key={oi} className={`option ${oi === q.correctIndex ? 'correct' : answers[q.id] === oi ? 'wrong' : ''}`}>{o}</div>
              ))}
              <p className="muted">الشرح: {q.explanation}</p>
            </div>
          ))}
        </>
      )}
    </>
  );
}
