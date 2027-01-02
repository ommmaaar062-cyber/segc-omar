import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LEVELS, DEPARTMENTS } from './catalog.js';
import {
  uid, supabaseMode, supabase, supabaseInsertPost, supabaseTogglePostLike, supabaseDeletePost,
} from './store.js';
import { loadPlanner, nearestExam } from './plus-core.js';
import {
  MOCK_EXAM, scoreQuestions, studentModules, generateSevenDayPlan, loadSevenDay, saveSevenDay,
  sevenDayProgress, buildChallengeUrl, challengeQuestions, loadChallenges, saveChallengeResult,
  progressMap, weeklyStats, loadBonus, claimChest, CHEST_BONUS, loadDailyQuestion,
  SUGGESTION_KIND, sortSuggestions, dayKeyOf, daysUntilDate,
} from './bundle-core.js';
import { Icon, IconTile } from './icons.jsx';
import { awardCorrectAnswers, awardPostCoins, awardLikeCoins } from './coins-core.js';
import { EquippedBadge } from './badge-chip.jsx';

const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || id || '';
const fmtClock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const APP_LINK = 'https://is.gd/segcomarapp';

async function shareText(title, text, setNotice) {
  try {
    if (navigator.share) { await navigator.share({ title, text }); return; }
    await navigator.clipboard.writeText(text);
    setNotice?.('نُسخ النص، الصقه أين تشاء.');
  } catch { /* cancelled */ }
}

function saveAttempt({ db, update, student, mod, questions, answers, seconds, mode, moduleName }) {
  const scored = scoreQuestions(questions, answers);
  const attempt = {
    id: uid(), studentId: student.id, moduleId: mod?.id || '',
    moduleName: moduleName || mod?.name || '',
    total: scored.total, correct: scored.correct, score20: scored.score20,
    seconds, mode, createdAt: new Date().toISOString(),
    details: questions.map((q) => ({
      questionId: q.id, moduleId: q.moduleId || mod?.id || '',
      moduleName: q.moduleName || mod?.name || '', text: q.text, options: q.options,
      correctIndex: q.correctIndex,
      selectedIndex: answers[q.id] === undefined ? null : answers[q.id],
      chapter: q.chapter, difficulty: q.difficulty, explanation: q.explanation,
    })),
  };
  update((d) => { d.attempts.push(attempt); });
  attempt.coinsGained = awardCorrectAnswers(student.username, questions, answers, moduleName || mod?.name || 'اختبار').gained;
  if (supabaseMode && student) {
    supabase.from('attempts').insert({
      student_id: student.id, module_id: attempt.moduleId, module_name: attempt.moduleName,
      total: attempt.total, correct: attempt.correct, score20: attempt.score20, seconds, mode,
    }).then(() => {});
  }
  return { attempt, scored };
}

