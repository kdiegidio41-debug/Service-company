/* KBP HQ: the window it runs in. Full screen, its own tab, and KBP HQ as an app of its own.
   A module for app.js, loaded before jarvis.js. It changes no data. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function shell(K) {
'use strict';
const { S, $, toast } = K;
/* beside a chat KBP HQ gets part of the window. In its own tab, its own app or full screen it gets all of it */
let app = null, state = '';
const half = () => window.outerWidth - innerWidth > 160, full = () => !!document.fullscreenElement;
function paint() {
  const inside = state === 'inside', home = K.safeUrl(S.settings.home), f = $('#shfull'), t = $('#shtab'), a = $('#shapp'), go = state === 'installed' && app?.install?.open;
  f.hidden = !document.fullscreenEnabled || inside; f.lastElementChild.textContent = full() ? 'Leave full screen' : 'Full screen';
  t.hidden = !home || inside || full() || !half(); if (home) t.href = home;
  a.hidden = !(state === 'available' || go); a.lastElementChild.textContent = go ? 'Open the app' : 'Install as an app';
}
Object.assign(K.acts, {
  shFull: async () => {
    try { await (full() ? document.exitFullscreen() : document.documentElement.requestFullscreen()); K.os.close(); }
    catch { toast(S.settings.home ? 'Full screen is blocked here. Use "Open in its own tab" under your name.' : 'Full screen is blocked here.', true); }
  },
  shApp: async () => {
    const go = state === 'installed' && app?.install?.open;
    const r = await (go ? app.install.open() : app.install.request()); if (r === 'installed') { state = r; paint(); }
    if (r === 'failed') toast('That didn\'t work. Try "Install as app" in the menu above KBP HQ.', true);
  }
});
document.addEventListener('fullscreenchange', paint); addEventListener('resize', paint);
window.claude?.use?.('desktop').then(async d => { app = d; state = d?.window ? 'inside' : (await d?.install?.state?.()) || ''; paint(); }).catch(() => {});
K.shell = { paint }; // os.js calls it with everything else around the screens: the link to its own tab comes from the saved settings
paint();
});
