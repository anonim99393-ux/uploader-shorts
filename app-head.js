// Runs before the first paint of app.html: screen fit, saved look, and the lock.
// Some phones hand the page a desktop-wide screen (Chrome "desktop site", or a phone setting): everything then looks
// tiny. On a touch screen held upright, scale the whole app so it is laid out for a ~412px-wide phone.
function fitPhone() {
  const w = document.documentElement.clientWidth || innerWidth;
  const phone = matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth * 1.2 && w > 520;
  document.documentElement.style.zoom = phone ? Math.min(3, w / 412).toFixed(3) : '';
  // Web layout (menu on the left) only on a real wide screen. Not a media query: zoom does not change what
  // @media sees, so a phone in "desktop site" mode got the web layout (owner, 21 Dec 2026).
  document.documentElement.classList.toggle('web', !phone && w >= 900);
}
// iPhone Safari ignores user-scalable=no: stop its pinch and double-tap zoom here too
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), {passive: false}));
{ let last = 0; document.addEventListener('touchend', e => { const now = Date.now();
  if (now - last < 300 && !e.target.closest('input,textarea,select,button,a,label,summary')) e.preventDefault(); last = now; }, {passive: false}); }
fitPhone(); addEventListener('resize', () => { document.documentElement.style.zoom = ''; fitPhone(); });
// Pengaturan saved on this phone: theme (auto/light/dark), language (id/en), text size — applied before the first paint
(() => { const h = document.documentElement, g = k => localStorage.getItem('gp_' + k);
  if (g('theme') === 'light' || g('theme') === 'dark') h.dataset.theme = g('theme');
  if (g('size') === 'big') h.dataset.size = 'big';
  if (g('lang') === 'en') h.lang = 'en';
  // 🔐 Every start is locked until app.js has the token: from the password, or from this tab's own session (a refresh).
  sessionStorage.removeItem('gp_tok'); sessionStorage.removeItem('gp_seen');   // older versions kept it here
  h.classList.add('locked');
  if (/; wv\)/.test(navigator.userAgent)) h.classList.add('wv');   // the APK's WebView: no blur behind the bars, it makes scrolling stutter
  // shown inside another site's frame (to trick the owner into a tap): stay blank
  if (window.top !== window.self) { h.style.display = 'none'; throw new Error('framed'); } })();
