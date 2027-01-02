import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import readXlsxFile from 'read-excel-file';
import {
  UNIVERSITIES, LEVELS, DEPARTMENTS, BRANCH_DEPARTMENTS, BOOKS_SEED, buildCatalog,
  generateQuestions, moduleLessons, moduleChapters,
} from './catalog.js';
import {
  loadDb, saveDb, uid, supabaseMode, supabase,
  storeFileBlob, getFileBlob, supabaseProfile, profileToStudent, supabaseUploadFile,
  supabaseFetchShared, supabaseFetchPosts, refreshSupabaseSession, supabaseSyncCoins, supabaseFetchCoinProfiles,
} from './store.js';
import {
  localShared, buildNotifications, loadNotifState, saveNotifState,
  loadPlanner, nearestExam, countdownLabel, computeMyPoints,
} from './plus-core.js';
import {
  ACCENTS, accentName, loadAccent, saveAccent, applyAccent,
  isFavorite, toggleFavorite, loadDaily, dayKey, recentActivity, resultShareText,
} from './elegance-core.js';
import {
  dailyQuestionOf, loadDailyQuestion, answerDailyQuestion, quoteOfDay,
  loadHoliday, saveHoliday, daysUntilDate, decodeChallenge, weeklyStats, loadBonus, dayKeyOf,
} from './bundle-core.js';
import {
  loadCoins, coinBalance, migratePointsToCoins, awardCorrectAnswers, mergeCloudCoinState,
} from './coins-core.js';
import { EquippedBadge } from './badge-chip.jsx';

// Plus bundle pages are lazy so entry stays fast.
const NotificationsPage = lazy(() => import('./plus.jsx').then((m) => ({ default: m.NotificationsPage })));
const PlannerPage = lazy(() => import('./plus.jsx').then((m) => ({ default: m.PlannerPage })));
const LeaderboardPage = lazy(() => import('./plus.jsx').then((m) => ({ default: m.LeaderboardPage })));
const SearchPage = lazy(() => import('./plus.jsx').then((m) => ({ default: m.SearchPage })));
const FavoritesPage = lazy(() => import('./elegance.jsx').then((m) => ({ default: m.FavoritesPage })));
const DailyChallengePage = lazy(() => import('./elegance.jsx').then((m) => ({ default: m.DailyChallengePage })));
const PostsPage = lazy(() => import('./posts.jsx').then((m) => ({ default: m.PostsPage })));
const MockExamPage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.MockExamPage })));
const SevenDayPage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.SevenDayPage })));
const ChallengePage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.ChallengePage })));
const ProgressMapPage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.ProgressMapPage })));
const RewardsPage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.RewardsPage })));
const SuggestionsPage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.SuggestionsPage })));
const AboutPage = lazy(() => import('./bundle.jsx').then((m) => ({ default: m.AboutPage })));
const ExternalTab = lazy(() => import('./lectures.jsx').then((m) => ({ default: m.ExternalTab })));
const LawsTab = lazy(() => import('./lectures.jsx').then((m) => ({ default: m.LawsTab })));
const SeriesTab = lazy(() => import('./lectures.jsx').then((m) => ({ default: m.SeriesTab })));
const ExamsPdfTab = lazy(() => import('./lectures.jsx').then((m) => ({ default: m.ExamsPdfTab })));
const ResearchRefsTab = lazy(() => import('./lectures.jsx').then((m) => ({ default: m.ResearchRefsTab })));
import { LANGS, t } from './i18n.js';
import * as AI from './ai.js';
import { Icon, IconTile } from './icons.jsx';
import { useStudyReminder } from './reminder.js';
import { AuthGate, SharedPage } from './sharing.jsx';
import { UniversitiesPage } from './universities.jsx';
import { findUniversity } from './universities.js';
import { SummariesPage, DhikrPage, loadSummaries } from './features.jsx';
import {
  CalculatorPage, ProgressPage, FocusPage, ThesisPage, ScanPage,
  AccessibilityPage, loadA11y, applyA11y, speakText, ReadButton,
} from './tools.jsx';

const CATALOG = buildCatalog();
const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name || id;
const levelName = (id) => LEVELS.find((l) => l.id === id)?.name || id;
const DEPT_TONE = { common: 'blue', econ: 'green', comm: 'sky', acct: 'gold', mgmt: 'violet' };
const DEPT_DESC = {
  common: 'السنة الأولى: مقاييس الجذع المشترك للميدان كاملاً (21 مقياساً)',
  econ: 'الاقتصاد الجزئي والكلي، النقود والبنوك، والسياسات الاقتصادية',
  comm: 'التسويق، التجارة الدولية، والتجارة الإلكترونية',
  acct: 'المحاسبة المالية، التدقيق، الجباية، ومالية المؤسسة',
  mgmt: 'إدارة الأعمال، الموارد البشرية، وريادة الأعمال',
};