/* ================= 1) امتحان محاكاة كامل ================= */
export function MockExamPage({ update, student, modules, questionsOf, go, setNotice }) {
  const mine = useMemo(() => studentModules(modules, student), [modules, student]);
  const [modId, setModId] = useState(mine[0]?.id || modules[0]?.id);
  const [session, setSession] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState({});
  const [left, setLeft] = useState(MOCK_EXAM.minutes * 60);
  const [result, setResult] = useState(null);
  const finishedRef = useRef(false);
  const mod = modules.find((m) => m.id === modId) || mine[0] || modules[0];

  const finish = (auto = false) => {
    if (!session || finishedRef.current) return;
    finishedRef.current = true;
    const seconds = MOCK_EXAM.minutes * 60 - left;
    const { attempt, scored } = saveAttempt({
      update, student, mod, questions: session, answers, seconds,
      mode: 'mock50', moduleName: `امتحان محاكاة — ${mod.name}`,
    });
    setResult({ attempt, scored, auto });
    if (auto) setNotice('انتهى وقت الامتحان، تم التسليم والتصحيح تلقائياً.');
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (!session || result) return undefined;
    const iv = setInterval(() => setLeft((s) => {
      if (s <= 1) { clearInterval(iv); setTimeout(() => finishRef.current(true), 0); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(iv);
  }, [session, result]);

  const start = () => {
    const bank = questionsOf(mod);
    const qs = [...bank].sort(() => Math.random() - 0.5).slice(0, MOCK_EXAM.questions);
    if (!qs.length) { setNotice('لا توجد أسئلة في هذا المقياس بعد.'); return; }
    finishedRef.current = false;
    setSession(qs); setIdx(0); setAnswers({}); setFlags({});
    setLeft(MOCK_EXAM.minutes * 60); setResult(null);
    window.scrollTo(0, 0);
  };

  if (!mod) return <p>لا توجد مقاييس بعد.</p>;
  const answered = session ? session.filter((q) => answers[q.id] !== undefined).length : 0;

  return (
    <>
      <h1 className="icon-title"><IconTile name="clipboard-check" tone="green" size={44} /> امتحان محاكاة كامل</h1>
      <p className="muted">
        امتحان حقيقي بظروف الامتحان: {MOCK_EXAM.questions} سؤالاً في {MOCK_EXAM.minutes} دقيقة،
        عدّاد تنازلي وتسليم تلقائي عند انتهاء الوقت، تنقّل بين الأسئلة وعلم للمراجعة،
        والشرح لا يظهر إلا بعد التصحيح.
      </p>
      {!session && (
        <div className="card">
          <label>المقياس (مقاييس تخصصك أولاً)</label>
          <select value={modId} onChange={(e) => setModId(e.target.value)}>
            <optgroup label="مقاييسي">
              {mine.map((m) => <option key={m.id} value={m.id}>{m.level} • {m.semester} • {m.name}</option>)}
            </optgroup>
            <optgroup label="كل المقاييس">
              {modules.map((m) => <option key={m.id} value={m.id}>{m.level} • {m.semester} • {m.name} ({m.specialty})</option>)}
            </optgroup>
          </select>
          <div className="row">
            <span className="chip green">{MOCK_EXAM.questions} سؤالاً</span>
            <span className="chip amber">{MOCK_EXAM.minutes} دقيقة</span>
            <span className="chip">النتيجة من 20 + نقاط</span>
          </div>
          <button className="btn" style={{ marginTop: 10 }} onClick={start}>
            <Icon name="play" size={18} /> ابدأ امتحان المحاكاة
          </button>
        </div>
      )}

      {session && !result && (
        <div className="card exam-mode">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>السؤال {idx + 1} من {session.length}</b>
            <span className={`chip ${left <= 300 ? 'amber' : ''}`}>
              <Icon name="timer" size={15} /> الوقت المتبقي {fmtClock(left)}
            </span>
            <span className="chip green">أجبت عن {answered}/{session.length}</span>
          </div>
          <div className="progress"><div style={{ width: `${(answered / session.length) * 100}%` }} /></div>
          <div className="mock-nav" aria-label="التنقل بين الأسئلة">
            {session.map((q, i) => (
              <button key={q.id} type="button"
                className={`mock-nav-btn ${i === idx ? 'current' : ''} ${answers[q.id] !== undefined ? 'answered' : ''} ${flags[q.id] ? 'flagged' : ''}`}
                aria-label={`السؤال ${i + 1}${flags[q.id] ? ' (معلّم للمراجعة)' : ''}`}
                onClick={() => setIdx(i)}>{i + 1}</button>
            ))}
          </div>
          <p className="muted">{session[idx].chapter} • {session[idx].difficulty}</p>
          <h3>{session[idx].text}</h3>
          {session[idx].options.map((o, i) => (
            <button key={i} className={`option ${answers[session[idx].id] === i ? 'selected' : ''}`}
              onClick={() => setAnswers({ ...answers, [session[idx].id]: i })}>{o}</button>
          ))}
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
            <button className="btn secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>السابق</button>
            <button className={`btn ${flags[session[idx].id] ? '' : 'ghost'}`}
              aria-pressed={Boolean(flags[session[idx].id])}
              onClick={() => setFlags({ ...flags, [session[idx].id]: !flags[session[idx].id] })}>
              <Icon name="flag" size={17} /> {flags[session[idx].id] ? 'معلّم للمراجعة' : 'علّم للمراجعة'}
            </button>
            {idx < session.length - 1
              ? <button className="btn" onClick={() => setIdx(idx + 1)}>التالي</button>
              : <button className="btn" onClick={() => {
                const un = session.length - answered;
                if (un && !window.confirm(`لديك ${un} سؤالاً دون إجابة. تسليم الامتحان الآن؟`)) return;
                finish(false);
              }}>تسليم وتصحيح</button>}
          </div>
          {idx < session.length - 1 && (
            <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => {
              const un = session.length - answered;
              if (!window.confirm(`تسليم الامتحان الآن؟ بقي ${un} سؤالاً دون إجابة.`)) return;
              finish(false);
            }}>تسليم الامتحان قبل الوقت</button>
          )}
        </div>
      )}

      {result && (
        <>
          <div className="card stat">
            <b>{result.attempt.score20} / 20</b>
            <p className="muted">
              {result.auto ? 'سُلّم تلقائياً عند انتهاء الوقت. ' : ''}
              أجبت صحيحاً عن {result.scored.correct} من {result.scored.total} سؤالاً في {mod.name}.
              حُفظت نتيجتك وأضيفت نقاط الاختبار إلى حسابك.
            </p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={() => { setSession(null); setResult(null); }}>امتحان محاكاة جديد</button>
              <button className="btn secondary" onClick={() => go('progress')}>متابعة التقدم</button>
              <button className="btn ghost" onClick={() => shareText('نتيجتي في SEGC',
                `نتيجتي في امتحان محاكاة SEGC: ${result.attempt.score20}/20 في «${mod.name}». جرّب بنفسك: ${APP_LINK}`, setNotice)}>
                <Icon name="share" size={17} /> شارك نتيجتك
              </button>
            </div>
          </div>
          <h2>نتيجتك حسب الفصول</h2>
          <div className="card">
            {result.scored.chapters.map((c) => (
              <div key={c.chapter} className="chapter-row">
                <span>{c.chapter}</span>
                <span className="chapter-bar"><span style={{ width: `${c.pct}%` }} /></span>
                <b>{c.correct}/{c.total} ({c.pct}%)</b>
              </div>
            ))}
          </div>
          <h2>مراجعة الأسئلة الخاطئة ({result.scored.wrong.length})</h2>
          {result.scored.wrong.length === 0 && (
            <div className="card empty-state"><IconTile name="trophy" tone="gold" size={52} />
              <h3>علامة كاملة</h3><p className="muted">لا أسئلة خاطئة في هذا الامتحان. أحسنت.</p></div>
          )}
          {result.scored.wrong.map((q, i) => (
            <div className="card" key={q.id} style={{ marginBottom: 10 }}>
              <span className="chip">{q.chapter}</span>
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

/* ================= 2) خطة مراجعة 7 أيام ================= */
export function SevenDayPage({ student, modules, go, openModule, setNotice }) {
  const mine = useMemo(() => studentModules(modules, student), [modules, student]);
  const saved = useMemo(() => loadSevenDay(student?.username), [student?.username]);
  const nearest = nearestExam(loadPlanner().exams);
  const [examDate, setExamDate] = useState(saved.examDate || nearest?.date || '');
  const [selected, setSelected] = useState(
    saved.moduleIds?.length ? saved.moduleIds : mine.slice(0, 6).map((m) => m.id),
  );
  const [plan, setPlan] = useState(saved.plan);
  const [done, setDone] = useState(saved.done || {});
  const progress = sevenDayProgress(plan, done);
  const until = examDate ? daysUntilDate(examDate) : null;

  const persist = (next) => saveSevenDay(student?.username, next);
  const generate = () => {
    const mods = modules.filter((m) => selected.includes(m.id));
    if (!mods.length) { setNotice('اختر مقياساً واحداً على الأقل لبناء الخطة.'); return; }
    if (!examDate) { setNotice('اختر تاريخ الامتحان أولاً.'); return; }
    const nextPlan = generateSevenDayPlan({ examDate, modules: mods });
    setPlan(nextPlan);
    persist({ examDate, moduleIds: selected, done, plan: nextPlan });
    setNotice('تم إنشاء خطة مراجعة 7 أيام. علّم على المهام كلما أنجزتها.');
  };
  const toggleTask = (taskId) => {
    const nextDone = { ...done, [taskId]: !done[taskId] };
    setDone(nextDone);
    persist({ examDate, moduleIds: selected, done: nextDone, plan });
  };

  return (
    <>
      <h1 className="icon-title"><IconTile name="calendar" tone="blue" size={44} /> خطة مراجعة 7 أيام</h1>
      <p className="muted">
        خطة مركزة في الأيام السبعة قبل الامتحان: دروس، تمارين، QCM، امتحان محاكاة،
        ومراجعة أخيرة خفيفة. اختر تاريخ الامتحان ومقاييسك ودع الخطة توزع المهام.
      </p>
      <div className="card">
        <label>تاريخ الامتحان</label>
        <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
        {until !== null && (
          <p className="muted">{until < 0 ? 'هذا التاريخ فات، اختر امتحاناً قادماً.'
            : until === 0 ? 'الامتحان اليوم — ركّز على المراجعة الأخيرة الخفيفة.'
              : `بقي ${until} يوماً على الامتحان${until < 7 ? ' — الخطة ستتقلص إلى الأيام المتبقية' : ''}.`}</p>
        )}
        <label>المقاييس الداخلة في الخطة ({selected.length} مختارة)</label>
        <div className="check-grid">
          {mine.map((m) => (
            <label key={m.id} className="check-row">
              <input type="checkbox" checked={selected.includes(m.id)}
                onChange={(e) => setSelected(e.target.checked
                  ? [...selected, m.id] : selected.filter((id) => id !== m.id))} />
              <span>{m.name} <small className="muted">{m.level} {m.semester}</small></span>
            </label>
          ))}
        </div>
        <button className="btn" onClick={generate}><Icon name="list-checks" size={18} /> أنشئ خطة 7 أيام</button>
        <button className="btn ghost" style={{ marginInlineStart: 8 }} onClick={() => go('planner')}>
          مخطط الامتحانات الكامل
        </button>
      </div>

      {plan?.days?.length > 0 && (
        <>
          <div className="card" style={{ marginTop: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>تقدم الخطة: {progress.finished}/{progress.total} مهمة</b>
              <span className="chip green">{progress.pct}%</span>
            </div>
            <div className="progress"><div style={{ width: `${progress.pct}%` }} /></div>
            {progress.pct === 100 && <p className="muted">أكملت الخطة كاملة. بالتوفيق في الامتحان.</p>}
          </div>
          {plan.days.map((day) => (
            <div className="card" key={day.date} style={{ marginTop: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>اليوم {day.dayNumber} — {day.focus}</h3>
                <span className="chip">{new Date(`${day.date}T00:00:00`).toLocaleDateString('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              </div>
              {day.tasks.map((task) => (
                <div key={task.id} className="task-row">
                  <label className="check-row" style={{ flex: 1 }}>
                    <input type="checkbox" checked={Boolean(done[task.id])}
                      onChange={() => toggleTask(task.id)} />
                    <span className={done[task.id] ? 'task-done' : ''}>{task.label}</span>
                  </label>
                  {task.kind === 'mock-exam'
                    ? <button className="btn small secondary" onClick={() => go('mockExam')}>ابدأ المحاكاة</button>
                    : task.moduleId && (
                      <button className="btn small ghost" onClick={() => {
                        const mod = modules.find((m) => m.id === task.moduleId);
                        if (mod) openModule(mod);
                      }}>فتح المقياس</button>
                    )}
                </div>
              ))}
            </div>
          ))}
        </>
      )}
    </>
  );
}

/* ================= 4) تحدي صديق برابط ================= */
export function ChallengePage({ update, student, modules, questionsOf, go, setNotice, pendingChallenge, clearPending }) {
  const mine = useMemo(() => studentModules(modules, student), [modules, student]);
  const [modId, setModId] = useState(mine[0]?.id || modules[0]?.id);
  const [myLink, setMyLink] = useState('');
  const [session, setSession] = useState(null); // {challenge, questions, mod}
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(() => loadChallenges(student?.username));
  const mod = modules.find((m) => m.id === modId) || mine[0];

  const startChallenge = (challenge) => {
    const target = modules.find((m) => m.id === challenge.moduleId);
    if (!target) { setNotice('هذا التحدي يخص مقياساً غير موجود في الكتالوج الحالي.'); return; }
    const qs = challengeQuestions(questionsOf(target), challenge.seed);
    setSession({ challenge, questions: qs, mod: target });
    setIdx(0); setAnswers({}); setResult(null);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    if (pendingChallenge) { startChallenge(pendingChallenge); clearPending?.(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingChallenge]);

  // Create: play first (10 seeded questions), then the link carries my score.
  const createAndPlay = () => {
    const seed = `${Date.now().toString(36)}-${uid()}`;
    startChallenge({
      moduleId: mod.id, moduleName: mod.name, seed,
      by: student.name, byUsername: student.username, score: null, mine: true,
    });
  };

  const finish = () => {
    const { attempt, scored } = saveAttempt({
      update, student, mod: session.mod, questions: session.questions, answers,
      seconds: 0, mode: 'challenge10',
      moduleName: `تحدي صديق — ${session.mod.name}`,
    });
    const theirs = session.challenge.score;
    const link = buildChallengeUrl(window.location.href, {
      moduleId: session.mod.id, moduleName: session.mod.name, seed: session.challenge.seed,
      by: student.name, byUsername: student.username, score: scored.correct,
    });
    setResult({ attempt, scored, theirs, link });
    if (!session.challenge.mine) {
      setHistory(saveChallengeResult(student?.username, {
        moduleName: session.mod.name, myScore: scored.correct,
        theirScore: theirs, by: session.challenge.by || '', byUsername: session.challenge.byUsername || '',
      }));
    }
  };

  return (
    <>
      <h1 className="icon-title"><IconTile name="trophy" tone="gold" size={44} /> تحدي صديق برابط</h1>
      <p className="muted">
        اختر مقياساً والعب 10 أسئلة، ثم ابعث الرابط لصاحبك: يلعب نفس الأسئلة بالضبط
        بعد تسجيل دخوله، وتظهر له نتيجتك ليقارنها بنتيجته.
      </p>

      {!session && (
        <div className="card">
          <label>مقياس التحدي</label>
          <select value={modId} onChange={(e) => setModId(e.target.value)}>
            {mine.map((m) => <option key={m.id} value={m.id}>{m.level} • {m.semester} • {m.name}</option>)}
          </select>
          <button className="btn" onClick={createAndPlay}>
            <Icon name="play" size={18} /> العب التحدي وأنشئ الرابط
          </button>
          {myLink && <p className="muted" dir="ltr" style={{ wordBreak: 'break-all' }}>{myLink}</p>}
        </div>
      )}

      {session && !result && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>تحدي {session.mod.name} — السؤال {idx + 1} من {session.questions.length}</b>
            {session.challenge.byUsername && !session.challenge.mine && (
              <span className="chip amber">من @{session.challenge.byUsername}
                {session.challenge.score !== null && session.challenge.score !== undefined
                  ? ` — نتيجته ${session.challenge.score}/${session.questions.length}` : ''}</span>
            )}
          </div>
          <div className="progress"><div style={{ width: `${((idx + 1) / session.questions.length) * 100}%` }} /></div>
          <h3>{session.questions[idx].text}</h3>
          {session.questions[idx].options.map((o, i) => (
            <button key={i} className={`option ${answers[session.questions[idx].id] === i ? 'selected' : ''}`}
              onClick={() => setAnswers({ ...answers, [session.questions[idx].id]: i })}>{o}</button>
          ))}
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
            <button className="btn secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>السابق</button>
            {idx < session.questions.length - 1
              ? <button className="btn" onClick={() => setIdx(idx + 1)}>التالي</button>
              : <button className="btn" onClick={finish}>إنهاء التحدي</button>}
          </div>
        </div>
      )}

      {result && (
        <div className="card stat">
          <b>{result.scored.correct} / {result.scored.total}</b>
          <p className="muted">
            نتيجتك في تحدي {session.mod.name}: {result.attempt.score20}/20.
            {result.theirs !== null && result.theirs !== undefined && (
              <> نتيجة صاحب التحدي: {result.theirs}/{result.scored.total} — {
                result.scored.correct > result.theirs ? 'فزت عليه، أحسنت.'
                  : result.scored.correct === result.theirs ? 'تعادلتم.'
                    : 'خسرت هذه المرة، عاود التحدي.'}</>
            )}
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={() => shareText('تحدي SEGC',
              `تحديتك في مقياس «${session.mod.name}» على SEGC: جبت ${result.scored.correct}/${result.scored.total}. العب نفس الأسئلة وحاول تتفوق عليّ: ${result.link}`, setNotice)}>
              <Icon name="share" size={17} /> ابعث التحدي لصديق
            </button>
            <button className="btn secondary" onClick={async () => {
              try { await navigator.clipboard.writeText(result.link); setMyLink(result.link); setNotice('نُسخ رابط التحدي.'); }
              catch { setMyLink(result.link); }
            }}><Icon name="copy" size={17} /> نسخ الرابط</button>
            <button className="btn ghost" onClick={() => { setSession(null); setResult(null); }}>تحدي جديد</button>
          </div>
          <p className="muted" dir="ltr" style={{ wordBreak: 'break-all', fontSize: 12.5 }}>{result.link}</p>
        </div>
      )}

      {!!history.length && !session && (
        <>
          <h2>تحديات لعبتها</h2>
          <div className="card">
            {history.map((h, i) => (
              <div key={i} className="task-row">
                <span style={{ flex: 1 }}><b>{h.moduleName}</b>
                  <small className="muted"> ضد {h.by || `@${h.byUsername}`} — {new Date(h.at).toLocaleDateString('ar-DZ')}</small></span>
                <span className={`chip ${h.myScore > h.theirScore ? 'green' : 'amber'}`}>
                  أنت {h.myScore} — هو {h.theirScore}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/* ================= 5) خريطة تقدمي ================= */
export function ProgressMapPage({ db, student, modules, go }) {
  const stations = progressMap(modules, db.attempts, student, LEVELS);
  return (
    <>
      <h1 className="icon-title"><IconTile name="layers" tone="violet" size={44} /> خريطة تقدمي</h1>
      <p className="muted">
        طريقك من السنة الأولى ليسانس إلى الماستر: كل مستوى محطة، والمقياس يُحسب «ناجحاً»
        كي تجيب 10/20 على الأقل في اختبار منه.
      </p>
      <div className="progress-map">
        {stations.map((s, i) => (
          <React.Fragment key={s.levelId}>
            {i > 0 && <div className={`map-link ${stations[i - 1].state === 'done' ? 'done' : ''}`} aria-hidden="true" />}
            <div className={`card map-station ${s.state}`}>
              <span className="map-dot" aria-hidden="true">
                <Icon name={s.state === 'done' ? 'check' : s.state === 'current' ? 'target' : 'lock'} size={22} />
              </span>
              <div style={{ flex: 1 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0 }}>{s.levelId} — {s.name}</h3>
                  <span className={`chip ${s.state === 'current' ? 'green' : s.state === 'done' ? '' : 'amber'}`}>
                    {s.state === 'done' ? 'محطة سابقة' : s.state === 'current' ? 'أنت هنا' : 'محطة قادمة'}
                  </span>
                </div>
                <p className="muted" style={{ margin: '6px 0' }}>
                  نجحت في {s.passedModules} من {s.totalModules} مقياساً
                  {' '}• جرّبت {s.attemptedModules} مقياساً • {s.tests} اختباراً
                  {s.avg !== null ? ` • معدلك ${s.avg}/20` : ''}
                </p>
                <div className="progress"><div style={{ width: `${s.pct}%` }} /></div>
                <small className="muted">{s.pct}% من مقاييس هذه المحطة ناجحة</small>
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn" onClick={() => go('mockExam')}>امتحان محاكاة</button>
        <button className="btn secondary" onClick={() => go('progress')}>متابعة التقدم بالتفصيل</button>
        <button className="btn ghost" onClick={() => go('tests')}>اختبر نفسك</button>
      </div>
    </>
  );
}

/* ================= 6) صندوق مكافآت ================= */
export function RewardsPage({ db, student, shared, postsData, go, setNotice }) {
  const [bonus, setBonus] = useState(() => loadBonus(student?.username));
  const dailyQ = loadDailyQuestion(student?.username);
  const stats = weeklyStats({ db, student, shared, postsData, dailyQ });
  const claimed = Boolean(bonus.claims?.[stats.weekStart]);
  const claimsCount = Object.keys(bonus.claims || {}).length;

  const openChest = () => {
    const res = claimChest(student?.username, stats.weekStart);
    setBonus(res);
    if (res.claimed) setNotice(`فتحت صندوق المكافآت: +${res.gained} نقطة ووسام «صندوق الأسبوع».`);
  };

  return (
    <>
      <h1 className="icon-title"><IconTile name="gift" tone="gold" size={44} /> صندوق المكافآت</h1>
      <p className="muted">
        أكمل أهداف الأسبوع الأربعة وافتح الصندوق: +{CHEST_BONUS} نقطة ووسام خاص.
        الأهداف تتجدد كل اثنين.
      </p>
      <div className="grid" style={{ marginBottom: 14 }}>
        {stats.goals.map((g) => (
          <div className="card" key={g.key}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <IconTile name={g.icon} tone={g.tone} size={44} />
              <span className={`chip ${g.done ? 'green' : 'amber'}`}>{g.done ? 'أنجز' : `${g.count}/${g.target}`}</span>
            </div>
            <h3>{g.label}</h3>
            <div className="progress"><div style={{ width: `${Math.min(100, (g.count / g.target) * 100)}%` }} /></div>
          </div>
        ))}
      </div>
      <div className={`card chest-card ${stats.allDone && !claimed ? 'ready' : ''}`}>
        <IconTile name="gift" tone="gold" size={72} />
        <h2>{claimed ? 'فتحت صندوق هذا الأسبوع' : stats.allDone ? 'الصندوق جاهز للفتح' : 'الصندوق مقفل'}</h2>
        <p className="muted">
          {claimed
            ? `ربحت +${CHEST_BONUS} نقطة هذا الأسبوع. عد الاثنين القادم لأهداف جديدة.`
            : stats.allDone
              ? 'أنجزت كل الأهداف. افتح الصندوق وخذ مكافأتك.'
              : 'أكمل الأهداف الأربعة أعلاه ليُفتح الصندوق.'}
        </p>
        <button className="btn" disabled={!stats.allDone || claimed} onClick={openChest}>
          <Icon name="gift" size={18} /> افتح الصندوق (+{CHEST_BONUS} نقطة)
        </button>
        <p className="muted" style={{ marginTop: 10 }}>
          نقاط المكافآت عندك: <b>{bonus.total || 0}</b> • صناديق فتحتها: <b>{claimsCount}</b>
          {claimsCount > 0 ? ' • وسامك: صندوق الأسبوع' : ''}
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn secondary small" onClick={() => go('tests')}>اختبار</button>
          <button className="btn secondary small" onClick={() => go('community')}>منشور</button>
          <button className="btn secondary small" onClick={() => go('shared')}>مشاركة ملف</button>
          <button className="btn secondary small" onClick={() => go('home')}>سؤال اليوم</button>
        </div>
      </div>
    </>
  );
}

/* ================= 9) صندوق اقتراحات الطلبة ================= */
export function SuggestionsPage({ db, update, student, postsData, refreshPosts, go, setNotice }) {
  const cloud = supabaseMode;
  const source = cloud ? (postsData || { posts: [], likes: [] })
    : { posts: db.posts || [], likes: db.likes || [] };
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const suggestions = useMemo(() => {
    const all = sortSuggestions(source.posts, source.likes);
    return mineOnly ? all.filter((p) => p.authorId === student?.id) : all;
  }, [source.posts, source.likes, mineOnly, student?.id]);
  const myVotes = new Set((source.likes || []).filter((l) => l.studentId === student?.id).map((l) => l.postId));
  const commentsCount = (postId) => (cloud ? (postsData?.comments || []) : (db.comments || []))
    .filter((c) => c.postId === postId).length;

  const submit = async () => {
    if (title.trim().length < 4) { setNotice('اكتب عنوان اقتراح واضحاً (4 أحرف على الأقل).'); return; }
    setBusy(true);
    try {
      const post = {
        id: uid(), kind: SUGGESTION_KIND, title: title.trim(), body: body.trim(),
        author: student.name, authorUsername: student.username, authorId: student.id,
        university: student.university, deptId: student.deptId, specialty: student.specialty,
        level: student.level, semester: '', moduleId: '', moduleName: '',
        createdAt: new Date().toISOString(), images: [], pdf: null,
      };
      if (cloud) { const saved = await supabaseInsertPost(post); if (saved?.id) post.id = saved.id; await refreshPosts?.(); }
      else update((d) => { d.posts.unshift(post); });
      const c = awardPostCoins(student.username, 'post', post.id, post.title);
      setTitle(''); setBody('');
      setNotice(`نُشر اقتراحك. الطلبة يستطيعون التصويت عليه الآن${c.gained ? `، وحصلت على +${c.gained} عملات` : ''}.`);
    } catch (e) { setNotice(`تعذر نشر الاقتراح: ${e.message || 'حاول مجدداً.'}`); }
    finally { setBusy(false); }
  };

  const vote = async (post) => {
    const liked = myVotes.has(post.id);
    try {
      if (cloud) { await supabaseTogglePostLike(post.id, student.id, liked); await refreshPosts?.(); }
      else {
        update((d) => {
          d.likes = liked
            ? d.likes.filter((l) => !(l.postId === post.id && l.studentId === student.id))
            : [...d.likes, { id: uid(), postId: post.id, studentId: student.id }];
        });
      }
    } catch (e) { setNotice(`تعذر التصويت: ${e.message || 'حاول مجدداً.'}`); }
  };

  const remove = async (post) => {
    if (!window.confirm('حذف هذا الاقتراح؟')) return;
    try {
      if (cloud) { await supabaseDeletePost(post.id); await refreshPosts?.(); }
      else update((d) => { d.posts = d.posts.filter((p) => p.id !== post.id); });
    } catch (e) { setNotice(`تعذر الحذف: ${e.message || 'حاول مجدداً.'}`); }
  };

  return (
    <>
      <h1 className="icon-title"><IconTile name="lightbulb" tone="gold" size={44} /> صندوق اقتراحات الطلبة</h1>
      <p className="muted">
        اقترح ميزة جديدة لـ SEGC وصوّت على اقتراحات زملائك. الأكثر تصويتاً يظهر أولاً،
        والاقتراحات منشورة لكل الطلبة المسجلين.
      </p>
      <div className="card">
        <label>عنوان الاقتراح</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: وضع عدم الاتصال لتحميل الدروس" maxLength={120} />
        <label>اشرح الفكرة (اختياري)</label>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3}
          placeholder="كيف ستفيد الطلبة؟" />
        <button className="btn" disabled={busy} onClick={submit}>
          <Icon name="send" size={17} /> {busy ? 'جارٍ النشر…' : 'انشر الاقتراح'}
        </button>
      </div>
      <div className="tabs">
        <button className={`tab ${!mineOnly ? 'active' : ''}`} onClick={() => setMineOnly(false)}>
          كل الاقتراحات ({suggestions.length && !mineOnly ? suggestions.length : sortSuggestions(source.posts, source.likes).length})
        </button>
        <button className={`tab ${mineOnly ? 'active' : ''}`} onClick={() => setMineOnly(true)}>اقتراحاتي</button>
      </div>
      {suggestions.length === 0 && (
        <div className="card empty-state">
          <IconTile name="lightbulb" tone="gold" size={52} />
          <h3>لا اقتراحات بعد</h3>
          <p className="muted">{mineOnly ? 'لم تنشر اقتراحاً بعد.' : 'كن أول من يقترح ميزة جديدة.'}</p>
        </div>
      )}
      {suggestions.map((p, i) => (
        <div className="card suggestion-row" key={p.id}>
          <button type="button" className={`vote-btn ${myVotes.has(p.id) ? 'voted' : ''}`}
            aria-pressed={myVotes.has(p.id)} aria-label={`التصويت على اقتراح ${p.title}`}
            onClick={() => vote(p)}>
            <Icon name="arrow-up" size={20} />
            <b>{p.votes}</b>
            <small>صوت</small>
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="row">
              {i === 0 && p.votes > 0 && <span className="chip green">الأكثر تصويتاً</span>}
              <span className="chip">{deptName(p.deptId)}</span>
            </div>
            <h3>{p.title}</h3>
            {p.body && <p className="muted">{p.body}</p>}
            <p className="muted">
              {p.author} <EquippedBadge username={p.authorUsername} small /> <span dir="ltr">@{p.authorUsername}</span>
              {' '}• {new Date(p.createdAt).toLocaleDateString('ar-DZ')}
              {' '}• {commentsCount(p.id)} تعليق
            </p>
            <div className="row">
              <button className="btn ghost small" onClick={() => go('community')}>
                <Icon name="message-circle" size={15} /> ناقش في منشورات الطلبة
              </button>
              {(p.authorId === student?.id || student?.role === 'admin') && (
                <button className="btn ghost small" onClick={() => remove(p)}>
                  <Icon name="trash" size={15} /> حذف
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

/* ================= 10) من نحن ================= */
export function AboutPage({ modules, go, setNotice }) {
  const features = [
    ['books', 'blue', 'المقاييس والدروس', '1443 مقياساً (منها تاريخ وقائع الجزائر وأساسيات بايثون 1 وبايثون 2 في السنة الأولى من مصادر رسمية، و24 مقياساً جديداً ورياضيات مالية في السنة الثانية لكل الشعب)، لكل مقياس روابط مباشرة لمحاضرات ومطبوعات خارجية وسلاسل وحلولها PDF وامتحانات PDF من الجامعات، ومراجع وكتب وكل ما يتعلق بالبحث في كل مقياس (كتب مجاله ومجلات ASJP وملف مراجع PDF)، وملخص قوانين برموزه يقدر أي طالب يعدلها، مع المصادر.'],
    ['clipboard-check', 'green', 'بنك أسئلة QCM', '50 سؤالاً في كل مقياس، اختبارات وامتحان محاكاة كامل بوقت حقيقي.'],
    ['share', 'teal', 'ملفات ودروس الطلبة', 'الطلبة يشاركون المحاضرات والملخصات PDF وصوراً، وتصل للجميع.'],
    ['users', 'violet', 'منشورات الطلبة', 'أسئلة ونقاشات وتعليقات وتصويت على الاقتراحات.'],
    ['trophy', 'gold', 'نقاط وتحديات', 'تحدي اليوم، سؤال اليوم، تحدي صديق برابط، وصندوق مكافآت أسبوعي.'],
    ['calendar', 'sky', 'تخطيط المراجعة', 'مخطط امتحانات وخطة مراجعة 7 أيام وعدّاد للعطلة والامتحانات.'],
  ];
  const shareApp = () => shareText('SEGC',
    `SEGC — منصة طلبة العلوم الاقتصادية والتجارية وعلوم التسيير والمحاسبة والمالية: دروس، 50 سؤالاً في كل مقياس، ملفات الطلبة ومنشوراتهم. ${APP_LINK}`, setNotice);
  return (
    <>
      <section className="hero about-hero">
        <div className="hero-head">
          <span className="hero-badge"><img src={`${import.meta.env.BASE_URL}icons/icon-512.png?v=321`} alt="SEGC — معًا نحو النجاح" /></span>
          <h1 className="hero-title">SEGC</h1>
        </div>
        <p>
          منصة جامعية رقمية مجانية لطلبة العلوم الاقتصادية والتجارية وعلوم التسيير
          والمحاسبة والمالية في الجزائر: راجع دروسك، تدرّب على الأسئلة، وشارك ملفاتك
          مع زملائك في مكان واحد.
        </p>
        <p style={{ marginTop: 10 }}><b>SEGC — معًا نحو النجاح، تم تطويره من عمر قويدري</b></p>
      </section>

      <div className="grid" style={{ margin: '16px 0' }}>
        <div className="card stat"><IconTile name="books" tone="blue" size={44} /><b>{modules.length}</b>مقياساً</div>
        <div className="card stat"><IconTile name="clipboard-check" tone="green" size={44} /><b>{modules.length * 50}+</b>سؤال QCM</div>
        <div className="card stat"><IconTile name="landmark" tone="gold" size={44} /><b>4</b>أقسام جامعية</div>
        <div className="card stat"><IconTile name="graduation-cap" tone="violet" size={44} /><b>37</b>تخصصاً + جذع مشترك</div>
      </div>

      <h2>قصة SEGC</h2>
      <div className="card">
        <p className="muted" style={{ fontSize: 15.5 }}>
          بدأت SEGC من حاجة بسيطة: طالب يبحث عن دروسه وملخصاته وأسئلة الامتحانات في
          مكان واحد بدل التشتت بين المجموعات والملفات. اليوم تجمع المنصة المقاييس
          والدروس وبنك الأسئلة ومشاركات الطلبة ومنشوراتهم، بدخول بسيط باسم المستخدم
          فقط دون كلمة سر، وتعمل على الهاتف كتطبيق قابل للتثبيت.
        </p>
        <p className="muted" style={{ fontSize: 15.5 }}>
          الكتالوج رُوجع تخصصاً بتخصص وقورن بجامعات جزائرية عدة، وهو مكتبة وطنية جامعة: التخصصات والمقاييس تختلف من جامعة لأخرى، فليس برنامجاً رسمياً لجامعة بعينها،
          والمحتوى الذي ينشره الطلبة يبقى مسؤولية ناشريه مع إمكانية الإبلاغ والإشراف.
        </p>
      </div>

      <h2>ماذا تجد في SEGC؟</h2>
      <div className="grid">
        {features.map(([icon, tone, title, desc]) => (
          <div className="card" key={title}>
            <IconTile name={icon} tone={tone} size={48} />
            <h3>{title}</h3>
            <p className="muted">{desc}</p>
          </div>
        ))}
      </div>

      <h2>تابعنا على فيسبوك</h2>
      <div className="card">
        <p className="muted">تابع صفحة SEGC الرسمية على فيسبوك ليصلك جديد التطبيق والمنشورات الموجهة للطلبة.</p>
        <div className="row">
          <a className="btn" href="https://www.facebook.com/profile.php?id=61582188165362" target="_blank" rel="noreferrer">
            <Icon name="facebook" size={17} /> تابعنا على فيسبوك
          </a>
        </div>
      </div>

      <h2>شارك التطبيق مع زملائك</h2>
      <div className="card">
        <p className="muted">رابط التطبيق: <b dir="ltr">{APP_LINK}</b></p>
        <div className="row">
          <button className="btn" onClick={shareApp}><Icon name="share" size={17} /> مشاركة</button>
          <a className="btn secondary" target="_blank" rel="noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(`SEGC — منصة الطلبة الجامعية: ${APP_LINK}`)}`}>
            واتساب
          </a>
          <a className="btn secondary" target="_blank" rel="noreferrer"
            href={`https://t.me/share/url?url=${encodeURIComponent(APP_LINK)}&text=${encodeURIComponent('SEGC — منصة الطلبة الجامعية')}`}>
            تيليغرام
          </a>
          <a className="btn secondary" target="_blank" rel="noreferrer"
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(APP_LINK)}`}>
            فيسبوك
          </a>
          <button className="btn ghost" onClick={async () => {
            try { await navigator.clipboard.writeText(APP_LINK); setNotice('نُسخ رابط SEGC.'); } catch { /* noop */ }
          }}><Icon name="copy" size={17} /> نسخ الرابط</button>
        </div>
        <p className="muted" style={{ marginTop: 12 }}>
          عندك فكرة ميزة جديدة؟{' '}
          <button className="btn ghost small" onClick={() => go('suggestions')}>
            <Icon name="lightbulb" size={15} /> صندوق اقتراحات الطلبة
          </button>
        </p>
      </div>
      <p className="muted" style={{ textAlign: 'center', marginTop: 16 }}>
        SEGC v3.5.0 — تم تطويره من عمر قويدري
      </p>
    </>
  );
}
