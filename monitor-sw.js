// Service worker for the "Pantau GP" app (APK, installed app, web). The app's own files come from the phone at once, no
// waiting for the network (22 Dec 2026: every open downloaded them again and felt slow). They still never get old: a new
// version changes CACHE below, the browser checks this file at every open, fetches the whole new set in the background,
// and the next open (the app reloads each time it locks) shows it. The numbers are always fetched live by the page.
const CACHE = 'pantau-bd43d07450';   // set by tools/app_version.py: a new version drops every older copy
const SHELL = ['app.html', 'app-head.js?v=885b0a93a9', 'app.js?v=821e680246', 'monitor.html', 'monitor.webmanifest', 'assets/monitor-192.png', 'assets/monitor-512.png'];
// ?sw= : straight past every cache on the way, so the set is never a mix of two versions
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(async f => {
  const r = await fetch(f + (f.includes('?') ? '&' : '?') + 'sw=' + CACHE, {cache: 'no-store'}); if (!r.ok) throw new Error(f + ' HTTP ' + r.status);
  await c.put(f, r); })))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // GitHub API / raw data: straight to the network
  if (u.pathname.includes('-callback')) return;   // OAuth answers carry a code in the address: never stored
  if (u.pathname.endsWith('/config.json')) return;   // the rollback switches must be read live
  e.respondWith((async () => {
    const c = await caches.open(CACHE), page = e.request.mode === 'navigate';
    const hit = await c.match(e.request, {ignoreSearch: page}); if (hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.ok && !page) c.put(e.request, r.clone());
      return r;
    } catch (err) { const old = await c.match(e.request, {ignoreSearch: true}); if (old) return old; throw err; }
  })());
});

// App notifications (Web Push, sent by tools/push.py from the workflows): show them, and open the right tab on tap.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Pantau GP', {
    body: d.body || '', icon: 'assets/monitor-192.png', badge: 'assets/monitor-192.png',
    tag: d.tag || undefined, renotify: !!d.tag, data: {url: d.url || 'app.html'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || 'app.html', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    for (const c of cs) if (c.url.includes('app.html') && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