export default function App() {
  const [db, setDb] = useState(loadDb);
  const [page, setPage] = useState('home');
  const [lang, setLang] = useState(localStorage.getItem('segc_lang') || 'ar');
  const [theme, setTheme] = useState(localStorage.getItem('segc_theme') || 'light');
  const [accent, setAccentRaw] = useState(() => loadAccent(null));
  const [selModule, setSelModule] = useState(null);
  const [selDept, setSelDept] = useState(null);
  const [selSpec, setSelSpec] = useState(null);
  const [modulesPreset, setModulesPreset] = useState(null);
  const [testModule, setTestModule] = useState(null);
  const [installEvt, setInstallEvt] = useState(null);
  const [notice, setNotice] = useState('');
  const [quickTestKey, setQuickTestKey] = useState(0);
  const [redo, setRedo] = useState(null);
  const [a11y, setA11y] = useState(loadA11y);
  const [authReady, setAuthReady] = useState(!supabaseMode);
  const [sharedData, setSharedData] = useState(null);
  const [postsData, setPostsData] = useState(null);
  const [notifState, setNotifStateRaw] = useState(loadNotifState);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingChallenge, setPendingChallenge] = useState(null);
  const reminder = useStudyReminder();
  const setNotifState = (next) => { setNotifStateRaw(next); saveNotifState(next); };

  useEffect(() => { applyA11y(a11y); }, [a11y]);

  const update = (mutate) => {
    const next = { ...db };
    mutate(next);
    saveDb(next);
    setDb(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = LANGS.find((l) => l.id === lang)?.dir || 'rtl';
    localStorage.setItem('segc_lang', lang);
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('segc_theme', theme);
  }, [theme]);
  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);
  // Supabase session restore (name-only; anon session + profile persists)
  useEffect(() => {
    if (!supabaseMode) return;
    let alive = true;
    (async () => {
      try {
        const user = await refreshSupabaseSession();
        if (user) {
          const profile = await supabaseProfile(user.id);
          const student = profileToStudent(profile);
          if (student && student.active) {
            update((d) => {
              d.students = [...d.students.filter((x) => x.id !== student.id), student];
              d.session = { studentId: student.id };
            });
          } else if (student && !student.active) {
            await supabase.auth.signOut();
            update((d) => { d.session = null; });
          } else {
            // Anonymous session without a chosen username yet: keep the
            // session for the gate, show the name-only entry screen.
            update((d) => { d.session = null; });
          }
        } else {
          update((d) => { d.session = null; });
        }
      } finally { if (alive) setAuthReady(true); }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const student = db.session ? db.students.find((s) => s.id === db.session.studentId && s.active !== false) : null;
  const [coins, setCoins] = useState(0);
  useEffect(() => {
    const refresh = () => setCoins(student?.username ? coinBalance(student.username) : 0);
    refresh();
    window.addEventListener('segc-coins', refresh);
    return () => window.removeEventListener('segc-coins', refresh);
  }, [student?.username]);
  // One-time points -> coins migration (after cloud data loads, so the
  // migrated total is complete), then mirror balance to profiles.coins.
  const coinsMigratedRef = useRef('');
  useEffect(() => {
    if (!student?.username || coinsMigratedRef.current === student.username) return;
    if (supabaseMode && (!sharedData || !postsData)) return;
    coinsMigratedRef.current = student.username;
    const pts = computeMyPoints(db, student,
      supabaseMode ? sharedData : localShared(db), loadSummaries().length,
      supabaseMode ? postsData : { posts: db.posts || [], comments: db.comments || [] });
    migratePointsToCoins(student.username, pts.total);
    // Adopt cloud badge state (bought on another device) before mirroring.
    supabaseFetchCoinProfiles()
      .then((map) => mergeCloudCoinState(student.username, map[String(student.username).toLowerCase()]))
      .catch(() => {})
      .finally(() => {
        const ledger = loadCoins(student.username);
        setCoins(ledger.balance || 0);
        supabaseSyncCoins(student.id, ledger.balance, {
          ownedBadges: ledger.ownedBadges || [], equippedBadge: ledger.equippedBadge || null,
        }).catch(() => {});
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.username, sharedData, postsData]);
  // Mirror every later balance/badge change to the cloud (local fallback
  // until supabase/coins.sql badge columns exist). Runs even at balance 0
  // so a badge purchase that spends the last coins still syncs.
  useEffect(() => {
    if (!student?.id || !student?.username) return;
    const ledger = loadCoins(student.username);
    supabaseSyncCoins(student.id, ledger.balance, {
      ownedBadges: ledger.ownedBadges || [], equippedBadge: ledger.equippedBadge || null,
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coins]);
  useEffect(() => { applyAccent(accent); }, [accent]);
  useEffect(() => { if (student?.username) setAccentRaw(loadAccent(student.username)); }, [student?.username]);
  const setAccent = (id) => { setAccentRaw(saveAccent(student?.username, id)); };
  const universities = [...UNIVERSITIES, ...db.customUniversities];
  const modules = useMemo(() => {
    const deleted = new Set(db.deletedModuleIds);
    return [...CATALOG.filter((m) => !deleted.has(m.id)), ...db.customModules];
  }, [db.deletedModuleIds, db.customModules]);
  const specialtiesOf = (deptId) => (deptId === 'common'
    ? ['جذع مشترك']
    : [
      `مسار ${deptName(deptId)}`,
      ...(DEPARTMENTS.find((d) => d.id === deptId)?.specialties || []),
      'مقاييس جديدة',
      ...db.customSpecialties.filter((s) => s.deptId === deptId).map((s) => s.name),
    ]);
  const questionsOf = (mod) => {
    const deleted = new Set(db.deletedQuestionIds);
    return [
      ...generateQuestions(mod, 50).filter((q) => !deleted.has(q.id)),
      ...db.customQuestions.filter((q) => q.moduleId === mod.id),
    ];
  };

  // Shared cloud data for notifications / points / leaderboard / search.
  const shared = supabaseMode ? (sharedData || { items: [], likes: [], comments: [] }) : localShared(db);
  const posts = supabaseMode ? (postsData || { posts: [], comments: [], likes: [] })
    : { posts: db.posts || [], comments: db.comments || [], likes: db.likes || [] };
  const notif = useMemo(
    () => buildNotifications(shared, student, notifState, posts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sharedData, postsData, db.posts, db.comments, db.sharedItems, db.sharedLikes, db.sharedComments, student?.id, notifState],
  );
  const summariesCount = loadSummaries().length;
  useEffect(() => {
    if (!student || !supabaseMode) return undefined;
    let alive = true;
    const refresh = async () => {
      try { const data = await supabaseFetchShared(); if (alive) setSharedData(data); } catch { /* keep last */ }
      try { const data = await supabaseFetchPosts(); if (alive) setPostsData(data); } catch { /* keep last */ }
    };
    refresh();
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      alive = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id, page]);
  // One summary browser notification for new unread items (opt-in only).
  const browserNotifiedRef = useRef(false);
  useEffect(() => {
    if (!student || browserNotifiedRef.current) return;
    if (!notifState.browserOptIn || !notif.unread) return;
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
    if (Date.now() - (notifState.notifiedAt || 0) < 60 * 60 * 1000) return;
    browserNotifiedRef.current = true;
    const title = 'إشعارات جديدة في SEGC';
    const options = {
      body: `عندك ${notif.unread} إشعار جديد: مشاركات وتعليقات من زملائك الطلبة.`,
      icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
      tag: 'segc-notifications', dir: 'rtl', lang: 'ar',
    };
    (async () => {
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg?.showNotification) { await reg.showNotification(title, options); return; }
        }
        new Notification(title, options);
      } catch { /* in-app center still shows them */ }
    })();
    setNotifState({ ...notifState, notifiedAt: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id, notif.unread]);

  const nav = [
    ['home', 'home', 'blue'], ['universities', 'landmark', 'blue'], ['departments', 'graduation-cap', 'violet'], ['modules', 'books', 'sky'],
    ['lectures', 'mic', 'rose'], ['tests', 'clipboard-check', 'green'], ['library', 'landmark', 'gold'],
    ['notifications', 'bell-ring', 'gold'], ['planner', 'calendar', 'blue'], ['leaderboard', 'trophy', 'gold'],
    ['daily', 'flame', 'gold'], ['favorites', 'heart', 'rose'],
    ['mockExam', 'clipboard-check', 'green'], ['sevenDay', 'calendar', 'sky'],
    ['challenge', 'trophy', 'gold'], ['progressMap', 'layers', 'violet'],
    ['rewards', 'gift', 'gold'], ['suggestions', 'lightbulb', 'gold'],
    ['summaries', 'notebook', 'violet'], ['dhikr', 'tasbih', 'teal'],
    ['calculator', 'calculator', 'blue'], ['progress', 'chart', 'green'],
    ['focus', 'pomodoro', 'rose'], ['thesis', 'thesis', 'violet'],
    ['scan', 'scan', 'sky'], ['accessibility', 'accessibility', 'teal'],
    ['ai', 'sparkles', 'violet'], ['shared', 'share', 'teal'], ['community', 'users', 'teal'], ['myLibrary', 'bookmark', 'gold'],
    ['account', 'user', 'sky'], ['about', 'info', 'sky'], ['admin', 'settings', 'navy'],
  ];
  const go = (p) => { setPage(p); window.scrollTo(0, 0); };
  const refreshPosts = async () => {
    if (!supabaseMode) return;
    try { setPostsData(await supabaseFetchPosts()); } catch { /* keep last */ }
  };
  const openModule = (mod) => { setSelModule(mod); go('module'); };
  const openDept = (deptId) => { setSelDept(deptId); setSelSpec(null); go('department'); };
  const openSpecialty = (deptId, name, level) => { setSelDept(deptId); setSelSpec({ name, level }); go('specialty'); };
  const openModulesPreset = (preset) => { setModulesPreset({ ...preset, key: Date.now() }); go('modules'); };
  const navActive = (id) => page === id || (id === 'departments' && (page === 'department' || page === 'specialty'));
  const startQuickTest = () => { setTestModule(null); setQuickTestKey(Date.now()); go('tests'); };
  const startRedo = (questions) => {
    setRedo({ questions, key: Date.now() });
    go('tests');
  };

  // Notification click opens the app with ?quicktest=1 (or #quicktest):
  // respect the login gate — remember it and start after login.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('quicktest') || window.location.hash.includes('quicktest')) {
      window.history.replaceState(null, '', window.location.pathname);
      sessionStorage.setItem('segc_pending_quicktest', '1');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('challenge');
    if (code) {
      window.history.replaceState(null, '', window.location.pathname);
      sessionStorage.setItem('segc_pending_challenge', code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (student && sessionStorage.getItem('segc_pending_challenge')) {
      const challenge = decodeChallenge(sessionStorage.getItem('segc_pending_challenge'));
      sessionStorage.removeItem('segc_pending_challenge');
      if (challenge) { setPendingChallenge(challenge); go('challenge'); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id]);
  useEffect(() => {
    if (student && sessionStorage.getItem('segc_pending_quicktest')) {
      sessionStorage.removeItem('segc_pending_quicktest');
      startQuickTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id]);

  // LOGIN GATE: no account, no app.
  if (!student) {
    if (!authReady) {
      return (
        <div className="auth-gate"><div className="auth-card auth-brand">
          <img src={`${import.meta.env.BASE_URL}icons/icon-512.png?v=321`} alt="SEGC — معًا نحو النجاح" />
          <h1>SEGC</h1><p>جارٍ التحقق من جلستك…</p>
        </div></div>
      );
    }
    return (
      <AuthGate db={db} update={update} universities={universities} specialtiesOf={specialtiesOf}
        theme={theme} setTheme={setTheme} onAuthed={() => go('home')} />
    );
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png?v=321`} alt="SEGC" />
          <div><b>SEGC</b><small>راجع، تدرّب، ونجّح</small></div>
        </div>
        <p className="muted" style={{ fontSize: 12.5 }}>{supabaseMode ? t(lang, 'cloudMode') : t(lang, 'localMode')}</p>
        {nav.map(([id, ico, tone]) => (
          <button key={id} className={`navbtn ${navActive(id) ? 'active' : ''}`} onClick={() => { if (id === 'modules') setModulesPreset(null); go(id); }}>
            <IconTile name={ico} tone={tone} size={36} />{t(lang, id)}
            {id === 'notifications' && notif.unread > 0 && (
              <span className="nav-badge" aria-label={`${notif.unread} إشعار غير مقروء`}>{notif.unread > 99 ? '99+' : notif.unread}</span>
            )}
          </button>
        ))}
        {installEvt && (
          <button className="btn" style={{ width: '100%', marginTop: 12 }}
            onClick={async () => { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null); }}>
            <Icon name="smartphone" size={18} /> تثبيت التطبيق
          </button>
        )}
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="row">
            {student ? (
              <>
                <span className="avatar">{(student.name || '؟').slice(0, 1)}</span>
                <div><b>{student.name}</b> <EquippedBadge username={student.username} small /><div className="muted"><span dir="ltr">@{student.username}</span> • {levelName(student.level)} • {student.specialty}</div></div>
              </>
            ) : <b>SEGC</b>}
          </div>
          <div className="tools">
            <button className="btn ghost small coin-chip" aria-label={`عملاتي: ${coins}`}
              title="عملاتي ولوحة المتصدرين" onClick={() => go('leaderboard')}>
              <Icon name="coins" size={18} /> <b>{coins}</b>
            </button>
            <button className="btn ghost small" aria-label="البحث الشامل" title="البحث الشامل"
              onClick={() => go('search')}>
              <Icon name="search" size={18} />
            </button>
            <button className="btn ghost small bell-wrap" aria-label={`الإشعارات${notif.unread ? `، ${notif.unread} غير مقروء` : ''}`}
              title="الإشعارات" onClick={() => go('notifications')}>
              <Icon name={notif.unread ? 'bell-ring' : 'bell'} size={18} />
              {notif.unread > 0 && <span className="bell-badge">{notif.unread > 99 ? '99+' : notif.unread}</span>}
            </button>
            <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
              {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
            <button className="btn ghost small" aria-label={theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
            </button>
            <button className="btn ghost small" aria-pressed={a11y.contrast}
              aria-label={a11y.contrast ? 'إيقاف التباين العالي' : 'تفعيل التباين العالي'}
              title="التباين العالي"
              onClick={() => setA11y({ ...a11y, contrast: !a11y.contrast })}>
              <Icon name="contrast" size={18} />
            </button>
            <button className="btn ghost small" aria-label="اقرأ الصفحة بالصوت" title="اقرأ الصفحة بالصوت"
              onClick={() => {
                const main = document.querySelector('.main');
                if (!speakText((main ? main.innerText : '').slice(0, 9000), a11y.rate)) {
                  setNotice('القراءة بالصوت غير مدعومة في هذا المتصفح.');
                }
              }}>
              <Icon name="volume" size={18} />
            </button>
            <button className="btn secondary small" onClick={async () => {
              if (supabaseMode) await supabase.auth.signOut();
              update((d) => { d.session = null; }); go('home');
            }}>{t(lang, 'logout')}</button>
          </div>
        </div>

        {notice && <div className="success">{notice}<button className="btn ghost small" style={{ float: 'inline-end' }} onClick={() => setNotice('')} aria-label="إغلاق"><Icon name="x" size={16} /></button></div>}

        {page === 'home' && (
          <Home lang={lang} db={db} student={student} modules={modules} go={go} openModule={openModule}
            openDept={openDept} specialtiesOf={specialtiesOf} installEvt={installEvt} setInstallEvt={setInstallEvt}
            reminder={reminder} startQuickTest={startQuickTest} notifUnread={notif.unread}
            shared={shared} summariesCount={summariesCount} postsData={posts} accent={accent} setAccent={setAccent}
            lang2={lang} setNotice={setNotice} questionsOf={questionsOf}
            onSearch={(q) => { setSearchQuery(q); go('search'); }} />
        )}
        {page === 'universities' && <UniversitiesPage student={student} update={update} setNotice={setNotice} modules={modules} openModule={openModule} />}
        {page === 'departments' && <Departments modules={modules} openDept={openDept} specialtiesOf={specialtiesOf} />}
        {page === 'department' && selDept && (
          <DepartmentPage deptId={selDept} modules={modules} specialtiesOf={specialtiesOf}
            openDept={openDept} openSpecialty={openSpecialty} go={go} />
        )}
        {page === 'specialty' && selDept && selSpec && (
          <SpecialtyPage deptId={selDept} spec={selSpec} modules={modules} questionsOf={questionsOf}
            openModule={openModule} openDept={openDept} openModulesPreset={openModulesPreset} go={go}
            student={student} setNotice={setNotice} />
        )}
        {page === 'modules' && (
          <Modules key={modulesPreset?.key || 'default'} preset={modulesPreset} lang={lang} modules={modules}
            universities={universities} specialtiesOf={specialtiesOf}
            student={student} openModule={openModule} questionsOf={questionsOf} setNotice={setNotice} />
        )}
        {page === 'module' && selModule && (
          <ModuleDetail mod={selModule} db={db} update={update} student={student} questionsOf={questionsOf}
            go={go} setTestModule={setTestModule} setNotice={setNotice} />
        )}
        {page === 'lectures' && <Lectures db={db} modules={modules} openModule={openModule} />}
        {page === 'tests' && (
          <Tests db={db} update={update} student={student} modules={modules} questionsOf={questionsOf}
            presetModule={testModule} quickTestKey={quickTestKey} redo={redo} setNotice={setNotice} go={go} />
        )}
        {page === 'library' && <Library db={db} update={update} student={student} setNotice={setNotice} />}
        {page === 'myLibrary' && <MyLibrary db={db} update={update} student={student} go={go} />}
        <Suspense fallback={<div className="card"><p className="muted">جارٍ التحميل…</p></div>}>
          {page === 'notifications' && (
            <NotificationsPage shared={shared} postsData={posts} student={student} notifState={notifState}
              setNotifState={setNotifState} go={go} setNotice={setNotice} />
          )}
          {page === 'planner' && (
            <PlannerPage modules={modules} student={student} setNotice={setNotice} go={go} openModule={openModule} />
          )}
          {page === 'leaderboard' && (
            <LeaderboardPage db={db} student={student} shared={shared} postsData={posts} summariesCount={summariesCount} go={go} setNotice={setNotice} />
          )}
          {page === 'favorites' && (
            <FavoritesPage student={student} modules={modules} openModule={openModule} go={go} setNotice={setNotice} />
          )}
          {page === 'daily' && (
            <DailyChallengePage db={db} update={update} student={student} modules={modules}
              questionsOf={questionsOf} go={go} setNotice={setNotice} />
          )}
          {page === 'search' && (
            <SearchPage key={searchQuery} modules={modules} shared={shared} summaries={loadSummaries()}
              initialQuery={searchQuery} openModule={openModule} go={go} />
          )}
          {page === 'mockExam' && (
            <MockExamPage db={db} update={update} student={student} modules={modules}
              questionsOf={questionsOf} go={go} setNotice={setNotice} />
          )}
          {page === 'sevenDay' && (
            <SevenDayPage student={student} modules={modules} go={go}
              openModule={openModule} setNotice={setNotice} />
          )}
          {page === 'challenge' && (
            <ChallengePage db={db} update={update} student={student} modules={modules}
              questionsOf={questionsOf} go={go} setNotice={setNotice}
              pendingChallenge={pendingChallenge} clearPending={() => setPendingChallenge(null)} />
          )}
          {page === 'progressMap' && (
            <ProgressMapPage db={db} student={student} modules={modules} go={go} />
          )}
          {page === 'rewards' && (
            <RewardsPage db={db} student={student} shared={shared} postsData={posts}
              go={go} setNotice={setNotice} />
          )}
          {page === 'suggestions' && (
            <SuggestionsPage db={db} update={update} student={student} postsData={postsData}
              refreshPosts={refreshPosts} go={go} setNotice={setNotice} />
          )}
          {page === 'about' && (
            <AboutPage modules={modules} go={go} setNotice={setNotice} />
          )}
        </Suspense>
        {page === 'summaries' && <SummariesPage modules={modules} student={student} setNotice={setNotice} />}
        {page === 'dhikr' && <DhikrPage setNotice={setNotice} />}
        {page === 'calculator' && <CalculatorPage modules={modules} student={student} setNotice={setNotice} />}
        {page === 'progress' && (
          <ProgressPage db={db} student={student} modules={modules} go={go}
            openModule={openModule} startRedo={startRedo} />
        )}
        {page === 'focus' && <FocusPage startQuickTest={startQuickTest} setNotice={setNotice} />}
        {page === 'thesis' && <ThesisPage setNotice={setNotice} />}
        {page === 'scan' && <ScanPage update={update} student={student} setNotice={setNotice} go={go} />}
        {page === 'accessibility' && (
          <AccessibilityPage prefs={a11y} setPrefs={setA11y} setNotice={setNotice} />
        )}
        {page === 'ai' && <AiAssistant db={db} update={update} modules={modules} setNotice={setNotice} />}
        {page === 'shared' && (
          <SharedPage db={db} update={update} student={student} modules={modules}
            specialtiesOf={specialtiesOf} setNotice={setNotice} go={go} />
        )}
        {page === 'community' && (
          <Suspense fallback={<div className="card">جارٍ تحميل منشورات الطلبة…</div>}>
            <PostsPage db={db} update={update} student={student} modules={modules}
              go={go} setNotice={setNotice} postsData={postsData} refreshPosts={refreshPosts} />
          </Suspense>
        )}
        {page === 'account' && (
          <Account db={db} update={update} student={student} universities={universities}
            specialtiesOf={specialtiesOf} setNotice={setNotice} shared={shared}
            summariesCount={summariesCount} postsData={posts} go={go} accent={accent} setAccent={setAccent} lang={lang} />
        )}
        {page === 'admin' && (
          <Admin db={db} update={update} student={student} modules={modules} universities={universities}
            specialtiesOf={specialtiesOf} questionsOf={questionsOf} setNotice={setNotice} />
        )}
        <footer className="app-footer">
          <span>SEGC v3.5.0 — المنصة الجامعية الرقمية، تم تطويره من عمر قويدري</span>
          <span className="app-footer-links">
            <button type="button" className="btn ghost small" onClick={() => go('about')}>
              <Icon name="info" size={15} /> {t(lang, 'about')}
            </button>
            <a className="btn ghost small" href="https://github.com/ommmaaar062-cyber/segc-omar/releases/download/v3.0.0-android/segc.apk">
              <Icon name="smartphone" size={15} /> تحميل تطبيق أندرويد
            </a>
            <button type="button" className="btn ghost small" onClick={() => go('suggestions')}>
              <Icon name="lightbulb" size={15} /> صندوق الاقتراحات
            </button>
            <a className="btn ghost small" href="https://www.facebook.com/profile.php?id=61582188165362" target="_blank" rel="noreferrer">
              <Icon name="facebook" size={15} /> تابعنا على فيسبوك
            </a>
          </span>
        </footer>
      </main>

      <nav className="bottomnav">
        {nav.filter(([id]) => !['summaries', 'dhikr', 'calculator', 'progress', 'focus', 'thesis', 'scan', 'accessibility', 'shared', 'notifications', 'planner', 'leaderboard', 'favorites', 'mockExam', 'sevenDay', 'challenge', 'progressMap', 'rewards', 'suggestions'].includes(id)).map(([id, ico, tone]) => (
          <button key={id} className={navActive(id) ? 'active' : ''} onClick={() => { if (id === 'modules') setModulesPreset(null); go(id); }}>
            <IconTile name={ico} tone={tone} size={34} />{t(lang, id)}
          </button>
        ))}
      </nav>
    </div>
  );
}


// ---- Accent color picker (per-user, instant, dark/light compatible) ----
function AccentPicker({ accent, setAccent, lang, compact }) {
  return (
    <div className={compact ? 'accent-picker compact' : 'accent-picker'} role="radiogroup" aria-label="لون التطبيق">
      {ACCENTS.map((a) => (
        <button key={a.id} type="button" role="radio" aria-checked={accent === a.id}
          className={`accent-swatch ${accent === a.id ? 'active' : ''}`}
          title={accentName(a, lang)} aria-label={accentName(a, lang)}
          onClick={() => setAccent(a.id)}>
          <span className="accent-dot" style={{ background: a.swatch }} />
          {!compact && <span>{accentName(a, lang)}</span>}
          {accent === a.id && <Icon name="check" size={15} />}
        </button>
      ))}
    </div>
  );
}

// ---- Favorite toggle (module / lesson / shared item) ----
function FavButton({ student, item, setNotice, small }) {
  const [fav, setFav] = useState(() => isFavorite(student?.username, item.type, item.id));
  if (!student) return null;
  return (
    <button type="button" className={`btn ghost ${small ? 'small' : ''} fav-btn ${fav ? 'is-fav' : ''}`}
      aria-pressed={fav} aria-label={fav ? 'حذف من المفضلة' : 'إضافة إلى المفضلة'}
      title={fav ? 'في المفضلة' : 'أضف إلى المفضلة'}
      onClick={() => {
        toggleFavorite(student.username, item);
        setFav(!fav);
        if (setNotice) setNotice(!fav ? 'أُضيف إلى المفضلة.' : 'حُذف من المفضلة.');
      }}>
      <Icon name="heart" size={16} /> {fav ? 'في المفضلة' : 'المفضلة'}
    </button>
  );
}

// ---- «آخر نشاطي» recent activity list ----
function RecentActivity({ db, student, shared, summaries, go, limit = 6 }) {
  const items = recentActivity(db, student, shared, summaries, limit);
  if (!items.length) {
    return (
      <div className="card empty-state">
        <IconTile name="chart" tone="green" size={48} />
        <h3>لا نشاط بعد</h3>
        <p className="muted">ابدأ اختباراً أو انشر ملفاً أو اكتب ملخصاً وسيظهر نشاطك هنا.</p>
      </div>
    );
  }
  return (
    <div className="card activity-card">
      {items.map((i) => (
        <button key={i.id} type="button" className="activity-row" onClick={() => go(i.page)}>
          <IconTile name={i.icon} tone={i.tone} size={40} />
          <span className="activity-text"><b>{i.title}</b><small>{i.sub}</small></span>
          <span className="muted activity-date">{new Date(i.at).toLocaleDateString('ar-DZ')}</span>
        </button>
      ))}
    </div>
  );
}

// ---- «سؤال اليوم» daily question card (answer once a day, points + streak) ----
function DailyQuestionCard({ student, modules, questionsOf, setNotice }) {
  const [state, setState] = useState(() => loadDailyQuestion(student?.username));
  const [picked, setPicked] = useState(null);
  const [gained, setGained] = useState(0);
  const question = useMemo(
    () => dailyQuestionOf(modules, questionsOf, student),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modules, student?.username],
  );
  const answeredToday = state.lastDay === dayKeyOf();
  if (!question) return null;
  const answer = (i) => {
    if (answeredToday || picked !== null) return;
    const correct = i === question.correctIndex;
    const res = answerDailyQuestion(student?.username, correct, dayKeyOf());
    if (correct) awardCorrectAnswers(student?.username, [question], { [question.id]: i }, 'سؤال اليوم');
    setPicked(i); setGained(res.gained); setState(res);
  };
  return (
    <div className="card daily-q-card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 className="icon-title" style={{ margin: 0 }}>
          <IconTile name="target" tone="green" size={40} /> سؤال اليوم
        </h3>
        <span className="chip amber">
          <Icon name="flame" size={14} /> سلسلة {state.streak} يوم • {state.points} نقطة
        </span>
      </div>
      <p className="muted">{question.moduleName} • {question.chapter}</p>
      <h3>{question.text}</h3>
      {question.options.map((o, i) => {
        const reveal = answeredToday || picked !== null;
        const cls = reveal && i === question.correctIndex ? 'correct'
          : reveal && picked === i ? 'wrong' : '';
        return (
          <button key={i} type="button" className={`option ${cls}`}
            disabled={reveal} onClick={() => answer(i)}>{o}</button>
        );
      })}
      {(answeredToday || picked !== null) && (
        <p className="muted">
          {picked === null
            ? 'أجبت عن سؤال اليوم. عد غداً لسؤال جديد ونقاط جديدة.'
            : picked === question.correctIndex
              ? `إجابة صحيحة، ربحت +${gained} نقاط و+5 عملات.`
              : `إجابة خاطئة، ربحت +${gained} نقطة مشاركة.`}
          {' '}الشرح: {question.explanation}
        </p>
      )}
    </div>
  );
}

// ---- «حكمة اليوم» daily hikma with share ----
function QuoteCard({ setNotice }) {
  const quote = quoteOfDay(dayKeyOf());
  return (
    <div className="card quote-card">
      <h3 className="icon-title" style={{ marginTop: 0 }}>
        <IconTile name="book-open" tone="violet" size={40} /> حكمة اليوم
      </h3>
      <blockquote className="quote-text">«{quote.text}»</blockquote>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted">{quote.source}</span>
        <button type="button" className="btn ghost small" onClick={async () => {
          const text = `حكمة اليوم من SEGC: «${quote.text}» — ${quote.source}. https://is.gd/segcomarapp`;
          try {
            if (navigator.share) await navigator.share({ title: 'حكمة اليوم — SEGC', text });
            else { await navigator.clipboard.writeText(text); setNotice('نُسخت حكمة اليوم.'); }
          } catch { /* cancelled */ }
        }}><Icon name="share" size={15} /> شاركها</button>
      </div>
    </div>
  );
}

// ---- «عدّاد العطلة والامتحانات» countdown card ----
function CountdownCard({ student, go }) {
  const [holiday, setHoliday] = useState(() => loadHoliday(student?.username));
  const [editing, setEditing] = useState(false);
  const nearest = nearestExam(loadPlanner().exams);
  const holidayDays = holiday.date ? daysUntilDate(holiday.date) : null;
  const label = (days, what) => (days === null ? 'لم يُضبط بعد'
    : days < 0 ? `فات ${what}` : days === 0 ? `${what} اليوم`
      : days === 1 ? `${what} غداً` : `بقي ${days} يوماً`);
  return (
    <div className="card countdown-card">
      <h3 className="icon-title" style={{ marginTop: 0 }}>
        <IconTile name="calendar" tone="sky" size={40} /> عدّاد العطلة والامتحانات
      </h3>
      <div className="countdown-row">
        <span><b>أقرب امتحان</b><small className="muted">
          {nearest ? `${nearest.moduleName} — ${countdownLabel(nearest.days)}` : 'لا امتحانات في المخطط بعد'}
        </small></span>
        <span className="countdown-num">{nearest ? nearest.days : '—'}</span>
      </div>
      <div className="countdown-row">
        <span><b>{holiday.label || 'العطلة'}</b><small className="muted">
          {holiday.date ? `${holiday.date} — ${label(holidayDays, 'العطلة')}` : 'اضبط تاريخ عطلتك ليبدأ العدّاد'}
        </small></span>
        <span className="countdown-num">{holidayDays !== null && holidayDays >= 0 ? holidayDays : '—'}</span>
      </div>
      {editing ? (
        <div className="row">
          <input type="date" value={holiday.date} style={{ width: 'auto', flex: 1 }}
            aria-label="تاريخ العطلة"
            onChange={(e) => setHoliday({ ...holiday, date: e.target.value })} />
          <input value={holiday.label} style={{ width: 'auto', flex: 1 }} maxLength={30}
            aria-label="اسم العطلة" placeholder="اسم العطلة"
            onChange={(e) => setHoliday({ ...holiday, label: e.target.value })} />
          <button type="button" className="btn small" onClick={() => {
            saveHoliday(student?.username, holiday); setEditing(false);
          }}>حفظ</button>
        </div>
      ) : (
        <div className="row">
          <button type="button" className="btn ghost small" onClick={() => setEditing(true)}>
            <Icon name="edit" size={15} /> ضبط تاريخ العطلة
          </button>
          <button type="button" className="btn ghost small" onClick={() => go('planner')}>
            مخطط الامتحانات
          </button>
        </div>
      )}
    </div>
  );
}

// ---- «صندوق المكافآت» weekly chest summary ----
function ChestCard({ db, student, shared, postsData, go }) {
  const stats = weeklyStats({
    db, student, shared, postsData, dailyQ: loadDailyQuestion(student?.username),
  });
  const claimed = Boolean(loadBonus(student?.username).claims?.[stats.weekStart]);
  const doneCount = stats.goals.filter((g) => g.done).length;
  return (
    <button type="button" className="card feature-tile" onClick={() => go('rewards')}>
      <IconTile name="gift" tone="gold" size={56} />
      <span><b>صندوق المكافآت</b>
        <small>{claimed
          ? 'فتحت صندوق هذا الأسبوع. أهداف جديدة كل اثنين'
          : stats.allDone
            ? 'أنجزت كل أهداف الأسبوع — الصندوق جاهز للفتح'
            : `أهداف الأسبوع: ${doneCount}/4 أنجزت. أكملها وافتح الصندوق`}</small></span>
      <Icon name="chevron-left" size={22} />
    </button>
  );
}


function Home({ lang, db, student, modules, go, openModule, openDept, specialtiesOf, installEvt, setInstallEvt, reminder, startQuickTest, notifUnread, shared, summariesCount, postsData, onSearch, accent, setAccent, setNotice, questionsOf }) {
  const [homeQuery, setHomeQuery] = useState('');
  const nearest = nearestExam(loadPlanner().exams);
  const myPoints = student ? computeMyPoints(db, student, shared, summariesCount, postsData) : null;
  const myAttempts = student ? db.attempts.filter((a) => a.studentId === student.id) : [];
  const avg = myAttempts.length ? (myAttempts.reduce((a, x) => a + x.score20, 0) / myAttempts.length).toFixed(2) : '—';
  const myModules = student
    ? modules.filter((m) => m.level === student.level && (m.deptId === student.deptId || m.deptId === 'common') &&
        (m.specialty === student.specialty || m.specialty === 'جذع مشترك' || m.specialty.startsWith('مسار'))).slice(0, 6)
    : modules.slice(0, 6);
  return (
    <>
      <section className="hero">
        <div className="hero-head">
          <span className="hero-badge"><img src={`${import.meta.env.BASE_URL}icons/icon-512.png?v=321`} alt="SEGC — معًا نحو النجاح" /></span>
          <h1 className="hero-title">SEGC <Icon name="trending-up" size={28} className="hero-arrow" strokeWidth={2.2} /></h1>
        </div>
        <p>{t(lang, 'tagline')}. مقاييس ومحاضرات وملخصات وامتحانات وبنك أسئلة QCM ومساعد ذكاء اصطناعي في مكان واحد — مجاناً للطلبة، دون تسجيل دخول إلى أي منصة أخرى.</p>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn secondary" onClick={() => go('modules')}>تصفح المقاييس</button>
          <button className="btn ghost" style={{ color: '#fff', borderColor: '#fff' }} onClick={() => go('tests')}>ابدأ اختباراً</button>
          <button className="btn ghost" style={{ color: '#fff', borderColor: '#ffd166' }} onClick={startQuickTest}>
            <Icon name="target" size={18} /> اختبر نفسك
          </button>
          {installEvt && (
            <button className="btn ghost" style={{ color: '#fff', borderColor: '#fff' }}
              onClick={async () => { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null); }}>
              <Icon name="smartphone" size={18} /> تثبيت على الهاتف
            </button>
          )}
        </div>
      </section>
      <div className="section-head">
        <h2>ابدأ بالجذع المشترك ثم اختر قسمك</h2>
        <span className="muted">اسحب أفقياً ثم ادخل إلى تخصصك</span>
      </div>
      <DeptRow modules={modules} specialtiesOf={specialtiesOf} openDept={openDept} />
      <form className="search-box" onSubmit={(e) => { e.preventDefault(); onSearch(homeQuery); }}>
        <Icon name="search" size={20} />
        <input value={homeQuery} onChange={(e) => setHomeQuery(e.target.value)}
          placeholder="ابحث في المقاييس وملفات الطلبة وملخصاتك…" aria-label="البحث الشامل" />
        <button className="btn small" type="submit">بحث</button>
      </form>

      <div className="grid" style={{ marginBottom: 16 }}>
        <DailyQuestionCard student={student} modules={modules} questionsOf={questionsOf} setNotice={setNotice} />
        <QuoteCard setNotice={setNotice} />
        <CountdownCard student={student} go={go} />
      </div>
      <div className="grid" style={{ marginBottom: 16 }}>
        <button type="button" className="card feature-tile" onClick={() => go('mockExam')}>
          <IconTile name="clipboard-check" tone="green" size={56} />
          <span><b>امتحان محاكاة كامل</b><small>50 سؤالاً في 60 دقيقة بظروف الامتحان الحقيقي وتصحيح حسب الفصول</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('sevenDay')}>
          <IconTile name="calendar" tone="sky" size={56} />
          <span><b>خطة مراجعة 7 أيام</b><small>خطة مركزة في الأيام السبعة قبل الامتحان، مهمة كل يوم</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('challenge')}>
          <IconTile name="trophy" tone="gold" size={56} />
          <span><b>تحدي صديق برابط</b><small>العب 10 أسئلة وابعث الرابط لصاحبك يلعب نفس الأسئلة</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('progressMap')}>
          <IconTile name="layers" tone="violet" size={56} />
          <span><b>خريطة تقدمي</b><small>طريقك من الليسانس إلى الماستر محطة بمحطة</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <ChestCard db={db} student={student} shared={shared} postsData={postsData} go={go} />
        <button type="button" className="card feature-tile" onClick={() => go('suggestions')}>
          <IconTile name="lightbulb" tone="gold" size={56} />
          <span><b>صندوق اقتراحات الطلبة</b><small>اقترح ميزة جديدة وصوّت على اقتراحات زملائك</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('about')}>
          <IconTile name="info" tone="sky" size={56} />
          <span><b>من نحن</b><small>قصة SEGC ومميزاتها، ومشاركة التطبيق مع زملائك الطلبة</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <a className="card feature-tile" href="https://www.facebook.com/profile.php?id=61582188165362" target="_blank" rel="noreferrer"
          style={{ textDecoration: 'none', color: 'inherit' }} aria-label="تابعنا على فيسبوك">
          <IconTile name="facebook" tone="blue" size={56} />
          <span><b>تابعنا على فيسبوك</b><small>صفحة SEGC الرسمية: جديد التطبيق والمنشورات للطلبة</small></span>
          <Icon name="arrow-up-right" size={22} />
        </a>
      </div>
      <div className="grid" style={{ marginBottom: 16 }}>
        <button type="button" className="card feature-tile" onClick={() => go('planner')}>
          <IconTile name="calendar" tone="blue" size={56} />
          <span><b>مخطط المراجعة والامتحانات</b>
            <small>{nearest
              ? `أقرب امتحان: ${nearest.moduleName} — ${countdownLabel(nearest.days)}. مهام اليوم وخطة المراجعة جاهزة`
              : 'أضف تواريخ امتحاناتك واحصل على عدّاد تنازلي وخطة مراجعة موزعة على الأيام'}</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('notifications')}>
          <IconTile name="bell-ring" tone="gold" size={56} />
          <span><b>الإشعارات{notifUnread ? ` (${notifUnread} جديد)` : ''}</b>
            <small>{notifUnread
              ? 'عندك مشاركات أو تعليقات جديدة من زملائك الطلبة'
              : 'مشاركات الطلبة الجديدة والتعليقات والإعجابات على مشاركاتك'}</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('leaderboard')}>
          <IconTile name="coins" tone="gold" size={56} />
          <span><b>العملات ولوحة المتصدرين</b>
            <small>{myPoints
              ? `عندك ${coinBalance(student?.username)} عملة. نشر +10، تعليق +1، إعجاب +2، إجابة صحيحة +5 — واشترِ وساماً`
              : 'نشر +10، تعليق +1، إعجاب +2، إجابة صحيحة +5 — واشترِ وساماً بجانب حسابك'}</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
      </div>
      <div className="grid" style={{ marginBottom: 16 }}>
        <button type="button" className="card feature-tile" onClick={() => go('daily')}>
          <IconTile name="flame" tone="gold" size={56} />
          <span><b>تحدي اليوم</b>
            <small>{(() => { const d = loadDaily(student?.username); return d.lastDay === dayKey()
              ? `أنجزت تحدي اليوم (${d.history?.[dayKey()] ?? '—'}/20) • سلسلة ${d.streak} يوم. عد غداً`
              : `10 أسئلة من تخصصك اليوم • سلسلتك ${d.streak} يوم متتالٍ. أكمله واجمع النقاط`; })()}</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('favorites')}>
          <IconTile name="heart" tone="rose" size={56} />
          <span><b>المفضلة</b><small>مقاييسك ودروسك وملفات زملائك المحفوظة بالقلب في مكان واحد</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <div className="card feature-tile accent-card">
          <IconTile name="sparkles" tone="violet" size={56} />
          <span><b>لون التطبيق</b><small>اختر لونك المفضل ويتغير التطبيق كاملاً فوراً</small>
            <AccentPicker accent={accent} setAccent={setAccent} lang={lang} compact /></span>
        </div>
      </div>
      <StudyReminderCard reminder={reminder} startQuickTest={startQuickTest} />
      <div className="grid" style={{ marginBottom: 16 }}>
        <button type="button" className="card feature-tile" onClick={() => go('shared')}>
          <IconTile name="share" tone="teal" size={56} />
          <span><b>ملفات ودروس الطلبة</b><small>شارك محاضراتك وملخصاتك، وحمّل ما نشره زملاؤك في قسمك وتخصصك</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('community')}>
          <IconTile name="users" tone="teal" size={56} />
          <span><b>منشورات الطلبة</b><small>أنشئ منشوراً (سؤال، نقاش، إعلان) بصور أو PDF، وعلّق على منشورات زملائك واجمع النقاط</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('summaries')}>
          <IconTile name="notebook" tone="violet" size={56} />
          <span><b>تنظيم الملخصات</b><small>ملخصاتك وملاحظاتك في مجلدات مرتّبة، ولخّص أي نص محاضرة واحفظه</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        <button type="button" className="card feature-tile" onClick={() => go('dhikr')}>
          <IconTile name="tasbih" tone="teal" size={56} />
          <span><b>التسبيح والاستغفار والحوقلة</b><small>عدّاد هادئ للتسبيح والاستغفار والحوقلة بهدف وإحصائيات يومية</small></span>
          <Icon name="chevron-left" size={22} />
        </button>
        {[
          ['calculator', 'calculator', 'blue', 'حاسبة المعدل', 'معدل المقياس والسداسي والأرصدة، وشحال يلزمك في الاستدراك'],
          ['progress', 'chart', 'green', 'متابعة التقدم', 'نسبة مراجعتك في كل مقياس والأسئلة اللي غلطت فيها باش تعاودها'],
          ['focus', 'pomodoro', 'rose', 'مؤقت التركيز', '25 دقيقة قراية و5 دقائق راحة بدورات قابلة للتعديل'],
          ['thesis', 'thesis', 'violet', 'مساعدة المذكرة', 'منهجية ونماذج خطة لليسانس والماستر وطريقة كتابة المراجع'],
          ['scan', 'scan', 'sky', 'تصوير الدروس PDF', 'صوّر صفحات الدرس وحوّلها إلى ملف PDF واحد'],
          ['accessibility', 'accessibility', 'teal', 'دعم الإعاقة البصرية', 'قراءة النص بالصوت وتباين عالٍ ونص كبير'],
        ].map(([id, ico, tone, title, desc]) => (
          <button type="button" className="card feature-tile" key={id} onClick={() => go(id)}>
            <IconTile name={ico} tone={tone} size={56} />
            <span><b>{title}</b><small>{desc}</small></span>
            <Icon name="chevron-left" size={22} />
          </button>
        ))}
      </div>
      <div className="section-head"><h2>آخر نشاطي</h2>
        <button type="button" className="btn ghost small" onClick={() => go('account')}>حسابي</button></div>
      <RecentActivity db={db} student={student} shared={shared} summaries={loadSummaries()} go={go} />
      <div className="grid" style={{ margin: '16px 0' }}>
        <div className="card stat"><IconTile name="books" tone="blue" size={44} /><b>{modules.length}</b>مقياساً</div>
        <div className="card stat"><IconTile name="clipboard-check" tone="green" size={44} /><b>{modules.length * 50}+</b>سؤال QCM</div>
        <div className="card stat"><IconTile name="graduation-cap" tone="violet" size={44} /><b>42</b>تخصصاً ومساراً</div>
        <div className="card stat"><IconTile name="award" tone="gold" size={44} /><b>{avg}</b>معدلك من 20 ({myAttempts.length} اختباراً)</div>
      </div>
      <h2>{student ? 'مقاييسك' : 'ابدأ من هنا'}</h2>
      <div className="grid">
        {myModules.map((m) => (
          <div className="card" key={m.id}>
            <span className="chip">{m.level}</span><span className="chip">{m.semester}</span>
            <span className="chip green">50 سؤالاً</span>
            <h3>{m.name}</h3>
            <p className="muted">{deptName(m.deptId)} • {m.specialty}</p>
            <div className="row">
              <button className="btn small" onClick={() => openModule(m)}>فتح المقياس</button>
              <FavButton student={student} setNotice={setNotice} small
                item={{ type: 'module', id: m.id, moduleId: m.id, title: m.name, subtitle: `${deptName(m.deptId)} • ${m.specialty} • ${m.level} ${m.semester}` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="notice">
        كتالوج المقاييس والتخصصات المدمج هو كتالوج بداية قابل للتعديل من لوحة الإدارة، وليس برنامجاً رسمياً لأي جامعة.
        يجب ضبطه وفق عرض التكوين الرسمي لكل جامعة وسنة جامعية.
      </div>
    </>
  );
}

function StudyReminderCard({ reminder, startQuickTest }) {
  const { enabled, permission, supported, message, lastShown, toggle, testNow } = reminder;
  const status = !supported
    ? 'غير مدعوم في هذا المتصفح'
    : permission === 'denied'
      ? 'الإشعارات محظورة'
      : enabled
        ? 'مفعّل — كل ساعة'
        : 'غير مفعّل';
  return (
    <section className="card reminder-card" aria-label="منبه الدراسة">
      <div className="reminder-head">
        <IconTile name={enabled ? 'bell-ring' : 'alarm-clock'} tone="gold" size={52} />
        <div className="reminder-title">
          <h2>منبه الدراسة — نوض تقرا</h2>
          <p className="muted">
            فعّل المنبه ليصلك إشعار «نوض تقرا» كل ساعة يذكّرك بالمراجعة،
            واضغط على الإشعار لتبدأ «اختبر نفسك» مباشرة في 10 أسئلة سريعة.
          </p>
        </div>
        <span className={`chip ${enabled && permission === 'granted' ? 'green' : 'amber'}`}>{status}</span>
      </div>
      <div className="reminder-actions">
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="تفعيل منبه الدراسة كل ساعة"
          className={`switch ${enabled ? 'on' : ''}`}
          onClick={toggle}
        >
          <span className="switch-track"><span className="switch-knob" /></span>
          <span className="switch-label">{enabled ? 'المنبه مفعّل' : 'فعّل المنبه'}</span>
        </button>
        <button className="btn secondary" onClick={testNow}>
          <Icon name="bell" size={18} /> جرّب الإشعار الآن
        </button>
        <button className="btn" onClick={startQuickTest}>
          <Icon name="target" size={18} /> اختبر نفسك
        </button>
      </div>
      {enabled && lastShown > 0 && (
        <p className="muted" style={{ margin: '8px 0 0' }}>
          آخر تذكير: {new Date(lastShown).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}
          {' '}— التذكير التالي بعد ساعة تقريباً.
        </p>
      )}
      {message && <div className="notice" style={{ marginBottom: 0 }}>{message}</div>}
      <p className="muted" style={{ margin: '10px 0 0', fontSize: 13.5, lineHeight: 1.8 }}>
        ملاحظة: التذكير يظهر كل ساعة أثناء نشاط التطبيق أو المتصفح، وعند إعادة فتح
        التطبيق بعد مرور ساعة. التوقيت الدقيق في الخلفية يعتمد على هاتفك ومتصفحك،
        وتثبيت التطبيق على الهاتف والسماح بالإشعارات يعطي أفضل نتيجة.
      </p>
    </section>
  );
}

function DeptRow({ modules, specialtiesOf, openDept }) {
  return (
    <>
      <div className="dept-row" role="list" aria-label="الأقسام">
        {DEPARTMENTS.map((d) => (
          <button type="button" role="listitem" key={d.id} className="dept-card" onClick={() => openDept(d.id)}>
            <IconTile name={d.icon} tone={DEPT_TONE[d.id] || 'blue'} size={56} />
            <b>{d.id === 'common' ? d.name : `قسم ${d.name}`}</b>
            <span className="muted">{DEPT_DESC[d.id]}</span>
            <span className="dept-meta">
              <span className="chip">{d.id === 'common' ? 'سنة أولى ليسانس' : `${specialtiesOf(d.id).length - 2} تخصصاً + مسار سنة ثانية + مقاييس جديدة`}</span>
              <span className="chip amber">{modules.filter((m) => m.deptId === d.id).length} مقياساً</span>
            </span>
            <span className="dept-enter">ادخل <Icon name="chevron-left" size={18} /></span>
          </button>
        ))}
      </div>
      <div className="scroll-dots" aria-hidden="true">{DEPARTMENTS.map((d) => <span key={d.id} />)}</div>
    </>
  );
}

function Breadcrumb({ items }) {
  return (
    <nav className="breadcrumb" aria-label="مسار التنقل">
      {items.map((it, i) => (
        <span key={i} className="crumb-wrap">
          {i > 0 && <Icon name="chevron-left" size={15} className="crumb-sep" />}
          {it.onClick
            ? <button type="button" className="crumb" onClick={it.onClick}>{it.label}</button>
            : <span className="crumb current" aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function Departments({ modules, openDept, specialtiesOf }) {
  return (
    <>
      <h1>الأقسام والتخصصات</h1>
      <p className="muted">اختر قسماً من الصف الأفقي، ثم ادخل إلى تخصصك ومقاييسه.</p>
      <DeptRow modules={modules} specialtiesOf={specialtiesOf} openDept={openDept} />
      <h2>المستويات والسداسيات</h2>
      <div className="grid">
        {LEVELS.map((l) => (
          <div className="card" key={l.id}><h3>{l.id} — {l.name}</h3><p className="muted">السداسيات: {l.semesters.join(' و')}</p></div>
        ))}
      </div>
    </>
  );
}

function DepartmentPage({ deptId, modules, specialtiesOf, openDept, openSpecialty, go }) {
  const dept = DEPARTMENTS.find((d) => d.id === deptId);
  if (!dept) return null;
  const groups = LEVELS.map((l) => {
    const names = [...new Set(modules
      .filter((m) => m.deptId === deptId && m.level === l.id)
      .map((m) => m.specialty))];
    // Keep catalog order: جذع مشترك / مسار first, then specialties as listed
    const order = specialtiesOf(deptId);
    names.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return { level: l, names };
  }).filter((g) => g.names.length);
  return (
    <>
      <Breadcrumb items={[
        { label: 'الرئيسية', onClick: () => go('home') },
        { label: `قسم ${dept.name}` },
      ]} />
      <div className="dept-chips" role="tablist" aria-label="تبديل القسم">
        {DEPARTMENTS.map((d) => (
          <button type="button" role="tab" aria-selected={d.id === deptId} key={d.id}
            className={`dept-chip ${d.id === deptId ? 'active' : ''}`} onClick={() => openDept(d.id)}>
            <IconTile name={d.icon} tone={DEPT_TONE[d.id] || 'blue'} size={30} />{d.name}
          </button>
        ))}
      </div>
      <h1 className="icon-title">
        <IconTile name={dept.icon} tone={DEPT_TONE[dept.id] || 'blue'} size={52} />
        قسم {dept.name}
      </h1>
      <p className="muted">{DEPT_DESC[dept.id]} • اختر تخصصك حسب المستوى للدخول إلى مقاييسه.</p>
      {groups.map(({ level, names }) => (
        <section key={level.id}>
          <div className="section-head">
            <h2>{level.id} — {level.name}</h2>
            <span className="muted">{names.length} تخصصاً ومساراً</span>
          </div>
          <div className="spec-row">
            {names.map((name) => {
              const count = modules.filter((m) => m.deptId === deptId && m.level === level.id && m.specialty === name).length;
              return (
                <button type="button" key={name} className="spec-card" onClick={() => openSpecialty(deptId, name, level.id)}>
                  <IconTile name={dept.icon} tone={DEPT_TONE[dept.id] || 'blue'} size={46} />
                  <b>{name}</b>
                  <span className="dept-meta">
                    <span className="chip">{level.id}</span>
                    <span className="chip amber">{count} مقياساً</span>
                  </span>
                  <span className="dept-enter">ادخل إلى التخصص <Icon name="chevron-left" size={18} /></span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

function SpecialtyPage({ deptId, spec, modules, questionsOf, openModule, openDept, openModulesPreset, go, student, setNotice }) {
  const dept = DEPARTMENTS.find((d) => d.id === deptId);
  const [semester, setSemester] = useState('');
  const all = modules.filter((m) => m.deptId === deptId && m.level === spec.level && m.specialty === spec.name);
  const semesters = [...new Set(all.map((m) => m.semester))];
  const list = semester ? all.filter((m) => m.semester === semester) : all;
  if (!dept) return null;
  return (
    <>
      <Breadcrumb items={[
        { label: 'الرئيسية', onClick: () => go('home') },
        { label: `قسم ${dept.name}`, onClick: () => openDept(deptId) },
        { label: spec.name },
      ]} />
      <h1 className="icon-title">
        <IconTile name={dept.icon} tone={DEPT_TONE[dept.id] || 'blue'} size={52} />
        {spec.name}
      </h1>
      <p className="muted">{spec.level} — {levelName(spec.level)} • قسم {dept.name} • {all.length} مقياساً. اختر مقياساً لفتح محاضراته وبنك أسئلته واختباراته.</p>
      <div className="tabs">
        <button type="button" className={`tab ${!semester ? 'active' : ''}`} onClick={() => setSemester('')}>كل السداسيات</button>
        {semesters.map((sem) => (
          <button type="button" key={sem} className={`tab ${semester === sem ? 'active' : ''}`} onClick={() => setSemester(sem)}>{sem}</button>
        ))}
        <button type="button" className="tab" onClick={() => openModulesPreset({ deptId, specialty: spec.name, level: spec.level })}>
          <Icon name="search" size={16} /> تصفية متقدمة في المقاييس
        </button>
      </div>
      <div className="grid">
        {list.map((m) => (
          <div className="card" key={m.id}>
            <span className="chip">{m.level}</span><span className="chip">{m.semester}</span><span className="chip amber">{m.type}</span>
            <span className="chip green">50 سؤالاً</span>{m.isNew && <span className="chip amber">جديد</span>}
            <h3>{m.name}</h3>
            <p className="muted">{deptName(m.deptId)} • {m.specialty}<br />بنك الأسئلة: 50 سؤال QCM كاملة لكل مقياس</p>
            <div className="row">
              <button className="btn small" onClick={() => openModule(m)}>فتح المقياس</button>
              <FavButton student={student} setNotice={setNotice} small
                item={{ type: 'module', id: m.id, moduleId: m.id, title: m.name, subtitle: `${deptName(m.deptId)} • ${m.specialty} • ${m.level} ${m.semester}` }} />
            </div>
          </div>
        ))}
      </div>
      {!list.length && <div className="notice">لا توجد مقاييس في هذا السداسي بعد. جرّب سداسياً آخر أو أضفها من لوحة الإدارة.</div>}
    </>
  );
}

function Modules({ preset, lang, modules, universities, specialtiesOf, student, openModule, questionsOf, setNotice }) {
  const [uni, setUni] = useState(student?.university || universities[0]);
  const [level, setLevel] = useState(preset?.level || student?.level || '1L');
  const [deptId, setDeptId] = useState(preset?.deptId || student?.deptId || 'econ');
  const [specialty, setSpecialty] = useState(preset?.specialty || '');
  const [semester, setSemester] = useState('');
  const [q, setQ] = useState('');
  const list = modules.filter((m) =>
    m.level === level && m.deptId === deptId &&
    (!specialty || m.specialty === specialty) &&
    (!semester || m.semester === semester) &&
    (!q || m.name.includes(q)));
  return (
    <>
      <h1>{t(lang, 'modules')}</h1>
      <div className="filters">
        <select value={uni} onChange={(e) => setUni(e.target.value)} aria-label="الجامعة">
          {universities.map((u) => <option key={u}>{u}</option>)}
        </select>
        <select value={level} onChange={(e) => { setLevel(e.target.value); setSemester(''); }} aria-label="المستوى">
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.name}</option>)}
        </select>
        <select value={deptId} onChange={(e) => { setDeptId(e.target.value); setSpecialty(''); }} aria-label="القسم">
          {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} aria-label="التخصص">
          <option value="">كل التخصصات</option>
          {specialtiesOf(deptId).map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={semester} onChange={(e) => setSemester(e.target.value)} aria-label="السداسي">
          <option value="">كل السداسيات</option>
          {(LEVELS.find((l) => l.id === level)?.semesters || []).map((s) => <option key={s}>{s}</option>)}
        </select>
        <input placeholder="ابحث عن مقياس…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <p className="muted">{uni} • {list.length} مقياساً. إذا لم تجد مقاييس جامعتك بالضبط، يمكن للإدارة ضبط البرنامج من لوحة الإدارة.</p>
      <div className="grid">
        {list.map((m) => (
          <div className="card" key={m.id}>
            <span className="chip">{m.level}</span><span className="chip">{m.semester}</span><span className="chip amber">{m.type}</span>
            <span className="chip green">50 سؤالاً</span>{m.isNew && <span className="chip amber">جديد</span>}
            <h3>{m.name}</h3>
            <p className="muted">{deptName(m.deptId)} • {m.specialty}<br />بنك الأسئلة: 50 سؤال QCM كاملة لكل مقياس</p>
            <div className="row">
              <button className="btn small" onClick={() => openModule(m)}>فتح المقياس</button>
              <FavButton student={student} setNotice={setNotice} small
                item={{ type: 'module', id: m.id, moduleId: m.id, title: m.name, subtitle: `${deptName(m.deptId)} • ${m.specialty} • ${m.level} ${m.semester}` }} />
            </div>
          </div>
        ))}
      </div>
      {!list.length && <div className="notice">لا توجد مقاييس مطابقة. جرّب تغيير المستوى أو التخصص، أو أضفها من لوحة الإدارة.</div>}
    </>
  );
}

function FileUpload({ db, update, student, mod, setNotice, kind }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const fileRef = useRef(null);
  const upload = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) { alert('اختر ملفاً أولاً (PDF أو DOCX أو PPTX أو XLSX)'); return; }
    if (!/\.(pdf|docx|pptx|xlsx|png|jpe?g|webp)$/i.test(file.name)) { alert('نوع الملف غير مدعوم. الأنواع المقبولة: PDF, DOCX, PPTX, XLSX, صور'); return; }
    const id = uid();
    let url = '';
    if (supabaseMode) {
      url = await supabaseUploadFile(file, `${mod?.id || 'general'}/${id}-${file.name}`);
    } else {
      await storeFileBlob(id, file);
    }
    update((d) => {
      d.files.push({
        id, title: title || file.name, desc, kind: kind || 'ملف', fileName: file.name,
        mime: file.type, size: file.size, url, moduleId: mod?.id || '', moduleName: mod?.name || '',
        university: student?.university || '', deptId: mod?.deptId || student?.deptId || '',
        specialty: mod?.specialty || student?.specialty || '', level: mod?.level || student?.level || '',
        semester: mod?.semester || '', publisher: student?.name || student?.username || '', publisherUsername: student?.username || '', publisherId: student?.id || '',
        createdAt: new Date().toISOString(),
      });
    });
    setTitle(''); setDesc('');
    setNotice('تم رفع الملف ونشره بنجاح.');
  };
  return (
    <div className="card">
      <h3>رفع ونشر ملف</h3>
      <label>العنوان</label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: ملخص الفصل الأول" />
      <label>الوصف</label>
      <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="وصف قصير للملف" />
      <label>الملف (PDF / DOCX / PPTX / XLSX / صورة)</label>
      <input type="file" ref={fileRef} accept=".pdf,.docx,.pptx,.xlsx,image/*" />
      <button className="btn" onClick={upload}>رفع ونشر</button>
      <p className="muted">انشر فقط ما تملك حق توزيعه. {supabaseMode ? 'يُحفظ الملف في Supabase Storage ويظهر في «ملفات ودروس الطلبة».' : 'في الوضع المحلي يُحفظ الملف على هذا الجهاز (IndexedDB) ويظهر في «ملفات ودروس الطلبة» على هذا الجهاز.'}</p>
    </div>
  );
}

function FileList({ files, db, update, student }) {
  const [viewUrl, setViewUrl] = useState('');
  const open = async (f) => {
    if (f.url) { setViewUrl(f.url); return; }
    const blob = await getFileBlob(f.id);
    if (!blob) { alert('الملف غير موجود على هذا الجهاز (الوضع المحلي).'); return; }
    setViewUrl(URL.createObjectURL(blob));
  };
  const save = (f) => update((d) => {
    if (!d.saves.some((s) => s.studentId === student?.id && s.itemId === f.id)) {
      d.saves.push({ id: uid(), studentId: student.id, itemType: 'file', itemId: f.id, title: f.title });
    }
  });
  if (!files.length) return <p className="muted">لا توجد ملفات منشورة بعد. كن أول من ينشر.</p>;
  return (
    <>
      <div className="grid">
        {files.map((f) => (
          <div className="card" key={f.id}>
            <span className="chip">{f.kind}</span>
            <h3>{f.title}</h3>
            <p className="muted">{f.desc}<br />{f.fileName} • نشره {f.publisher} • {new Date(f.createdAt).toLocaleDateString('ar-DZ')}</p>
            <div className="row">
              <button className="btn small" onClick={() => open(f)}>قراءة / فتح</button>
              <button className="btn secondary small" onClick={() => save(f)}>حفظ في مكتبتي</button>
            </div>
          </div>
        ))}
      </div>
      {viewUrl && (
        <div style={{ marginTop: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3>قارئ الملفات</h3>
            <span className="row">
              <a className="btn secondary small" href={viewUrl} download>تحميل</a>
              <button className="btn ghost small" onClick={() => setViewUrl('')}>إغلاق</button>
            </span>
          </div>
          <iframe className="pdf" title="قارئ PDF" src={viewUrl} />
          <p className="muted">للتنقل والتكبير والبحث داخل PDF استخدم أدوات القارئ المدمجة في متصفحك.</p>
        </div>
      )}
    </>
  );
}

function ModuleDetail({ mod, db, update, student, questionsOf, go, setTestModule, setNotice }) {
  const [tab, setTab] = useState('overview');
  const lessons = [...moduleLessons(mod), ...db.customLessons.filter((l) => l.moduleId === mod.id)];
  const questions = questionsOf(mod);
  const files = db.files.filter((f) => f.moduleId === mod.id);
  const books = [...BOOKS_SEED, ...db.books].filter((b) => b.deptId === mod.deptId);
  const tabs = [
    ['overview', 'نظرة عامة'], ['lessons', 'محاضرات ومطبوعات خارجية'], ['series', 'سلاسل وحلولها PDF'], ['examspdf', 'امتحانات PDF من الجامعات'], ['laws', 'ملخص القوانين'],
    ['refs', 'مراجع وكتب وبحث'],
    ['summary', 'الملخصات'], ['files', 'ملفات PDF'],
    ['questions', 'بنك الأسئلة'], ['exercises', 'التمارين والحلول'], ['exams', 'الامتحانات السابقة'],
    ['books', 'الكتب والمراجع'], ['ai', 'مساعد الذكاء الاصطناعي'],
  ];
  const printSummary = () => {
    const w = window.open('', '_blank');
    w.document.write(`<html dir="rtl" lang="ar"><head><title>ملخص ${mod.name}</title>
      <style>body{font-family:Tahoma,sans-serif;line-height:2;padding:32px}h1{color:#0b53c4}</style></head><body>
      <h1>ملخص مقياس ${mod.name}</h1><p>${deptName(mod.deptId)} • ${mod.specialty} • ${mod.level} • ${mod.semester}</p>
      ${lessons.map((l) => `<h2>${l.title}</h2><p>${l.summary}</p><ul>${(l.concepts || []).map((c) => `<li><b>${c.term}:</b> ${c.def}</li>`).join('')}</ul>`).join('')}
      <script>window.print()</script></body></html>`);
    w.document.close();
  };
  return (
    <>
      <button className="btn ghost small" onClick={() => go('modules')}><Icon name="chevron-right" size={16} /> عودة إلى المقاييس</button>
      <h1>{mod.name}</h1>
      <div>
        <span className="chip">{mod.level} — {levelName(mod.level)}</span>
        <span className="chip">{mod.semester}</span>
        <span className="chip">{deptName(mod.deptId)}</span>
        <span className="chip">{mod.specialty}</span>
        <span className="chip amber">{mod.type}</span>
        <span className="chip green">50 سؤالاً QCM</span>
        {mod.isNew && <span className="chip amber">مقياس جديد</span>}
        <FavButton student={student} setNotice={setNotice} small
          item={{ type: 'module', id: mod.id, moduleId: mod.id, title: mod.name, subtitle: `${deptName(mod.deptId)} • ${mod.specialty} • ${mod.level} ${mod.semester}` }} />
      </div>
      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="card">
          <h3>وصف المقياس</h3>
          <p className="muted">
            مقياس {mod.name} لطلبة {levelName(mod.level)}، قسم {deptName(mod.deptId)}، تخصص {mod.specialty}،
            في السداسي {mod.semester}. فيه روابط مباشرة لمحاضرات ومطبوعات خارجية وملخص قوانين المقياس برموزه (يقدر أي طالب يعدلها)، وبنك أسئلة من {questions.length} سؤالاً
            بأربعة خيارات وشرح لكل إجابة، وتمارين وحلول وامتحانات سابقة، ومراجع وكتب وكل ما يتعلق بالبحث في مجاله مع ملف مراجع PDF.
          </p>
          <div className="row">
            <button className="btn" onClick={() => { setTestModule(mod); go('tests'); }}>ابدأ اختباراً في هذا المقياس</button>
            <button className="btn secondary" onClick={printSummary}>ملخص قابل للطباعة / PDF</button>
          </div>
        </div>
      )}
      {tab === 'lessons' && (
        <Suspense fallback={<p className="muted">جارٍ تحميل الروابط…</p>}>
          <ExternalTab mod={mod} setNotice={setNotice} />
          {db.customLessons.filter((l) => l.moduleId === mod.id).map((l) => (
            <div className="card" key={l.id} style={{ marginTop: 12 }}>
              <h3>{l.title}</h3><p className="muted">{l.summary}</p>
              <span className="chip">درس مضاف من الإدارة/الطلبة</span>
            </div>
          ))}
        </Suspense>
      )}
      {tab === 'series' && (
        <Suspense fallback={<p className="muted">جارٍ تحميل السلاسل…</p>}><SeriesTab mod={mod} setNotice={setNotice} /></Suspense>
      )}
      {tab === 'examspdf' && (
        <Suspense fallback={<p className="muted">جارٍ تحميل الامتحانات…</p>}><ExamsPdfTab mod={mod} setNotice={setNotice} /></Suspense>
      )}
      {tab === 'laws' && (
        <Suspense fallback={<p className="muted">جارٍ تحميل ملخص القوانين…</p>}>
          <LawsTab mod={mod} student={student} setNotice={setNotice} />
        </Suspense>
      )}
      {tab === 'refs' && (
        <Suspense fallback={<p className="muted">جارٍ تحميل المراجع والكتب…</p>}><ResearchRefsTab mod={mod} setNotice={setNotice} /></Suspense>
      )}
      {tab === 'summary' && (
        <div className="card">
          <h3>ملخص المقياس</h3>
          {lessons.map((l) => (
            <div key={l.id}><h4>{l.title}</h4>
              <ul>{(l.concepts || []).map((c) => <li key={c.term}><b>{c.term}:</b> {c.def}</li>)}</ul>
            </div>
          ))}
          <div className="row">
            <button className="btn" onClick={printSummary}>تحميل / طباعة كـ PDF</button>
            <ReadButton className="btn secondary" label="اقرأ الملخص بالصوت"
              text={() => lessons.map((l) => `${l.title}. ${(l.concepts || []).map((c) => `${c.term}: ${c.def}`).join('. ')}`).join('. ')} />
          </div>
        </div>
      )}
      {tab === 'files' && (
        <>
          <FileList files={files} db={db} update={update} student={student} />
          <div style={{ height: 14 }} />
          <FileUpload db={db} update={update} student={student} mod={mod} setNotice={setNotice} kind="محاضرة / ملخص" />
        </>
      )}
      {tab === 'questions' && (
        <>
          <p className="muted">بنك أسئلة مستقل لهذا المقياس: {questions.length} سؤالاً، مصنفة حسب الفصل والصعوبة، مع شرح لكل إجابة.</p>
          <button className="btn" onClick={() => { setTestModule(mod); go('tests'); }}>اختبر نفسك الآن</button>
          <div style={{ height: 12 }} />
          {questions.slice(0, 10).map((q) => (
            <div className="card" key={q.id} style={{ marginBottom: 10 }}>
              <span className="chip">{q.chapter}</span><span className="chip amber">{q.difficulty}</span>
              <h3>{q.number}. {q.text}</h3>
              <ol>{q.options.map((o, i) => <li key={i} style={i === q.correctIndex ? { color: 'var(--green)', fontWeight: 700 } : {}}>{o}</li>)}</ol>
              <p className="muted">الشرح: {q.explanation}</p>
            </div>
          ))}
          <p className="muted">تظهر أول 10 أسئلة للمعاينة؛ البنك الكامل متاح في الاختبارات.</p>
        </>
      )}
      {tab === 'exercises' && (
        <div className="grid">
          {moduleChapters(mod).map((ch, i) => (
            <div className="card" key={ch}>
              <h3>تمرين {i + 1}: {ch}</h3>
              <p className="muted">طبّق مفاهيم هذا الفصل على حالة واقعية من مؤسسة جزائرية، ثم قارن حلك بالحل النموذجي.</p>
              <details><summary>الحل النموذجي</summary>
                <p className="muted">1) تحديد المعطيات والمفاهيم ذات الصلة. 2) اختيار النموذج أو القانون المناسب. 3) التطبيق والحساب. 4) تفسير النتيجة وربطها بالواقع. راجع درس «{ch}» لمزيد من التفاصيل.</p>
              </details>
            </div>
          ))}
        </div>
      )}
      {tab === 'exams' && (
        <>
          <div className="grid">
            {[2023, 2024, 2025].map((y) => (
              <div className="card" key={y}>
                <h3>امتحان {mod.name} — {y}</h3>
                <p className="muted">نموذج امتحان تدريبي من بنك أسئلة المقياس (50 سؤالاً). الامتحانات الرسمية للجامعات ينشرها الطلبة والأساتذة كملفات أدناه.</p>
                <button className="btn small" onClick={() => { setTestModule(mod); go('tests'); }}>حل النموذج كاختبار شامل</button>
              </div>
            ))}
          </div>
          <div style={{ height: 14 }} />
          <FileList files={files.filter((f) => /امتحان/.test(f.kind + f.title))} db={db} update={update} student={student} />
          <div style={{ height: 14 }} />
          <FileUpload db={db} update={update} student={student} mod={mod} setNotice={setNotice} kind="امتحان سابق" />
        </>
      )}
      {tab === 'books' && (
        <div className="grid">
          {books.map((b) => (
            <div className="card" key={b.id}><h3 className="icon-title"><IconTile name="book-open" tone="gold" size={40} /> {b.title}</h3><p className="muted">{b.author}<br />{b.description}</p>
              {b.link && <a href={b.link} target="_blank" rel="noreferrer">رابط الوصول</a>}</div>
          ))}
        </div>
      )}
      {tab === 'ai' && <AiAssistant db={db} update={update} modules={[mod]} setNotice={setNotice} embedded />}
    </>
  );
}

function Lectures({ db, modules, openModule }) {
  const [q, setQ] = useState('');
  const list = modules.filter((m) => !q || m.name.includes(q)).slice(0, 24);
  return (
    <>
      <h1>المحاضرات والمطبوعات الخارجية</h1>
      <input placeholder="ابحث عن مقياس…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid">
        {list.map((m) => (
          <div className="card" key={m.id}>
            <span className="chip">{m.level}</span><span className="chip">{m.semester}</span>{m.isNew && <span className="chip amber">جديد</span>}
            <h3>{m.name}</h3>
            <p className="muted">روابط محاضرات ومطبوعات خارجية + ملخص قوانين • {db.files.filter((f) => f.moduleId === m.id).length} ملفاً منشوراً</p>
            <button className="btn small" onClick={() => openModule(m)}>فتح الروابط والمطبوعات</button>
          </div>
        ))}
      </div>
    </>
  );
}

function Tests({ db, update, student, modules, questionsOf, presetModule, quickTestKey, redo, setNotice, go }) {
  const [modId, setModId] = useState(presetModule?.id || modules[0]?.id);
  const [mode, setMode] = useState('random20');
  const [chapter, setChapter] = useState('');
  const [difficulty, setDifficulty] = useState('متوسط');
  const [timerOn, setTimerOn] = useState(true);
  const [session, setSession] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState(null);
  const [sessionMode, setSessionMode] = useState('');
  const mod = modules.find((m) => m.id === modId) || modules[0];

  useEffect(() => { if (presetModule) setModId(presetModule.id); }, [presetModule]);
  useEffect(() => {
    if (!session || result) return;
    const iv = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [session, result]);

  const start = () => {
    let qs = questionsOf(mod);
    if (mode === 'chapter') qs = qs.filter((q) => q.chapter === (chapter || moduleChapters(mod)[0]));
    if (mode === 'difficulty') qs = qs.filter((q) => q.difficulty === difficulty);
    const count = mode === 'full50' ? 50 : mode === 'random10' ? 10 : mode === 'random30' ? 30 : 20;
    qs = [...qs].sort(() => Math.random() - 0.5).slice(0, Math.min(count, qs.length));
    if (!qs.length) { alert('لا توجد أسئلة مطابقة لهذا الاختيار.'); return; }
    setSessionMode(mode);
    setSession(qs); setIdx(0); setAnswers({}); setSeconds(0); setResult(null);
  };

  // «اختبر نفسك»: quick 10-question test, mixed modules — from the
  // student's specialty when logged in, otherwise from the whole catalog.
  const startQuick = () => {
    let pool = modules;
    if (student) {
      const mine = modules.filter((m) => (m.deptId === student.deptId || m.deptId === 'common') && m.level === student.level &&
        (m.specialty === student.specialty || m.specialty === 'جذع مشترك' || m.specialty.startsWith('مسار')));
      const dept = modules.filter((m) => (m.deptId === student.deptId || m.deptId === 'common'));
      pool = mine.length >= 5 ? mine : (dept.length ? dept : modules);
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const qs = [];
    let round = 0;
    while (qs.length < 10 && shuffled.length) {
      for (const m of shuffled) {
        if (qs.length >= 10) break;
        const bank = questionsOf(m);
        if (!bank.length) continue;
        const q = bank[(Math.floor(Math.random() * bank.length) + round) % bank.length];
        if (qs.some((x) => x.id === q.id)) continue;
        qs.push({ ...q, moduleId: m.id, moduleName: m.name });
      }
      round += 1;
      if (round > 5) break;
    }
    if (!qs.length) { alert('لا توجد أسئلة متاحة حالياً.'); return; }
    setSessionMode('quick10');
    setSession(qs); setIdx(0); setAnswers({}); setSeconds(0); setResult(null);
  };

  useEffect(() => {
    if (quickTestKey) startQuick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickTestKey]);

  // «عاودها»: redo quiz with only the questions the student got wrong.
  const startRedo = () => {
    const qs = (redo?.questions || []).map((d) => ({
      id: d.questionId, text: d.text, options: d.options, correctIndex: d.correctIndex,
      explanation: d.explanation, chapter: d.chapter, difficulty: d.difficulty || 'متوسط',
      moduleId: d.moduleId, moduleName: d.moduleName,
    }));
    if (!qs.length) return;
    setSessionMode('redo');
    setSession([...qs].sort(() => Math.random() - 0.5));
    setIdx(0); setAnswers({}); setSeconds(0); setResult(null);
  };
  useEffect(() => {
    if (redo?.key) startRedo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redo?.key]);

  const finish = () => {
    const correct = session.filter((q) => answers[q.id] === q.correctIndex).length;
    const score20 = Math.round((correct / session.length) * 20 * 100) / 100;
    const isQuick = sessionMode === 'quick10';
    const isRedo = sessionMode === 'redo';
    const attempt = {
      id: uid(), studentId: student.id,
      moduleId: isQuick ? 'quicktest' : isRedo ? 'redo' : mod.id,
      moduleName: isQuick ? 'اختبر نفسك — اختبار سريع مختلط'
        : isRedo ? 'إعادة الأسئلة الخاطئة' : mod.name,
      total: session.length, correct, score20, seconds,
      mode: sessionMode || mode, createdAt: new Date().toISOString(),
      // Per-question detail powers «متابعة التقدم» and the redo quiz.
      details: session.map((q) => ({
        questionId: q.id,
        moduleId: q.moduleId || (isQuick || isRedo ? '' : mod.id),
        moduleName: q.moduleName || mod.name,
        text: q.text, options: q.options, correctIndex: q.correctIndex,
        selectedIndex: answers[q.id] === undefined ? null : answers[q.id],
        chapter: q.chapter, difficulty: q.difficulty, explanation: q.explanation,
      })),
    };
    update((d) => { d.attempts.push(attempt); });
    attempt.coinsGained = awardCorrectAnswers(student.username,
      session.map((q) => ({ ...q, moduleId: q.moduleId || mod.id })), answers,
      attempt.moduleName).gained;
    if (supabaseMode && student) {
      supabase.from('attempts').insert({
        student_id: student.id, module_id: attempt.moduleId, module_name: attempt.moduleName,
        total: attempt.total, correct, score20, seconds, mode: attempt.mode,
      }).then(() => {});
    }
    setResult(attempt);
  };

  if (!mod) return <p>لا توجد مقاييس بعد.</p>;
  const myAttempts = db.attempts.filter((a) => a.studentId === (student.id)).slice(-10).reverse();

  return (
    <>
      <h1>الاختبارات</h1>
      {!session && (
        <div className="card reminder-card" style={{ marginBottom: 14 }}>
          <div className="reminder-head">
            <IconTile name="target" tone="green" size={48} />
            <div className="reminder-title">
              <h2 style={{ margin: 0 }}>اختبر نفسك</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                اختبار سريع من 10 أسئلة مختلطة{student ? ' من تخصصك' : ' من مختلف المقاييس'}،
                مع التصحيح الفوري والشرح ونتيجة من 20.
              </p>
            </div>
            <button className="btn" onClick={startQuick}>
              <Icon name="target" size={18} /> ابدأ الآن
            </button>
          </div>
        </div>
      )}
      {!session && (
        <div className="card">
          <label>المقياس</label>
          <select value={modId} onChange={(e) => setModId(e.target.value)}>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.level} • {m.semester} • {m.name} ({m.specialty})</option>)}
          </select>
          <label>نوع الاختبار</label>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="random10">عشوائي — 10 أسئلة</option>
            <option value="random20">عشوائي — 20 سؤالاً</option>
            <option value="random30">عشوائي — 30 سؤالاً</option>
            <option value="full50">شامل — 50 سؤالاً</option>
            <option value="chapter">حسب الدرس / الفصل</option>
            <option value="difficulty">حسب مستوى الصعوبة</option>
          </select>
          {mode === 'chapter' && (
            <><label>الفصل</label>
              <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
                <option value="">اختر الفصل…</option>
                {moduleChapters(mod).map((c) => <option key={c}>{c}</option>)}
              </select></>
          )}
          {mode === 'difficulty' && (
            <><label>الصعوبة</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option>سهل</option><option>متوسط</option><option>صعب</option>
              </select></>
          )}
          <label className="row" style={{ margin: '8px 0' }}>
            <input type="checkbox" style={{ width: 'auto', margin: 0 }} checked={timerOn} onChange={(e) => setTimerOn(e.target.checked)} />
            إظهار مؤقت الاختبار
          </label>
          <button className="btn" onClick={start}>ابدأ الاختبار</button>
        </div>
      )}

      {session && !result && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>السؤال {idx + 1} من {session.length}</b>
            {timerOn && <span className="chip"><Icon name="timer" size={15} /> {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>}
            <span className="chip amber">{session[idx].difficulty}</span>
          </div>
          <div className="progress"><div style={{ width: `${((idx + 1) / session.length) * 100}%` }} /></div>
          <p className="muted">{session[idx].moduleName ? `${session[idx].moduleName} • ` : ''}{session[idx].chapter}</p>
          <h3>{session[idx].text}</h3>
          {session[idx].options.map((o, i) => (
            <button key={i} className={`option ${answers[session[idx].id] === i ? 'selected' : ''}`}
              onClick={() => setAnswers({ ...answers, [session[idx].id]: i })}>{o}</button>
          ))}
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
            <button className="btn secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>السابق</button>
            {idx < session.length - 1
              ? <button className="btn" onClick={() => setIdx(idx + 1)}>التالي</button>
              : <button className="btn" onClick={() => {
                  const unanswered = session.filter((q) => answers[q.id] === undefined).length;
                  if (unanswered && !confirm(`لديك ${unanswered} سؤالاً دون إجابة. إنهاء الاختبار الآن؟`)) return;
                  finish();
                }}>إنهاء وتصحيح</button>}
          </div>
        </div>
      )}

      {result && (
        <>
          <div className="card stat">
            <b>{result.score20} / 20</b>
            <p className="muted">أجبت صحيحاً عن {result.correct} من {result.total} سؤالاً في {Math.floor(result.seconds / 60)} دقيقة و{result.seconds % 60} ثانية. حُفظت نتيجتك في حسابك.{result.coinsGained ? ` وحصلت على +${result.coinsGained} عملة.` : ''}</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={() => { setSession(null); setResult(null); setSessionMode(''); }}>اختبار جديد</button>
              <button className="btn secondary" onClick={async () => {
                const text = resultShareText(student, result);
                try {
                  if (navigator.share) await navigator.share({ title: 'نتيجتي في SEGC', text });
                  else { await navigator.clipboard.writeText(text); setNotice('نُسخت نتيجتك، الصقها أين تشاء.'); }
                } catch { /* cancelled */ }
              }}><Icon name="share" size={17} /> شارك نتيجتك</button>
              <button className="btn ghost" onClick={() => {
                const w = window.open('', '_blank'); if (!w) return;
                w.document.write(`<html dir="rtl" lang="ar"><head><title>بطاقة نتيجتي — SEGC</title><style>body{font-family:Tahoma,sans-serif;text-align:center;padding:48px;color:#12233f}.card{border:3px solid #0b53c4;border-radius:24px;padding:40px;max-width:520px;margin:auto}h1{color:#0b53c4}.score{font-size:64px;font-weight:800;color:#0b53c4}</style></head><body><div class="card"><h1>SEGC</h1><p>${student.name} (@${student.username})</p><p>${result.moduleName}</p><div class="score">${result.score20} / 20</div><p>${result.correct} إجابة صحيحة من ${result.total}</p><p>https://is.gd/segcomarapp</p></div><script>window.print()<\/script></body></html>`);
                w.document.close();
              }}><Icon name="printer" size={17} /> بطاقة النتيجة</button>
              <button className="btn secondary" onClick={startQuick}><Icon name="target" size={18} /> اختبر نفسك مرة أخرى</button>
            </div>
          </div>
          <h2>مراجعة الإجابات والشرح</h2>
          {session.map((q, i) => (
            <div className="card" key={q.id} style={{ marginBottom: 10 }}>
              <span className={`chip ${answers[q.id] === q.correctIndex ? 'green' : ''}`}>
                {answers[q.id] === q.correctIndex ? <><Icon name="check-circle" size={15} /> صحيحة</> : <><Icon name="x-circle" size={15} /> خاطئة</>}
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

      {!!myAttempts.length && !session && (
        <>
          <h2>نتائجي الأخيرة</h2>
          <div className="card"><table>
            <thead><tr><th>المقياس</th><th>النتيجة</th><th>الصحيح</th><th>التاريخ</th></tr></thead>
            <tbody>{myAttempts.map((a) => (
              <tr key={a.id}><td>{a.moduleName}</td><td><b>{a.score20}/20</b></td><td>{a.correct}/{a.total}</td>
                <td>{new Date(a.createdAt).toLocaleDateString('ar-DZ')}</td></tr>
            ))}</tbody>
          </table></div>
        </>
      )}
    </>
  );
}

function Library({ db, update, student, setNotice }) {
  const [deptId, setDeptId] = useState('econ');
  const [q, setQ] = useState('');
  const [form, setForm] = useState({ title: '', author: '', year: '', publisher: '', language: 'العربية', description: '', link: '' });
  const books = [...BOOKS_SEED, ...db.books].filter((b) => b.deptId === deptId && (!q || b.title.includes(q) || b.author.includes(q)));
  const saveBook = (b) => {
    update((d) => {
      if (!d.saves.some((s) => s.studentId === (student.id) && s.itemId === b.id)) {
        d.saves.push({ id: uid(), studentId: student.id, itemType: 'book', itemId: b.id, title: b.title });
      }
    });
    setNotice('حُفظ الكتاب في مكتبتك الشخصية.');
  };
  return (
    <>
      <h1>المكتبة الجامعية SEGC</h1>
      <div className="tabs">
        {BRANCH_DEPARTMENTS.map((d) => (
          <button key={d.id} className={`tab ${deptId === d.id ? 'active' : ''}`} onClick={() => setDeptId(d.id)}>
            <Icon name={d.icon} size={19} variant="duotone" /> مكتبة {d.name}
          </button>
        ))}
      </div>
      <input placeholder="ابحث عن كتاب أو مؤلف…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid">
        {books.map((b) => (
          <div className="card" key={b.id}>
            <h3 className="icon-title"><IconTile name="book-open" tone="gold" size={40} /> {b.title}</h3>
            <p className="muted">
              المؤلف: {b.author}{b.year ? ` • ${b.year}` : ''}{b.publisher ? ` • ${b.publisher}` : ''}<br />
              اللغة: {b.language || '—'} • {deptName(b.deptId)}<br />{b.description}
            </p>
            <div className="row">
              <button className="btn secondary small" onClick={() => saveBook(b)}>حفظ في مكتبتي</button>
              {b.link && <a className="btn ghost small" href={b.link} target="_blank" rel="noreferrer">رابط الوصول / التحميل</a>}
            </div>
          </div>
        ))}
      </div>
      <div className="notice">احترم حقوق النشر: لا تنشر إلا الكتب المفتوحة أو المرخصة أو التي تملك حق توزيعها. المراجع المدمجة تعرض العنوان والمؤلف فقط دون روابط تحميل.</div>
      <div className="card">
        <h3>إضافة كتاب أو مرجع</h3>
        {['title', 'author', 'year', 'publisher', 'language', 'description', 'link'].map((k) => (
          <React.Fragment key={k}>
            <label>{{ title: 'اسم الكتاب', author: 'المؤلف', year: 'سنة النشر', publisher: 'دار النشر', language: 'اللغة', description: 'وصف الكتاب', link: 'رابط الوصول أو التحميل (اختياري)' }[k]}</label>
            <input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </React.Fragment>
        ))}
        <button className="btn" onClick={() => {
          if (!form.title || !form.author) { alert('أدخل اسم الكتاب والمؤلف على الأقل.'); return; }
          update((d) => { d.books.push({ id: uid(), deptId, ...form }); });
          setForm({ title: '', author: '', year: '', publisher: '', language: 'العربية', description: '', link: '' });
          setNotice('أُضيف الكتاب إلى المكتبة.');
        }}>إضافة الكتاب</button>
      </div>
    </>
  );
}

function MyLibrary({ db, update, student, go }) {
  const sid = student.id;
  const saves = db.saves.filter((s) => s.studentId === sid);
  const myPosts = db.posts.filter((p) => p.authorId === student.id);
  const myFiles = db.files.filter((f) => f.publisherId === student.id);
  const myShared = (db.sharedItems || []).filter((i) => i.publisherId === student.id);
  const attempts = db.attempts.filter((a) => a.studentId === sid);
  const avg = attempts.length ? (attempts.reduce((a, x) => a + x.score20, 0) / attempts.length).toFixed(2) : '—';
  const best = attempts.length ? Math.max(...attempts.map((a) => a.score20)) : '—';
  const mySummaries = loadSummaries();
  return (
    <>
      <h1>مكتبتي ولوحة تحكمي</h1>
      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card stat"><b>{attempts.length}</b>اختباراً منجزاً</div>
        <div className="card stat"><b>{avg}</b>المعدل من 20</div>
        <div className="card stat"><b>{best}</b>أفضل نتيجة</div>
        <div className="card stat"><b>{saves.length}</b>عنصراً محفوظاً</div>
      </div>
      <h2>المحفوظات (كتب، ملفات، منشورات)</h2>
      <div className="grid">
        {saves.map((s) => (
          <div className="card" key={s.id}>
            <span className="chip">{s.itemType === 'book' ? 'كتاب' : s.itemType === 'file' ? 'ملف' : s.itemType === 'shared' ? 'مشاركة طالب' : 'منشور'}</span>
            <h3>{s.title}</h3>
            <button className="btn danger small" onClick={() => update((d) => { d.saves = d.saves.filter((x) => x.id !== s.id); })}>إزالة من مكتبتي</button>
          </div>
        ))}
      </div>
      {!saves.length && <p className="muted">لا محفوظات بعد. احفظ كتباً من المكتبة الجامعية وملفات من المقاييس.</p>}
      <h2>ملخصاتي ({mySummaries.length})</h2>
      <div className="grid">
        {mySummaries.slice(0, 6).map((s) => (
          <div className="card" key={s.id}>
            <span className="chip">{s.folder}</span>{s.pinned && <span className="chip green">مثبّت</span>}
            <h3>{s.title}</h3>
            {s.moduleName && <p className="muted">{s.moduleName}</p>}
          </div>
        ))}
      </div>
      {!mySummaries.length && <p className="muted">لا ملخصات بعد. أنشئ أول ملخص من قسم تنظيم الملخصات.</p>}
      <p><button className="btn small" onClick={() => go('summaries')}>فتح تنظيم الملخصات</button></p>
      <h2>مشاركاتي للطلبة ({myShared.length})</h2>
      <div className="grid">
        {myShared.map((i) => <div className="card" key={i.id}><span className="chip">{i.kind}</span><h3>{i.title}</h3><p className="muted">{i.moduleName}</p></div>)}
      </div>
      <p><button className="btn small" onClick={() => go('shared')}>فتح ملفات ودروس الطلبة</button></p>
      <h2>ملفاتي المنشورة ({myFiles.length})</h2>
      <FileList files={myFiles} db={db} update={update} student={student} />
      <h2>منشوراتي ({myPosts.length})</h2>
      <div className="grid">
        {myPosts.map((p) => <div className="card" key={p.id}><span className="chip">{p.kind}</span><h3>{p.title}</h3><p className="muted">{p.body}</p></div>)}
      </div>
    </>
  );
}

function AiAssistant({ db, update, modules, setNotice, embedded }) {
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [out, setOut] = useState('');
  const [cards, setCards] = useState([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [genQcm, setGenQcm] = useState([]);
  const [modId, setModId] = useState(modules[0]?.id || '');
  const [busy, setBusy] = useState(false);
  const settings = db.settings || {};

  const runExternal = async (prompt, localFn) => {
    if (settings.aiEndpoint && settings.aiKey) {
      setBusy(true);
      try { const r = await AI.externalAi(settings, prompt); if (r) { setOut(r); setBusy(false); return; } }
      catch (e) { setOut(`تعذر الاتصال بخدمة الذكاء الاصطناعي الخارجية (${e.message}). هذه نتيجة المساعد المحلي:\n\n` + localFn()); setBusy(false); return; }
      setBusy(false);
    }
    setOut(localFn());
  };

  return (
    <>
      {!embedded && <h1>مساعد الذكاء الاصطناعي</h1>}
      <div className="card">
        <p className="muted">
          يلخّص المحاضرات، يشرح الدروس والمصطلحات، يحل التمارين خطوة بخطوة، ينشئ بطاقات مراجعة وأسئلة QCM من نصك.
          يعمل محلياً على جهازك دون أي مفتاح؛ ويمكن ربط خدمة ذكاء اصطناعي خارجية من الإعدادات أسفل الصفحة.
          عند تلخيص ملف، الصق نصه هنا (أو استخرج نص PDF والصقه) وستبنى الإجابة على محتواه دون اختلاق مراجع.
        </p>
        <label>نص المحاضرة / الدرس / التمرين</label>
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="الصق نص المحاضرة أو التمرين هنا…" />
        <div className="row">
          <button className="btn small" disabled={busy} onClick={() => runExternal(`لخّص هذا النص الجامعي في نقاط واضحة:\n${text}`, () => AI.summarize(text))}>تلخيص</button>
          <button className="btn secondary small" onClick={() => setOut(AI.keyPoints(text))}>أهم المعلومات</button>
          <button className="btn secondary small" disabled={busy} onClick={() => runExternal(`حل هذا التمرين خطوة بخطوة مع الشرح:\n${text}`, () => AI.solveExercise(text))}>حل تمرين خطوة بخطوة</button>
          <button className="btn secondary small" onClick={() => { setCards(AI.flashcards(text)); setCardIdx(0); setFlipped(false); }}>بطاقات مراجعة</button>
          <button className="btn secondary small" onClick={() => setGenQcm(AI.generateQcmFromText(text))}>إنشاء أسئلة QCM من النص</button>
        </div>
        <div style={{ height: 12 }} />
        <label>شرح مصطلح</label>
        <div className="row">
          <input style={{ flex: 1, margin: 0 }} value={term} onChange={(e) => setTerm(e.target.value)} placeholder="مثال: التضخم، التسويق، الميزانية…" />
          <button className="btn small" disabled={busy} onClick={() => runExternal(`اشرح مصطلح «${term}» لطالب جامعي جزائري مع مثال.`, () => AI.explainTerm(term))}>اشرح</button>
        </div>
        {busy && <p className="muted">جارٍ التفكير…</p>}
        {out && <div className="card" style={{ marginTop: 14, background: 'var(--blue-soft)' }}><pre className="wrap">{out}</pre></div>}
        {!!cards.length && (
          <div style={{ marginTop: 14 }}>
            <div className="card flashcard" onClick={() => setFlipped(!flipped)}>
              {flipped ? <b>{cards[cardIdx].back}</b> : cards[cardIdx].front}
            </div>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <button className="btn secondary small" disabled={cardIdx === 0} onClick={() => { setCardIdx(cardIdx - 1); setFlipped(false); }}>السابقة</button>
              <span className="muted">بطاقة {cardIdx + 1} من {cards.length} — اضغط على البطاقة لقلبها</span>
              <button className="btn secondary small" disabled={cardIdx >= cards.length - 1} onClick={() => { setCardIdx(cardIdx + 1); setFlipped(false); }}>التالية</button>
            </div>
          </div>
        )}
        {!!genQcm.length && (
          <div style={{ marginTop: 14 }}>
            <h3>أسئلة مولّدة من نصك ({genQcm.length})</h3>
            {genQcm.map((q, i) => (
              <div className="card" key={i} style={{ marginBottom: 8 }}>
                <b>{i + 1}. {q.text}</b>
                <ol>{q.options.map((o, oi) => <li key={oi} style={oi === q.correctIndex ? { color: 'var(--green)', fontWeight: 700 } : {}}>{o}</li>)}</ol>
                <p className="muted">{q.explanation}</p>
              </div>
            ))}
            <label>حفظ هذه الأسئلة في بنك مقياس</label>
            <div className="row">
              <select style={{ flex: 1, margin: 0 }} value={modId} onChange={(e) => setModId(e.target.value)}>
                {modules.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
              </select>
              <button className="btn small" onClick={() => {
                update((d) => {
                  genQcm.forEach((q) => d.customQuestions.push({ id: uid(), moduleId: modId, number: 'AI', ...q }));
                });
                setNotice('حُفظت الأسئلة المولّدة في بنك المقياس.');
              }}>حفظ في بنك الأسئلة</button>
            </div>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h3>ربط خدمة ذكاء اصطناعي خارجية (اختياري)</h3>
        <p className="muted">اتركها فارغة ليعمل المساعد المحلي. عند الربط، استخدم وسيطاً خادمياً (server proxy) ولا تضع مفتاحاً سرياً في موقع عام — انظر README.</p>
        <label>رابط الخدمة (OpenAI-compatible chat completions)</label>
        <input value={settings.aiEndpoint || ''} placeholder="https://…/v1/chat/completions"
          onChange={(e) => update((d) => { d.settings = { ...d.settings, aiEndpoint: e.target.value }; })} />
        <label>المفتاح</label>
        <input type="password" value={settings.aiKey || ''}
          onChange={(e) => update((d) => { d.settings = { ...d.settings, aiKey: e.target.value }; })} />
        <label>النموذج</label>
        <input value={settings.aiModel || ''} placeholder="gpt-4o-mini"
          onChange={(e) => update((d) => { d.settings = { ...d.settings, aiModel: e.target.value }; })} />
      </div>
    </>
  );
}

function Account({ db, update, student, universities, specialtiesOf, setNotice, shared, summariesCount, postsData, go, accent, setAccent, lang }) {
  const myPoints = computeMyPoints(db, student, shared, summariesCount || 0, postsData);
  const [form, setForm] = useState({
    name: student.name || '', university: student.university || universities[0],
    level: student.level || '1L', deptId: student.deptId || 'econ',
    specialty: student.specialty || 'جذع مشترك',
  });
  const set = (k, v) => setForm({ ...form, [k]: v });
  const attempts = db.attempts.filter((a) => a.studentId === student.id);
  const avg = attempts.length ? (attempts.reduce((a, x) => a + x.score20, 0) / attempts.length).toFixed(2) : '—';
  return (
    <>
      <h1>حسابي</h1>
      <div className="notice">
        حسابك هو حساب <b>SEGC</b> باسم المستخدم فقط، دون كلمة سر ودون بريد إلكتروني. احفظ اسمك الخاص: به تدخل من أي جهاز.
        {supabaseMode
          ? ' الحساب والمشاركات محفوظة سحابياً عبر Supabase وتظهر لبقية الطلبة.'
          : ' الوضع الحالي محلي: الحساب والمشاركات على هذا الجهاز حتى يتم ربط Supabase، وعندها تتشارك بين كل الطلبة والأجهزة.'}
      </div>
      <div className="card">
        <div className="row">
          <span className="avatar" style={{ width: 64, height: 64, fontSize: 26 }}>{(student.name || student.username || '؟').slice(0, 1)}</span>
          <div><h3 style={{ margin: 0 }}>{student.name} <EquippedBadge username={student.username} /></h3>
            <p className="muted"><span dir="ltr">@{student.username}</span><br />
              {student.university} • {levelName(student.level)} • {deptName(student.deptId)} • {student.specialty}</p></div>
        </div>
        <div className="grid" style={{ marginTop: 12 }}>
          <div className="card stat"><b>{attempts.length}</b>اختباراً</div>
          <div className="card stat"><b>{avg}</b>المعدل /20</div>
          <div className="card stat"><b>{(db.sharedItems || []).filter((i) => i.publisherId === student.id).length + db.files.filter((f) => f.publisherId === student.id).length}</b>ملفاً ودرساً منشوراً</div>
          <div className="card stat"><b>{db.posts.filter((p) => p.authorId === student.id).length}</b>منشوراً</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h3 className="icon-title"><IconTile name="coins" tone="gold" size={40} /> عملاتي ونقاطي وأوسمتي</h3>
        <div className="grid">
          <div className="card stat"><IconTile name="coins" tone="gold" size={40} /><b>{coinBalance(student.username)}</b>عملة</div>
          <div className="card stat"><b>{myPoints.total}</b>نقطة</div>
          <div className="card stat"><b>{myPoints.stats.shares}</b>مشاركة</div>
          <div className="card stat"><b>{myPoints.badges.filter((b) => b.earned).length}/{myPoints.badges.length}</b>وساماً</div>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          {myPoints.badges.filter((b) => b.earned).map((b) => (
            <span key={b.id} className="chip amber"><Icon name={b.icon} size={14} /> {b.label}</span>
          ))}
          {!myPoints.badges.some((b) => b.earned) && (
            <span className="muted">انشر أول ملف أو درس لتحصل على وسام «أول مشاركة».</span>
          )}
        </div>
        <p className="muted">العملات كلها مع بعض: نشر +10، تعليق +1، إعجاب +2، إجابة صحيحة +5. عندما تصل عملاتك إلى ثمن وسام، اشترِه ليظهر بجانب حسابك.</p>
        <button className="btn secondary small" style={{ marginTop: 10 }} onClick={() => go('leaderboard')}>
          لوحة المتصدرين ومتجر الأوسمة
        </button>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h3 className="icon-title"><IconTile name="sparkles" tone="violet" size={40} /> لون التطبيق</h3>
        <p className="muted">اختر لونك المفضل، يتغير التطبيق كاملاً فوراً ويُحفظ لحسابك، ويعمل مع الوضع النهاري والليلي.</p>
        <AccentPicker accent={accent} setAccent={setAccent} lang={lang} />
      </div>
      <div className="section-head"><h2>آخر نشاطي</h2></div>
      <RecentActivity db={db} student={student} shared={shared} summaries={loadSummaries()} go={go} limit={8} />
      <div className="card" style={{ marginTop: 14 }}>
        <h3>تعديل الملف الدراسي</h3>
        <label>اسم المستخدم (لا يتغير)</label>
        <input dir="ltr" value={student.username} disabled />
        <label>الاسم الكامل</label>
        <input value={form.name} onChange={(e) => set('name', e.target.value)} />
        <label>الجامعة</label>
        <select value={form.university} onChange={(e) => set('university', e.target.value)}>
          {universities.map((u) => { const f = findUniversity(u); return <option key={u} value={u}>{f ? `${f.wilayaCode} ${f.wilaya} — ${u}` : u}</option>; })}
        </select>
        <label>المستوى</label>
        <select value={form.level} onChange={(e) => set('level', e.target.value)}>
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.name}</option>)}
        </select>
        <label>القسم</label>
        <select value={form.deptId} onChange={(e) => setForm((f) => ({ ...f, deptId: e.target.value, specialty: 'جذع مشترك' }))}>
          {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <label>التخصص</label>
        <select value={form.specialty} onChange={(e) => set('specialty', e.target.value)}>
          {specialtiesOf(form.deptId).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn" onClick={async () => {
          update((d) => {
            const x = d.students.find((y) => y.id === student.id);
            Object.assign(x, { name: form.name, university: form.university, level: form.level, deptId: form.deptId, specialty: form.specialty });
          });
          if (supabaseMode) {
            await supabase.from('profiles').update({
              name: form.name, university: form.university, level: form.level,
              dept_id: form.deptId, specialty: form.specialty,
            }).eq('id', student.id);
          }
          setNotice('حُفظ ملفك الدراسي.');
        }}>حفظ الملف</button>
      </div>
    </>
  );
}

function Admin({ db, update, student, modules, universities, specialtiesOf, questionsOf, setNotice }) {
  const [tab, setTab] = useState('overview');
  const [uniName, setUniName] = useState('');
  const [specForm, setSpecForm] = useState({ deptId: 'econ', name: '' });
  const [modForm, setModForm] = useState({ name: '', level: '1L', semester: 'S1', deptId: 'econ', specialty: 'جذع مشترك', type: 'أساسي' });
  const [lessonForm, setLessonForm] = useState({ moduleId: modules[0]?.id || '', title: '', summary: '' });
  const [qForm, setQForm] = useState({ moduleId: modules[0]?.id || '', text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '', chapter: '', difficulty: 'متوسط' });
  const [importModId, setImportModId] = useState(modules[0]?.id || '');
  const importRef = useRef(null);

  if (supabaseMode && student?.role !== 'admin') {
    return <div className="notice">لوحة الإدارة متاحة للمديرين فقط في الوضع السحابي. اجعل دور حسابك admin من جدول profiles في Supabase (انظر README).</div>;
  }

  const importQuestions = async () => {
    const file = importRef.current?.files?.[0];
    if (!file) { alert('اختر ملف Excel أو CSV أولاً.'); return; }
    let rows = [];
    if (/\.csv$/i.test(file.name)) {
      const text = await file.text();
      rows = text.split(/\r?\n/).filter(Boolean).map((line) => line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, '')));
    } else {
      rows = await readXlsxFile(file);
    }
    // Expected columns: question, option1..option4, correct (1-4), explanation, chapter, difficulty
    const data = rows.filter((r) => r[0] && !/^(question|السؤال)$/i.test(String(r[0]).trim()));
    let added = 0;
    update((d) => {
      data.forEach((r) => {
        const options = [r[1], r[2], r[3], r[4]].map((x) => String(x ?? ''));
        if (!r[0] || options.some((o) => !o)) return;
        const correct = Math.min(4, Math.max(1, parseInt(r[5], 10) || 1)) - 1;
        d.customQuestions.push({
          id: uid(), moduleId: importModId, number: 'IMP', text: String(r[0]), options,
          correctIndex: correct, explanation: String(r[6] || ''), chapter: String(r[7] || 'مستورد'),
          difficulty: ['سهل', 'متوسط', 'صعب'].includes(r[8]) ? r[8] : 'متوسط',
        });
        added++;
      });
    });
    setNotice(`استُوردت ${added} أسئلة بنجاح إلى بنك المقياس المختار.`);
  };

  const tabs = [
    ['overview', 'نظرة عامة'], ['students', 'الطلبة'], ['catalog', 'الجامعات والتخصصات والمقاييس'],
    ['lessons', 'الدروس'], ['questions', 'الأسئلة والاستيراد'], ['content', 'الكتب والملفات والمنشورات والبلاغات'],
  ];
  return (
    <>
      <h1>لوحة تحكم الإدارة</h1>
      <div className="notice">
        {supabaseMode
          ? 'الوضع السحابي (Supabase): الحسابات والنتائج والمنشورات والملفات تُحفظ سحابياً.'
          : 'الوضع المحلي: كل البيانات على هذا الجهاز فقط. اربط Supabase (README) ليشارك جميع الطلبة نفس قاعدة البيانات.'}
      </div>
      <div className="tabs">
        {tabs.map(([id, label]) => <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {tab === 'overview' && (
        <div className="grid">
          <div className="card stat"><b>{db.students.length}</b>طالباً مسجلاً</div>
          <div className="card stat"><b>{modules.length}</b>مقياساً</div>
          <div className="card stat"><b>{modules.length * 50 + db.customQuestions.length}</b>سؤالاً تقريباً</div>
          <div className="card stat"><b>{db.attempts.length}</b>اختباراً منجزاً</div>
          <div className="card stat"><b>{db.posts.length}</b>منشوراً</div>
          <div className="card stat"><b>{db.files.length}</b>ملفاً</div>
          <div className="card stat"><b>{(db.sharedItems || []).length}</b>مشاركة طالب</div>
          <div className="card stat"><b>{BOOKS_SEED.length + db.books.length}</b>كتاباً ومرجعاً</div>
          <div className="card stat"><b>{db.reports.filter((r) => r.status === 'جديد').length + (db.sharedReports || []).filter((r) => r.status === 'جديد').length}</b>بلاغاً جديداً</div>
        </div>
      )}

      {tab === 'students' && (
        <div className="card"><table>
          <thead><tr><th>الطالب</th><th>اسم المستخدم</th><th>المستوى والتخصص</th><th>الاختبارات</th><th>المعدل</th><th>الحالة</th><th>إجراءات</th></tr></thead>
          <tbody>
            {db.students.map((s) => {
              const at = db.attempts.filter((a) => a.studentId === s.id);
              const avg = at.length ? (at.reduce((a, x) => a + x.score20, 0) / at.length).toFixed(2) : '—';
              return (
                <tr key={s.id}>
                  <td>{s.name}</td><td dir="ltr">@{s.username}</td><td>{s.level} • {s.specialty}</td>
                  <td>{at.length}</td><td>{avg}</td><td>{s.active ? 'مفعّل' : 'موقوف'}</td>
                  <td><div className="row">
                    <button className="btn secondary small" onClick={() => update((d) => {
                      const x = d.students.find((y) => y.id === s.id); x.active = !x.active;
                    })}>{s.active ? 'إيقاف' : 'تفعيل'}</button>
                    <button className="btn danger small" onClick={() => {
                      if (!confirm(`حذف حساب ${s.name} نهائياً؟`)) return;
                      update((d) => { d.students = d.students.filter((y) => y.id !== s.id); });
                    }}>حذف</button>
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>{!db.students.length && <p className="muted">لا طلبة مسجلين بعد على هذا الجهاز.</p>}</div>
      )}

      {tab === 'catalog' && (
        <>
          <div className="card">
            <h3>إضافة جامعة</h3>
            <div className="row">
              <input style={{ flex: 1, margin: 0 }} value={uniName} onChange={(e) => setUniName(e.target.value)} placeholder="اسم الجامعة والكلية" />
              <button className="btn small" onClick={() => {
                if (!uniName.trim()) return;
                update((d) => { d.customUniversities.push(uniName.trim()); });
                setUniName(''); setNotice('أُضيفت الجامعة. اضبط برنامجها بإضافة مقاييسها أدناه.');
              }}>إضافة جامعة</button>
            </div>
            <p className="muted">الجامعات الحالية: {universities.join(' • ')}</p>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>إضافة تخصص</h3>
            <label>القسم</label>
            <select value={specForm.deptId} onChange={(e) => setSpecForm({ ...specForm, deptId: e.target.value })}>
              {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <label>اسم التخصص</label>
            <input value={specForm.name} onChange={(e) => setSpecForm({ ...specForm, name: e.target.value })} />
            <button className="btn small" onClick={() => {
              if (!specForm.name.trim()) return;
              update((d) => { d.customSpecialties.push({ id: uid(), ...specForm }); });
              setSpecForm({ ...specForm, name: '' }); setNotice('أُضيف التخصص.');
            }}>إضافة تخصص</button>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>إضافة مقياس</h3>
            <label>اسم المقياس</label>
            <input value={modForm.name} onChange={(e) => setModForm({ ...modForm, name: e.target.value })} />
            <div className="filters">
              <select value={modForm.level} onChange={(e) => setModForm({ ...modForm, level: e.target.value })}>
                {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.id}</option>)}
              </select>
              <select value={modForm.semester} onChange={(e) => setModForm({ ...modForm, semester: e.target.value })}>
                {['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={modForm.deptId} onChange={(e) => setModForm({ ...modForm, deptId: e.target.value, specialty: 'جذع مشترك' })}>
                {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={modForm.specialty} onChange={(e) => setModForm({ ...modForm, specialty: e.target.value })}>
                {specialtiesOf(modForm.deptId).map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={modForm.type} onChange={(e) => setModForm({ ...modForm, type: e.target.value })}>
                {['أساسي', 'تخصصي', 'أفقي', 'منهجي', 'اختياري'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <button className="btn small" onClick={() => {
              if (!modForm.name.trim()) return;
              update((d) => { d.customModules.push({ id: uid(), university: universities[0], ...modForm }); });
              setModForm({ ...modForm, name: '' });
              setNotice('أُضيف المقياس مع بنك أسئلة مولّد من 50 سؤالاً.');
            }}>إضافة مقياس</button>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>حذف مقياس من الكتالوج</h3>
            <p className="muted">يعرض أول 30 مقياساً؛ لحذف مقياس آخر ابحث عنه في صفحة المقاييس ودوّن اسمه ثم احذفه من قاعدة البيانات.</p>
            <table><tbody>
              {modules.slice(0, 30).map((m) => (
                <tr key={m.id}><td>{m.name} ({m.level} {m.semester} • {m.specialty})</td>
                  <td><button className="btn danger small" onClick={() => {
                    if (!confirm(`حذف مقياس ${m.name}؟`)) return;
                    update((d) => {
                      if (m.seeded) d.deletedModuleIds.push(m.id);
                      else d.customModules = d.customModules.filter((x) => x.id !== m.id);
                    });
                  }}>حذف</button></td></tr>
              ))}
            </tbody></table>
          </div>
        </>
      )}

      {tab === 'lessons' && (
        <div className="card">
          <h3>إضافة درس إلى مقياس</h3>
          <label>المقياس</label>
          <select value={lessonForm.moduleId} onChange={(e) => setLessonForm({ ...lessonForm, moduleId: e.target.value })}>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
          </select>
          <label>عنوان الدرس</label>
          <input value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} />
          <label>محتوى الدرس / ملخصه</label>
          <textarea rows={5} value={lessonForm.summary} onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })} />
          <button className="btn small" onClick={() => {
            if (!lessonForm.title.trim()) return;
            update((d) => { d.customLessons.push({ id: uid(), concepts: [], ...lessonForm }); });
            setLessonForm({ ...lessonForm, title: '', summary: '' });
            setNotice('أُضيف الدرس إلى المقياس.');
          }}>إضافة درس</button>
          <h3>الدروس المضافة يدوياً ({db.customLessons.length})</h3>
          {db.customLessons.map((l) => (
            <div className="row" key={l.id} style={{ justifyContent: 'space-between' }}>
              <span>{l.title}</span>
              <button className="btn danger small" onClick={() => update((d) => { d.customLessons = d.customLessons.filter((x) => x.id !== l.id); })}>حذف</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'questions' && (
        <>
          <div className="card">
            <h3>إضافة سؤال يدوياً</h3>
            <label>المقياس</label>
            <select value={qForm.moduleId} onChange={(e) => setQForm({ ...qForm, moduleId: e.target.value })}>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
            </select>
            <label>السؤال</label>
            <input value={qForm.text} onChange={(e) => setQForm({ ...qForm, text: e.target.value })} />
            {qForm.options.map((o, i) => (
              <React.Fragment key={i}>
                <label>الخيار {i + 1}{qForm.correctIndex === i ? ' (الصحيح)' : ''}</label>
                <div className="row">
                  <input style={{ flex: 1, margin: 0 }} value={o}
                    onChange={(e) => { const options = [...qForm.options]; options[i] = e.target.value; setQForm({ ...qForm, options }); }} />
                  <button className="btn secondary small" onClick={() => setQForm({ ...qForm, correctIndex: i })}>هذا هو الصحيح</button>
                </div>
              </React.Fragment>
            ))}
            <label>شرح الإجابة</label>
            <input value={qForm.explanation} onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })} />
            <label>الفصل / الدرس</label>
            <input value={qForm.chapter} onChange={(e) => setQForm({ ...qForm, chapter: e.target.value })} />
            <label>الصعوبة</label>
            <select value={qForm.difficulty} onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}>
              <option>سهل</option><option>متوسط</option><option>صعب</option>
            </select>
            <button className="btn small" onClick={() => {
              if (!qForm.text.trim() || qForm.options.some((o) => !o.trim())) { alert('أدخل السؤال والخيارات الأربعة.'); return; }
              update((d) => { d.customQuestions.push({ id: uid(), number: 'يدوي', ...qForm }); });
              setQForm({ ...qForm, text: '', options: ['', '', '', ''], explanation: '' });
              setNotice('أُضيف السؤال إلى بنك المقياس.');
            }}>إضافة سؤال</button>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>استيراد الأسئلة من Excel / CSV</h3>
            <p className="muted">
              الأعمدة بالترتيب: السؤال، الخيار 1، الخيار 2، الخيار 3، الخيار 4، رقم الإجابة الصحيحة (1-4)، الشرح، الفصل، الصعوبة (سهل/متوسط/صعب).
              يمكن توسيع بنك كل مقياس إلى مئات وآلاف الأسئلة بهذه الطريقة.
            </p>
            <label>المقياس المستهدف</label>
            <select value={importModId} onChange={(e) => setImportModId(e.target.value)}>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.level} {m.semester})</option>)}
            </select>
            <input type="file" ref={importRef} accept=".xlsx,.csv" />
            <button className="btn small" onClick={importQuestions}>استيراد الأسئلة</button>
            <p className="muted">الأسئلة المضافة يدوياً أو بالاستيراد: {db.customQuestions.length}</p>
            {db.customQuestions.slice(-10).reverse().map((q) => (
              <div className="row" key={q.id} style={{ justifyContent: 'space-between' }}>
                <span>{q.text}</span>
                <button className="btn danger small" onClick={() => update((d) => { d.customQuestions = d.customQuestions.filter((x) => x.id !== q.id); })}>حذف</button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'content' && (
        <>
          <div className="card">
            <h3>البلاغات ({db.reports.length})</h3>
            {db.reports.map((r) => (
              <div className="row" key={r.id} style={{ justifyContent: 'space-between' }}>
                <span className="icon-title"><Icon name="flag" size={16} /> {r.title} — بلّغ عنه {r.by} ({r.status})</span>
                <span className="row">
                  <button className="btn secondary small" onClick={() => update((d) => {
                    const x = d.reports.find((y) => y.id === r.id); x.status = 'تمت المراجعة';
                  })}>تمت المراجعة</button>
                  <button className="btn danger small" onClick={() => update((d) => {
                    d.posts = d.posts.filter((p) => p.id !== r.postId);
                    d.reports = d.reports.filter((y) => y.id !== r.id);
                  })}>حذف المنشور</button>
                </span>
              </div>
            ))}
            {!db.reports.length && <p className="muted">لا بلاغات.</p>}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>المنشورات ({db.posts.length})</h3>
            {db.posts.map((p) => (
              <div className="row" key={p.id} style={{ justifyContent: 'space-between' }}>
                <span>{p.title} — {p.author}</span>
                <button className="btn danger small" onClick={() => update((d) => { d.posts = d.posts.filter((x) => x.id !== p.id); })}>حذف</button>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>الملفات ({db.files.length})</h3>
            {db.files.map((f) => (
              <div className="row" key={f.id} style={{ justifyContent: 'space-between' }}>
                <span>{f.title} — {f.publisher}</span>
                <button className="btn danger small" onClick={() => update((d) => { d.files = d.files.filter((x) => x.id !== f.id); })}>حذف</button>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>مشاركات الطلبة — ملفات ودروس ({(db.sharedItems || []).length})</h3>
            {(db.sharedItems || []).map((i) => (
              <div className="row" key={i.id} style={{ justifyContent: 'space-between' }}>
                <span>{i.title} — {i.publisher} <span dir="ltr">@{i.publisherUsername}</span></span>
                <button className="btn danger small" onClick={() => update((d) => { d.sharedItems = d.sharedItems.filter((x) => x.id !== i.id); })}>حذف</button>
              </div>
            ))}
            {(db.sharedReports || []).map((r) => (
              <div className="row" key={r.id} style={{ justifyContent: 'space-between' }}>
                <span className="icon-title"><Icon name="flag" size={16} /> بلاغ مشاركة: {r.title} — {r.by} ({r.status})</span>
                <button className="btn secondary small" onClick={() => update((d) => {
                  const x = d.sharedReports.find((y) => y.id === r.id); x.status = 'تمت المراجعة';
                })}>تمت المراجعة</button>
              </div>
            ))}
            {supabaseMode && <p className="muted">في الوضع السحابي تُحذف مشاركات الطلبة من قسم «ملفات ودروس الطلبة» نفسه (زر حذف يظهر للمدير)، وتُدار البلاغات من جدول shared_reports.</p>}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>الكتب المضافة ({db.books.length})</h3>
            {db.books.map((b) => (
              <div className="row" key={b.id} style={{ justifyContent: 'space-between' }}>
                <span>{b.title} — {b.author}</span>
                <button className="btn danger small" onClick={() => update((d) => { d.books = d.books.filter((x) => x.id !== b.id); })}>حذف</button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
