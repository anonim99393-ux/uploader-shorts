// The *-callback.html pages: start a platform's sign-in, then show the one-time code it sends back.
// The platform is <html data-platform>. First thing: take the answer out of the address bar and the history.
const q = new URLSearchParams(location.search), REDIRECT = location.origin + location.pathname;
if (location.search) history.replaceState(null, '', REDIRECT);
const P = {
  youtube: {store: 'ytClientId', url: 'https://accounts.google.com/o/oauth2/v2/auth', id: 'client_id', extra: {access_type: 'offline', prompt: 'consent',
    scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/yt-analytics.readonly'}},
  tiktok: {store: 'tiktokClientKey', url: 'https://www.tiktok.com/v2/auth/authorize/', id: 'client_key', extra: {disable_auto_auth: '1',
    scope: 'user.info.basic,user.info.profile,user.info.stats,video.list,video.upload,video.publish'}},
  instagram: {store: 'igAppId', url: 'https://www.instagram.com/oauth/authorize', id: 'client_id', extra: {enable_fb_login: '0', force_authentication: '1',
    scope: 'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_comments,instagram_business_manage_insights'}},
  // Facebook Login for Business: the permissions come from the app's configuration "Uploader" (pages_show_list,
  // pages_read_engagement, pages_manage_posts, pages_manage_engagement, read_insights, business_management)
  facebook: {store: 'fbAppId', url: 'https://www.facebook.com/v24.0/dialog/oauth', id: 'client_id', extra: {config_id: '2229244887631183'},
    // backup button: the same permissions asked the classic way, for when the configuration's dialog only says "something went wrong"
    alt: {scope: 'pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement,read_insights,business_management', auth_type: 'rerequest'}},
}[document.documentElement.dataset.platform];
const STATE = 'oauth_' + P.store;   // {s, t}: made by this browser when the sign-in started, good once and for 15 minutes

document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id), fail = why => { $('fail').hidden = false; $('why').textContent = why; };
  if (!q.get('error') && !q.get('code')) {
    $('start').hidden = false; $('key').value = localStorage.getItem(P.store) || '';
    const start = extra => {
      const key = $('key').value.trim(); if (!key) return;
      const s = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(P.store, key); localStorage.setItem(STATE, JSON.stringify({s, t: Date.now()}));
      location.href = P.url + '?' + new URLSearchParams({[P.id]: key, redirect_uri: REDIRECT, response_type: 'code', ...extra, state: s});
    };
    $('go').onclick = () => start(P.extra);
    if (P.alt && $('go2')) { $('go2').hidden = false; $('go2').onclick = () => start(P.alt); }
    return;
  }
  const st = JSON.parse(localStorage.getItem(STATE) || 'null'); localStorage.removeItem(STATE);
  if (q.get('error')) return fail(q.get('error') + (q.get('error_description') ? ': ' + q.get('error_description') : ''));
  // a code that this browser did not ask for could connect somebody else's account
  if (!st || st.s !== (q.get('state') || '').split('#')[0] || Date.now() - st.t > 15 * 6e4)
    return fail('This sign-in was not started here, or it is older than 15 minutes. · Login ini bukan dimulai dari browser ini, atau sudah lewat 15 menit. Ulangi dari awal di browser yang sama.');
  $('done').hidden = false; $('code').textContent = q.get('code').split('#')[0];
  $('copy').onclick = () => navigator.clipboard.writeText($('code').textContent).then(() => { $('copy').textContent = 'Copied ✓ · Tersalin ✓'; });
});
