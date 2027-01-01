import React, { useEffect, useMemo, useState } from 'react';
import { DEPARTMENTS, LEVELS } from './catalog.js';
import { moduleLaws } from './lectures-core.js';
import { fetchAllLawEdits, applyLawEdits } from './law-edits.js';
import { uid, supabaseMode, supabaseFetchCoinProfiles, supabaseSyncCoins } from './store.js';
import { loadCoins, buildCoinLeaderboard, COIN_RULES, BADGE_SHOP, buyBadge, equipBadge } from './coins-core.js';
import { EquippedBadge } from './badge-chip.jsx';
import { Icon, IconTile } from './icons.jsx';
import {
  buildNotifications, loadPlanner, savePlanner, dateKey, daysUntil, countdownLabel,
  nearestExam, generatePlanTasks, mergePlanTasks, computeMyPoints,
  matchesQuery, POINT_RULES,
} from './plus-core.js';

const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || id || '';
const levelName = (id) => LEVELS.find((l) => l.id === id)?.name || id || '';

function relTime(iso) {
  const t = new Date(iso || 0).getTime();
  if (!t) return '';
  const diff = Date.now() - t;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `قبل ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `قبل ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'أمس';
  if (days < 30) return `قبل ${days} يوماً`;
  return new Date(t).toLocaleDateString('ar-DZ');
}
const fmtDate = (dateStr) => new Date(`${dateStr}T00:00:00`)
  .toLocaleDateString('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function PageHead({ icon, tone, title, desc }) {
  return (
    <div className="feature-head">
      <IconTile name={icon} tone={tone} size={56} />
      <div><h1>{title}</h1><p className="muted">{desc}</p></div>
    </div>
  );
}

