const CACHE = 'segc-v28';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  // Precache bypassing the HTTP cache (GitHub Pages serves max-age=600):
  // otherwise a fresh SW can precache the previous release's index.html
  // and returning visitors stay stuck on the old version.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(CORE.map((u) =>
        fetch(new Request(u, { cache: 'reload' }))
          .then((res) => { if (res.ok) return c.put(u, res); return undefined; })
          .catch(() => undefined)
      )))
      .then(() => self.skipWaiting())
  );
});

// Page can ask a waiting worker to take over immediately.
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// «نوض تقرا» study reminder: clicking the notification (or its
// «اختبر نفسك» action) opens/focuses the app and starts a quick test.
// The URL is resolved against the service worker scope, so it works
// under the GitHub Pages subpath (/segc-omar/) and at a domain root.
function quickTestUrl() {
  return new URL('./?quicktest=1', self.registration.scope).href;
}

function showStudyReminder() {
  return self.registration.showNotification('نوض تقرا', {
    body: 'حان وقت المراجعة. افتح SEGC واختبر نفسك في 10 أسئلة سريعة.',
    icon: new URL('./icons/icon-192.png', self.registration.scope).href,
    badge: new URL('./icons/icon-192.png', self.registration.scope).href,
    tag: 'segc-study-reminder',
    renotify: true,
    dir: 'rtl',
    lang: 'ar',
    data: { url: quickTestUrl() },
    actions: [{ action: 'quicktest', title: 'اختبر نفسك' }],
  });
}

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || quickTestUrl();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          try {
            if ('navigate' in client) await client.navigate(target);
          } catch (err) { /* fall through to focus */ }
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    })
  );
});

// Periodic Background Sync (installed PWA, supporting browsers only):
// the browser decides the real cadence; the page timers are the fallback.
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'segc-study-reminder') {
    e.waitUntil(showStudyReminder());
  }
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Navigations: network-first with no-store so a returning visitor always
  // gets the newest index.html (never the HTTP-cached previous release).
  // Offline falls back to the precached shell.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request.url, { cache: 'no-store', credentials: 'same-origin' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }
  // Hashed build assets are immutable: cache-first. A 404 here means the
  // page is from an older release; the page reloads itself on chunk errors.
  if (url.pathname.includes('/assets/')) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }))
    );
    return;
  }
  // Everything else same-origin (manifest, icons): stale-while-revalidate,
  // revalidating past the HTTP cache so updates land on the next load.
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const network = fetch(new Request(e.request, { cache: 'reload' }))
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
