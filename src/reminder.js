import { useCallback, useEffect, useRef, useState } from 'react';

// «منبه الدراسة — نوض تقرا»: hourly study reminder notifications.
// Honest platform note: a web/PWA app cannot guarantee an exact hourly
// background alarm like a native alarm clock. Reminders fire while the app
// or browser is active, when the app is reopened after an hour, and via
// Periodic Background Sync on browsers that support it (installed PWA).
export const REMINDER_INTERVAL_MS = 60 * 60 * 1000; // every hour
const ENABLED_KEY = 'segc_reminder_enabled';
const LAST_KEY = 'segc_reminder_last_shown';
const PERIODIC_TAG = 'segc-study-reminder';

const supported = () => typeof window !== 'undefined' && 'Notification' in window;
const permissionNow = () => (supported() ? Notification.permission : 'unsupported');
const readEnabled = () => { try { return localStorage.getItem(ENABLED_KEY) === '1'; } catch { return false; } };
const readLast = () => { try { return Number(localStorage.getItem(LAST_KEY)) || 0; } catch { return 0; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* ignore */ } };

function quickTestUrl() {
  return `${import.meta.env.BASE_URL}?quicktest=1`;
}

async function showStudyNotification() {
  if (!supported() || Notification.permission !== 'granted') return false;
  const base = import.meta.env.BASE_URL;
  const options = {
    body: 'حان وقت المراجعة. افتح SEGC واختبر نفسك في 10 أسئلة سريعة.',
    icon: `${base}icons/icon-192.png`,
    badge: `${base}icons/icon-192.png`,
    tag: 'segc-study-reminder',
    renotify: true,
    dir: 'rtl',
    lang: 'ar',
    data: { url: quickTestUrl() },
    actions: [{ action: 'quicktest', title: 'اختبر نفسك' }],
  };
  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);
      if (reg && reg.showNotification) {
        await reg.showNotification('نوض تقرا', options);
        save(LAST_KEY, String(Date.now()));
        return true;
      }
    }
  } catch { /* fall through to the Notification constructor */ }
  try {
    const n = new Notification('نوض تقرا', options);
    n.onclick = () => { window.focus(); window.location.assign(quickTestUrl()); n.close(); };
    save(LAST_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

async function registerPeriodicSync() {
  try {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    if (reg.periodicSync) {
      await reg.periodicSync.register(PERIODIC_TAG, { minInterval: REMINDER_INTERVAL_MS });
    }
  } catch { /* unsupported / not installed / no permission: timers still apply */ }
}

async function unregisterPeriodicSync() {
  try {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    if (reg.periodicSync) await reg.periodicSync.unregister(PERIODIC_TAG);
  } catch { /* ignore */ }
}

export function useStudyReminder() {
  const [enabled, setEnabled] = useState(readEnabled);
  const [permission, setPermission] = useState(permissionNow);
  const [message, setMessage] = useState('');
  const [lastShown, setLastShown] = useState(readLast);
  const showingRef = useRef(false);

  const fireIfDue = useCallback(async () => {
    if (!readEnabled() || permissionNow() !== 'granted' || showingRef.current) return;
    if (Date.now() - readLast() < REMINDER_INTERVAL_MS) return;
    showingRef.current = true;
    const ok = await showStudyNotification();
    showingRef.current = false;
    if (ok) setLastShown(readLast());
  }, []);

  // Check on load, every minute while active, and whenever the app
  // becomes visible / regains focus (covers reopening after > 1 hour).
  useEffect(() => {
    fireIfDue();
    const iv = setInterval(fireIfDue, 60 * 1000);
    const onVisible = () => { if (document.visibilityState === 'visible') fireIfDue(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', fireIfDue);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', fireIfDue);
    };
  }, [fireIfDue]);

  const requestPermission = async () => {
    if (!supported()) {
      setMessage('الإشعارات غير مدعومة في هذا المتصفح. جرّب فتح التطبيق في Chrome وتثبيته على الهاتف.');
      return 'unsupported';
    }
    let result = Notification.permission;
    if (result === 'default') {
      try { result = await Notification.requestPermission(); } catch { result = Notification.permission; }
    }
    setPermission(result);
    if (result === 'denied') {
      setMessage('الإشعارات محظورة لهذا التطبيق. فعّلها من إعدادات المتصفح أو الهاتف: الإعدادات ← التطبيقات أو إعدادات الموقع ← الإشعارات ← السماح، ثم عاود المحاولة.');
    }
    return result;
  };

  const toggle = async () => {
    if (enabled) {
      setEnabled(false);
      save(ENABLED_KEY, '0');
      unregisterPeriodicSync();
      setMessage('تم إيقاف منبه الدراسة. تقدر تعاود تفعّلو في أي وقت.');
      return;
    }
    const result = await requestPermission();
    if (result !== 'granted') return;
    setEnabled(true);
    save(ENABLED_KEY, '1');
    if (!readLast()) {
      // First reminder after one hour; «جرّب الإشعار الآن» fires immediately.
      save(LAST_KEY, String(Date.now()));
      setLastShown(readLast());
    }
    registerPeriodicSync();
    setMessage('تم تفعيل منبه «نوض تقرا». سيصلك تذكير كل ساعة أثناء نشاط التطبيق أو المتصفح، وعند إعادة فتح التطبيق بعد مرور ساعة.');
    fireIfDue();
  };

  const testNow = async () => {
    const result = await requestPermission();
    if (result !== 'granted') return;
    const ok = await showStudyNotification();
    if (ok) {
      setLastShown(readLast());
      setMessage('تم إرسال إشعار تجريبي «نوض تقرا». اضغط عليه لبدء «اختبر نفسك».');
    } else {
      setMessage('تعذّر إظهار الإشعار. تأكد أن الإشعارات مسموحة لهذا التطبيق في إعدادات الهاتف.');
    }
  };

  return {
    enabled,
    permission,
    supported: supported(),
    message,
    lastShown,
    toggle,
    testNow,
  };
}