/* ================= الإشعارات ================= */
export function NotificationsPage({ shared, postsData, student, notifState, setNotifState, go, setNotice }) {
  const { list, unread, likeCounts } = useMemo(
    () => buildNotifications(shared, student, notifState, postsData),
    [shared, postsData, student, notifState],
  );
  const permission = typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';

  const markAllRead = () => {
    setNotifState({
      ...notifState,
      lastSeen: Date.now(),
      readIds: [...new Set([...(notifState.readIds || []), ...list.map((n) => n.id)])].slice(-300),
      likeCounts,
    });
    setNotice('تم تعليم كل الإشعارات كمقروءة.');
  };
  const openItem = (n) => {
    setNotifState({
      ...notifState,
      readIds: [...new Set([...(notifState.readIds || []), n.id])].slice(-300),
    });
    go(n.target || 'shared');
  };
  const enableBrowser = async () => {
    if (permission === 'unsupported') { setNotice('إشعارات المتصفح غير مدعومة هنا. الإشعارات داخل التطبيق تبقى تعمل.'); return; }
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      setNotifState({ ...notifState, browserOptIn: true });
      setNotice('تم تفعيل إشعارات المتصفح: سنعلمك عند وصول مشاركات وتعليقات جديدة أثناء استخدام التطبيق.');
    } else {
      setNotice('لم يتم السماح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح، وإشعارات داخل التطبيق تبقى تعمل.');
    }
  };

  return (
    <>
      <PageHead icon="bell-ring" tone="gold" title="الإشعارات"
        desc="مشاركات الطلبة الجديدة منذ آخر زيارة، والتعليقات والإعجابات على ملفاتك ودروسك." />
      <div className="row" style={{ marginBottom: 14 }}>
        <span className={`chip ${unread ? 'amber' : 'green'}`}>
          {unread ? `${unread} إشعار غير مقروء` : 'لا إشعارات غير مقروءة'}
        </span>
        <button className="btn secondary small" onClick={markAllRead} disabled={!list.length}>
          <Icon name="check-circle" size={16} /> تعليم الكل كمقروء
        </button>
        {permission !== 'granted' || !notifState.browserOptIn ? (
          <button className="btn small" onClick={enableBrowser}>
            <Icon name="bell" size={16} /> تفعيل إشعارات المتصفح
          </button>
        ) : (
          <span className="chip green"><Icon name="bell-ring" size={14} /> إشعارات المتصفح مفعّلة</span>
        )}
      </div>
      {!supabaseMode && (
        <div className="notice">أنت في الوضع المحلي: الإشعارات تخص المشاركات على هذا الجهاز فقط. في وضع السحابة تصلك مشاركات كل الطلبة.</div>
      )}
      {!list.length && (
        <div className="card empty-state">
          <IconTile name="bell" tone="gold" size={56} />
          <h3>لا إشعارات جديدة</h3>
          <p className="muted">عندما ينشر زملاؤك ملفات أو دروساً جديدة، أو يعلّقون على مشاركاتك، ستظهر هنا.</p>
          <button className="btn" onClick={() => go('shared')}>تصفح ملفات ودروس الطلبة</button>
        </div>
      )}
      <div className="notif-list">
        {list.map((n) => (
          <button type="button" key={n.id} className={`card notif-item ${n.unread ? 'unread' : ''}`} onClick={() => openItem(n)}>
            <IconTile name={n.icon} tone={n.tone} size={46} />
            <span className="notif-body">
              <b>{n.title}</b>
              <small>{n.body}</small>
            </span>
            <span className="notif-meta">
              {n.unread && <span className="notif-dot" aria-label="غير مقروء" />}
              <small className="muted">{relTime(n.createdAt)}</small>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

/* ================= مخطط المراجعة والامتحانات ================= */
export function PlannerPage({ modules, student, setNotice, go, openModule }) {
  const [planner, setPlanner] = useState(loadPlanner);
  const [moduleName, setModuleName] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [manualTask, setManualTask] = useState('');

  const persist = (next) => { setPlanner(next); savePlanner(next); };
  const todayKey = dateKey(new Date());
  const exams = useMemo(
    () => [...planner.exams].map((e) => ({ ...e, days: daysUntil(e.date) })).sort((a, b) => a.days - b.days),
    [planner.exams],
  );
  const nearest = nearestExam(planner.exams);
  const todayTasks = planner.tasks.filter((t) => t.date === todayKey);
  const upcoming = planner.tasks.filter((t) => t.date > todayKey).slice(0, 21);
  const doneCount = planner.tasks.filter((t) => t.done).length;
  const planPct = planner.tasks.length ? Math.round((doneCount / planner.tasks.length) * 100) : 0;
  const myModules = useMemo(() => {
    const mine = modules.filter((m) => m.level === student.level && (m.deptId === student.deptId || m.deptId === 'common'));
    return mine.length ? mine : modules;
  }, [modules, student]);

  const addExam = () => {
    const name = moduleName.trim();
    if (!name) { setNotice('اختر مقياساً أولاً.'); return; }
    if (!date) { setNotice('اختر تاريخ الامتحان.'); return; }
    const mod = modules.find((m) => m.name === name);
    const exam = { id: uid(), moduleId: mod?.id || '', moduleName: name, date, note: note.trim() };
    const nextExams = [...planner.exams, exam];
    persist({ exams: nextExams, tasks: mergePlanTasks(planner.tasks, generatePlanTasks(nextExams)) });
    setModuleName(''); setDate(''); setNote('');
    setNotice(`تمت إضافة امتحان ${name} (${countdownLabel(daysUntil(date))}) وتحديث خطة المراجعة.`);
  };
  const removeExam = (exam) => {
    if (!window.confirm(`حذف امتحان «${exam.moduleName}» ومهام مراجعته؟`)) return;
    const nextExams = planner.exams.filter((e) => e.id !== exam.id);
    persist({ exams: nextExams, tasks: mergePlanTasks(planner.tasks, generatePlanTasks(nextExams)) });
  };
  const regenerate = () => {
    persist({ ...planner, tasks: mergePlanTasks(planner.tasks, generatePlanTasks(planner.exams)) });
    setNotice('تم إنشاء خطة المراجعة: وُزّعت حصص الدروس والتمارين واختبارات QCM على الأيام المتبقية قبل كل امتحان.');
  };
  const toggleTask = (task) => {
    persist({ ...planner, tasks: planner.tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)) });
  };
  const addManual = () => {
    const label = manualTask.trim();
    if (!label) return;
    persist({
      ...planner,
      tasks: [...planner.tasks, { id: uid(), date: todayKey, label, moduleName: '', generated: false, done: false }]
        .sort((a, b) => a.date.localeCompare(b.date)),
    });
    setManualTask('');
  };
  const removeTask = (task) => persist({ ...planner, tasks: planner.tasks.filter((t) => t.id !== task.id) });

  const taskRow = (t) => (
    <div key={t.id} className={`task-row ${t.done ? 'done' : ''}`}>
      <button type="button" className="task-check" aria-pressed={t.done}
        aria-label={t.done ? 'إلغاء إنجاز المهمة' : 'تعليم المهمة كمنجزة'} onClick={() => toggleTask(t)}>
        {t.done && <Icon name="check" size={16} />}
      </button>
      <span className="task-label">{t.label}</span>
      {t.moduleId && (
        <button className="btn ghost small" onClick={() => {
          const mod = modules.find((m) => m.id === t.moduleId);
          if (mod) openModule(mod); else go('modules');
        }}>فتح المقياس</button>
      )}
      {!t.generated && (
        <button className="btn ghost small" aria-label="حذف المهمة" onClick={() => removeTask(t)}>
          <Icon name="trash" size={15} />
        </button>
      )}
    </div>
  );

  return (
    <>
      <PageHead icon="calendar" tone="blue" title="مخطط المراجعة والامتحانات"
        desc="أضف تواريخ امتحاناتك، ودع SEGC يوزّع حصص المراجعة على الأيام المتبقية مع عدّاد تنازلي ومهام اليوم." />
      {nearest ? (
        <section className="card exam-hero">
          <IconTile name="alarm-clock" tone="rose" size={56} />
          <div>
            <h2>أقرب امتحان: {nearest.moduleName}</h2>
            <p className="muted">{fmtDate(nearest.date)}{nearest.note ? ` • ${nearest.note}` : ''}</p>
          </div>
          <span className={`countdown ${nearest.days <= 3 ? 'urgent' : ''}`}>
            <b>{nearest.days}</b><small>{nearest.days === 0 ? 'اليوم' : nearest.days === 1 ? 'يوم واحد' : 'يوماً متبقياً'}</small>
          </span>
        </section>
      ) : (
        <div className="notice">لا امتحانات قادمة مسجلة بعد. أضف أول امتحان أدناه لتبدأ خطة المراجعة.</div>
      )}

      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card">
          <h3 className="icon-title"><IconTile name="plus" tone="green" size={38} /> إضافة امتحان</h3>
          <label>المقياس</label>
          <input list="planner-modules" value={moduleName} onChange={(e) => setModuleName(e.target.value)}
            placeholder="ابحث واختر مقياساً…" />
          <datalist id="planner-modules">
            {myModules.map((m) => <option key={m.id} value={m.name} />)}
          </datalist>
          <label>تاريخ الامتحان</label>
          <input type="date" value={date} min={todayKey} onChange={(e) => setDate(e.target.value)} />
          <label>ملاحظة (اختياري)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: القاعة 12، الساعة 9:00" />
          <button className="btn" onClick={addExam}><Icon name="calendar" size={17} /> إضافة وتحديث الخطة</button>
        </div>

        <div className="card">
          <h3 className="icon-title"><IconTile name="list-checks" tone="violet" size={38} /> مهام اليوم</h3>
          <p className="muted">{fmtDate(todayKey)} • أنجزت {todayTasks.filter((t) => t.done).length} من {todayTasks.length} مهمة اليوم، وتقدم الخطة كاملة {planPct}%</p>
          <div className="progress"><div style={{ width: `${planPct}%` }} /></div>
          {todayTasks.length ? todayTasks.map(taskRow)
            : <p className="muted">لا مهام اليوم. أضف امتحاناً أو أنشئ الخطة، أو أضف مهمة يدوية.</p>}
          <div className="row" style={{ marginTop: 10 }}>
            <input style={{ flex: 1, margin: 0 }} value={manualTask} onChange={(e) => setManualTask(e.target.value)}
              placeholder="مهمة يدوية لليوم…" onKeyDown={(e) => { if (e.key === 'Enter') addManual(); }} />
            <button className="btn secondary" onClick={addManual}><Icon name="plus" size={16} /> إضافة</button>
          </div>
          <button className="btn ghost small" style={{ marginTop: 10 }} onClick={regenerate} disabled={!planner.exams.length}>
            <Icon name="sparkles" size={16} /> إعادة إنشاء خطة المراجعة
          </button>
        </div>
      </div>

      <h2>امتحاناتي</h2>
      {!exams.length && <p className="muted">لا امتحانات مسجلة بعد.</p>}
      <div className="grid">
        {exams.map((e) => (
          <div className="card" key={e.id}>
            <span className={`chip ${e.days < 0 ? '' : e.days <= 3 ? 'amber' : 'green'}`}>{countdownLabel(e.days)}</span>
            <h3>{e.moduleName}</h3>
            <p className="muted">{fmtDate(e.date)}{e.note ? <><br />{e.note}</> : null}</p>
            <div className="row">
              {e.moduleId && (
                <button className="btn small" onClick={() => {
                  const mod = modules.find((m) => m.id === e.moduleId);
                  if (mod) openModule(mod);
                }}>مراجعة المقياس</button>
              )}
              <button className="btn ghost small" onClick={() => removeExam(e)}>
                <Icon name="trash" size={15} /> حذف
              </button>
            </div>
          </div>
        ))}
      </div>

      {upcoming.length > 0 && (
        <>
          <h2>حصص المراجعة القادمة</h2>
          <div className="card">
            {upcoming.map((t) => (
              <div key={t.id} className="task-row">
                <span className="chip">{fmtDate(t.date)}</span>
                <span className="task-label">{t.label}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <p className="muted" style={{ marginTop: 12 }}>
        الخطة توزّع الحصص تلقائياً: دروس وملخصات أولاً، ثم تمارين، ثم اختبارات QCM،
        ومراجعة أخيرة قبل الامتحان. بيانات المخطط محفوظة على جهازك.
      </p>
    </>
  );
}

/* ================= العملات ولوحة المتصدرين ================= */
export function LeaderboardPage({ db, student, shared, postsData, summariesCount, go, setNotice }) {
  const [period, setPeriod] = useState('all');
  const [cloudProfiles, setCloudProfiles] = useState({});
  const [ledgerTick, setLedgerTick] = useState(0);
  useEffect(() => {
    supabaseFetchCoinProfiles().then(setCloudProfiles).catch(() => {});
    const refresh = () => setLedgerTick((x) => x + 1);
    window.addEventListener('segc-coins', refresh);
    return () => window.removeEventListener('segc-coins', refresh);
  }, []);
  const mine = useMemo(
    () => computeMyPoints(db, student, shared, summariesCount, postsData),
    [db, student, shared, postsData, summariesCount],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ledger = useMemo(() => loadCoins(student?.username), [student?.username, ledgerTick]);
  const rows = useMemo(() => buildCoinLeaderboard({
    shared, postsData, student, myLedger: ledger, cloudProfiles, period,
  }), [shared, postsData, student, ledger, cloudProfiles, period]);
  const syncBadgeState = (next) => {
    if (student?.id) {
      supabaseSyncCoins(student.id, next.balance, {
        ownedBadges: next.ownedBadges || [], equippedBadge: next.equippedBadge || null,
      }).catch(() => {});
    }
    supabaseFetchCoinProfiles().then(setCloudProfiles).catch(() => {});
  };
  const purchase = (badge) => {
    if ((ledger.ownedBadges || []).includes(badge.id)) {
      const r = equipBadge(student.username, badge.id);
      if (r.ok) { syncBadgeState(r.ledger); setNotice?.(`أصبح ${badge.label} ظاهراً بجانب حسابك.`); }
      return;
    }
    if (!window.confirm(`شراء ${badge.label} بـ ${badge.price} عملة؟ سيظهر بجانب حسابك في المنشورات والتعليقات ولوحة المتصدرين.`)) return;
    const r = buyBadge(student.username, badge.id);
    if (r.ok) {
      syncBadgeState(r.ledger);
      setNotice?.(`مبروك! اشتريت ${badge.label} وهو ظاهر الآن بجانب حسابك. رصيدك: ${r.ledger.balance} عملة.`);
    } else if (r.reason === 'insufficient') {
      setNotice?.(`عملاتك لا تكفي بعد: تحتاج ${r.missing} عملة إضافية لشراء ${badge.label}.`);
    }
  };
  const myRow = rows.find((r) => r.isMe);
  const earned = mine.badges.filter((b) => b.earned);

  return (
    <>
      <PageHead icon="coins" tone="gold" title="العملات ولوحة المتصدرين"
        desc={`عملاتك كلها مع بعض في رصيد واحد: نشر +${COIN_RULES.post}، تعليق +${COIN_RULES.comment}، إعجاب +${COIN_RULES.like}، إجابة صحيحة +${COIN_RULES.correct}. اجمعها واشترِ وساماً يظهر بجانب حسابك.`} />
      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card stat"><IconTile name="send" tone="teal" size={40} /><b>+{COIN_RULES.post}</b>نشر منشور أو مشاركة</div>
        <div className="card stat"><IconTile name="message-circle" tone="violet" size={40} /><b>+{COIN_RULES.comment}</b>كل تعليق</div>
        <div className="card stat"><IconTile name="heart" tone="rose" size={40} /><b>+{COIN_RULES.like}</b>كل إعجاب</div>
        <div className="card stat"><IconTile name="check-circle" tone="green" size={40} /><b>+{COIN_RULES.correct}</b>إجابة صحيحة</div>
      </div>
      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card stat"><IconTile name="coins" tone="gold" size={44} /><b>{ledger.balance}</b>عملاتي</div>
        <div className="card stat"><IconTile name="trophy" tone="violet" size={44} /><b>{myRow ? `#${myRow.rank}` : '—'}</b>ترتيبي {period === 'week' ? 'هذا الأسبوع' : 'العام'}</div>
        <div className="card stat"><IconTile name="star" tone="gold" size={44} /><b>{mine.total}</b>مجموع نقاطي</div>
        <div className="card stat"><IconTile name="medal" tone="rose" size={44} /><b>{earned.length}/{mine.badges.length}</b>وساماً محققاً</div>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <button type="button" className={`chip-btn ${period === 'all' ? 'active' : ''}`}
          onClick={() => setPeriod('all')}>لوحة المتصدرين — الكل</button>
        <button type="button" className={`chip-btn ${period === 'week' ? 'active' : ''}`}
          onClick={() => setPeriod('week')}>هذا الأسبوع</button>
        <button type="button" className="btn small" onClick={() => go('community')}>
          <Icon name="send" size={15} /> انشر واربح +10
        </button>
        <button type="button" className="btn secondary small" onClick={() => go('tests')}>
          <Icon name="clipboard-check" size={15} /> اختبر واربح عملات
        </button>
      </div>
      <p className="muted">
        كل العملات تتجمع في رصيد واحد يظهر في الأعلى وحسابي وهنا، وتُزامَن سحابياً مع وسامك.
        منع التكرار: نفس السؤال يمنح مرة واحدة في اليوم (حد 20 إجابة صحيحة من مقياس و100 في اليوم)،
        التعليقات المدفوعة حدها 20 في اليوم، والإعجاب يدفع مرة واحدة لكل منشور وحد 20 إعجاباً مدفوعاً في اليوم، ولا عملات على إعجابك بمحتواك.
      </p>
      <div className="card" style={{ padding: 6, marginBottom: 14 }}>
        <div className="table-scroll">
          <table className="leader-table">
            <thead>
              <tr><th>الترتيب</th><th>الطالب</th><th>منشورات</th><th>مشاركات</th><th>العملات</th></tr>
            </thead>
            <tbody>
              {rows.slice(0, 30).map((r) => (
                <tr key={r.username} className={r.isMe ? 'me' : ''}>
                  <td>{r.rank <= 3
                    ? <span className={`rank-medal rank-${r.rank}`}><Icon name="trophy" size={15} /> {r.rank}</span>
                    : r.rank}</td>
                  <td>
                    <span className="row" style={{ gap: 8 }}>
                      <span className="avatar small">{r.avatar}</span>
                      <span><b>{r.name}</b>{r.isMe ? ' (أنت)' : ''} <EquippedBadge username={r.username} badgeId={r.badge?.id} small />
                        <div className="muted" dir="ltr">@{r.username}</div></span>
                    </span>
                  </td>
                  <td>{r.posts}</td>
                  <td>{r.shares}</td>
                  <td><b><Icon name="coins" size={15} /> {r.coins}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length <= 1 && (
          <p className="muted" style={{ padding: 12 }}>لا متصدرون آخرون بعد. انشر أول منشور واربح +10 عملات وكن في الصدارة.</p>
        )}
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <h3 className="icon-title"><IconTile name="medal" tone="gold" size={38} /> متجر الأوسمة — اشترِ وسامك بالعملات</h3>
        <p className="muted">
          رصيدك الآن <b>{ledger.balance} عملة</b>. عندما تصل عملاتك إلى ثمن الوسام اشترِه،
          وسيظهر بجانب اسمك وصورتك في المنشورات والتعليقات ولوحة المتصدرين وحسابك.
          يمكنك تجهيز أي وسام تملكه في أي وقت.
        </p>
        <div className="badge-shop-grid">
          {BADGE_SHOP.map((b) => {
            const owned = (ledger.ownedBadges || []).includes(b.id);
            const equipped = ledger.equippedBadge === b.id;
            const afford = ledger.balance >= b.price;
            const pct = Math.min(100, Math.round((ledger.balance / b.price) * 100));
            return (
              <div key={b.id} className={`badge-shop-item badge-${b.id} ${equipped ? 'equipped' : ''} ${owned ? 'owned' : ''}`}>
                <IconTile name={b.icon} tone={b.tone} size={52} />
                <b>{b.label}</b>
                <small>{b.desc}</small>
                <span className="badge-price"><Icon name="coins" size={15} /> {b.price} عملة</span>
                {!owned && (
                  <>
                    <div className="progress"><div style={{ width: `${pct}%` }} /></div>
                    <small>{afford ? 'عملاتك تكفي — اشترِه الآن' : `بقي لك ${b.price - ledger.balance} عملة`}</small>
                  </>
                )}
                <button type="button" className={`btn small ${equipped ? 'secondary' : ''}`}
                  disabled={equipped || (!owned && !afford)} onClick={() => purchase(b)}>
                  {equipped ? 'ظاهر بجانب حسابك' : owned ? 'إظهاره بجانب حسابي' : afford ? `شراء بـ ${b.price}` : 'عملات غير كافية'}
                </button>
              </div>
            );
          })}
        </div>
        {ledger.equippedBadge && (
          <button type="button" className="btn ghost small" style={{ marginTop: 10 }}
            onClick={() => { const r = equipBadge(student.username, null); if (r.ok) { syncBadgeState(r.ledger); setNotice?.('أخفيت الوسام من بجانب حسابك.'); } }}>
            إخفاء الوسام الحالي
          </button>
        )}
      </div>

      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card">
          <h3 className="icon-title"><IconTile name="coins" tone="gold" size={38} /> سجل عملاتي</h3>
          {ledger.history.length ? (
            <table><tbody>
              {ledger.history.slice(0, 15).map((h) => (
                <tr key={h.id}>
                  <td>{h.label}<div className="muted">{new Date(h.at).toLocaleDateString('ar-DZ')}</div></td>
                  <td><b>{h.amount > 0 ? `+${h.amount}` : h.amount}</b> عملة</td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="muted">لا عملات بعد. انشر (+10)، علّق (+1)، أعجب (+2)، أو أجب صحيحاً (+5 لكل إجابة).</p>}
        </div>
        <div className="card">
          <h3 className="icon-title"><IconTile name="chart" tone="blue" size={38} /> من أين تأتي نقاطي؟</h3>
          <table>
            <tbody>
              {mine.breakdown.map((b) => (
                <tr key={b.key}><td>{b.label}</td><td><b>{b.points}</b> نقطة</td></tr>
              ))}
              <tr><td><b>المجموع</b></td><td><b>{mine.total}</b> نقطة</td></tr>
            </tbody>
          </table>
          <p className="muted">
            نقاطك السابقة انتقلت مرة واحدة إلى رصيد عملاتك عند التحديث، ونقاط النشاط ما زالت تُحسب كما هي للأوسمة.
          </p>
        </div>
        <div className="card">
          <h3 className="icon-title"><IconTile name="medal" tone="gold" size={38} /> أوسمتي</h3>
          <div className="badge-grid">
            {mine.badges.map((b) => (
              <div key={b.id} className={`badge-item ${b.earned ? 'earned' : 'locked'}`} title={b.hint}>
                <IconTile name={b.icon} tone={b.tone} size={44} />
                <b>{b.label}</b>
                <small>{b.earned ? 'محقق' : b.hint}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ================= البحث الشامل ================= */
export function SearchPage({ modules, shared, summaries, initialQuery, openModule, go }) {
  const [q, setQ] = useState(initialQuery || '');
  const [lawEdits, setLawEdits] = useState([]);
  useEffect(() => { fetchAllLawEdits().then(setLawEdits).catch(() => {}); }, []);
  const query = q.trim();
  const results = useMemo(() => {
    if (query.length < 2) return { mods: [], shares: [], sums: [], laws: [] };
    return {
      mods: modules.filter((m) => matchesQuery(query, m.name, m.specialty, deptName(m.deptId), m.level, m.semester)).slice(0, 12),
      shares: (shared?.items || []).filter((i) =>
        matchesQuery(query, i.title, i.desc, i.body, i.moduleName, i.publisher, i.publisherUsername, i.kind)).slice(0, 12),
      sums: (summaries || []).filter((s) =>
        matchesQuery(query, s.title, s.content, s.moduleName, s.folder)).slice(0, 12),
      laws: (() => {
        const seen = new Set(); const out = [];
        for (const m of modules) {
          for (const law of applyLawEdits(moduleLaws(m), lawEdits.filter((e) => e.module_id === m.id)).laws) {
            const k = `${law.name}|${law.formula}`;
            if (seen.has(k)) continue;
            if (matchesQuery(query, law.name, law.formula, law.symbols)) { seen.add(k); out.push({ mod: m, law }); }
            if (out.length >= 12) return out;
          }
        }
        return out;
      })(),
    };
  }, [query, modules, shared, summaries, lawEdits]);
  const total = results.mods.length + results.shares.length + results.sums.length + results.laws.length;

  return (
    <>
      <PageHead icon="search" tone="sky" title="البحث الشامل"
        desc="ابحث مرة واحدة في المقاييس (فيها سلاسل وحلولها وامتحانات PDF من الجامعات) والقوانين ورموزها، وملفات ودروس الطلبة، وملخصاتك المنظمة." />
      <div className="search-box">
        <Icon name="search" size={20} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="مثال: محاسبة مالية، VAN، TVA، نقطة التعادل…" aria-label="البحث الشامل" />
        {q && (
          <button className="btn ghost small" aria-label="مسح البحث" onClick={() => setQ('')}>
            <Icon name="x" size={16} />
          </button>
        )}
      </div>
      {query.length < 2 && (
        <div className="notice">اكتب حرفين على الأقل. البحث يتجاهل الهمزات والتشكيل، فاكتب كما تنطق.</div>
      )}
      {query.length >= 2 && !total && (
        <div className="card empty-state">
          <IconTile name="search" tone="sky" size={56} />
          <h3>لا نتائج عن «{query}»</h3>
          <p className="muted">جرّب كلمة أقصر أو اسم مقياس آخر، أو تصفح الأقسام والتخصصات.</p>
          <button className="btn" onClick={() => go('departments')}>تصفح الأقسام</button>
        </div>
      )}

      {results.mods.length > 0 && (
        <>
          <h2 className="icon-title"><IconTile name="books" tone="blue" size={38} /> المقاييس ({results.mods.length})</h2>
          <div className="grid">
            {results.mods.map((m) => (
              <div className="card" key={m.id}>
                <span className="chip">{m.level} — {levelName(m.level)}</span><span className="chip">{m.semester}</span>
                <h3>{m.name}</h3>
                <p className="muted">{deptName(m.deptId)} • {m.specialty}</p>
                <button className="btn small" onClick={() => openModule(m)}>فتح المقياس</button>
              </div>
            ))}
          </div>
        </>
      )}


      {results.laws.length > 0 && (
        <>
          <h2 className="icon-title"><IconTile name="calculator" tone="amber" size={38} /> القوانين والرموز ({results.laws.length})</h2>
          <div className="grid">
            {results.laws.map((x) => (
              <div className="card" key={`${x.law.name}-${x.mod.id}`}>
                <span className="chip">{x.mod.name}</span><span className="chip">{x.mod.semester}</span>
                <h3>{x.law.name}</h3>
                <p dir="auto" style={{ fontWeight: 700 }}>{x.law.formula}</p>
                <p className="muted">الرموز: {x.law.symbols}</p>
                <button className="btn small" onClick={() => openModule(x.mod)}>فتح المقياس وملخص قوانينه</button>
              </div>
            ))}
          </div>
        </>
      )}

      {results.shares.length > 0 && (
        <>
          <h2 className="icon-title"><IconTile name="share" tone="teal" size={38} /> ملفات ودروس الطلبة ({results.shares.length})</h2>
          <div className="grid">
            {results.shares.map((i) => (
              <div className="card" key={i.id}>
                <span className="chip">{i.kind}</span>
                {i.moduleName && <span className="chip amber">{i.moduleName}</span>}
                <h3>{i.title}</h3>
                <p className="muted">
                  {i.desc || String(i.body || '').slice(0, 110)}
                  <br />نشره {i.publisher || i.publisherUsername || 'طالب'} • {relTime(i.createdAt)}
                </p>
                <button className="btn small" onClick={() => go('shared')}>فتح في ملفات ودروس الطلبة</button>
              </div>
            ))}
          </div>
        </>
      )}

      {results.sums.length > 0 && (
        <>
          <h2 className="icon-title"><IconTile name="notebook" tone="violet" size={38} /> ملخصاتي ({results.sums.length})</h2>
          <div className="grid">
            {results.sums.map((s) => (
              <div className="card" key={s.id}>
                <span className="chip">{s.folder}</span>
                {s.moduleName && <span className="chip amber">{s.moduleName}</span>}
                <h3>{s.title}</h3>
                <p className="muted">{String(s.content || '').slice(0, 130)}</p>
                <button className="btn small" onClick={() => go('summaries')}>فتح في تنظيم الملخصات</button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
