/* KBP HQ: the frame around every screen. The menu, full screen, and KBP HQ in a window of its own.
   A module for app.js, loaded before jarvis.js. It changes no data. */
(window.KBP_MODULES = window.KBP_MODULES || []).push(function shell(K) {
'use strict';
const { S, $, toast } = K, side = $('#side'), more = [$('#shmenu'), $('#shmore')], rest = document.querySelectorAll('.app, #tabbar');
let from = more[0]; // the button that opened it gets the keyboard back
const open = () => side.hasAttribute('data-open');
function menu(on, back) {
  if (on === open()) return;
  side.toggleAttribute('data-open', on); for (const b of more) b.setAttribute('aria-expanded', on);
  for (const el of rest) el.inert = on; // nothing behind the open menu can be reached
  if (on) (side.querySelector('[aria-current]') || side.querySelector('a')).focus({ preventScroll: true }); else if (back) from.focus({ preventScroll: true });
}
addEventListener('keydown', e => { if (e.key === 'Escape' && open()) { e.preventDefault(); e.stopImmediatePropagation(); menu(false, true); } }, true);

/* beside a chat KBP HQ gets part of the window. In its own tab, its own app or full screen it gets all of it */
let app = null, state = '';
const half = () => window.outerWidth - innerWidth > 160, full = () => !!document.fullscreenElement;
function paint() {
  const inside = state === 'inside', can = !!document.fullscreenEnabled && !inside, home = K.safeUrl(S.settings.home);
  for (const b of [$('#shfull'), $('#shfull2')]) { b.hidden = !can || (b.id === 'shfull2' && !half() && !full()); b.lastElementChild.textContent = full() ? 'Leave full screen' : 'Full screen'; }
  const t = $('#shtab'); t.hidden = !home || inside || full() || !half(); if (home) t.href = home;
  const a = $('#shapp'), go = state === 'installed' && app?.install?.open; a.hidden = !(state === 'available' || go); a.lastElementChild.textContent = go ? 'Open the app' : 'Install as an app';
}
Object.assign(K.acts, {
  shMenu: (d, b) => { if (!open() && more.includes(b)) from = b; menu(!open(), true); },
  shFull: async () => {
    try { await (full() ? document.exitFullscreen() : document.documentElement.requestFullscreen()); menu(false); }
    catch { toast(S.settings.home ? 'Full screen is blocked here. Use "Open in its own tab" in the menu.' : 'Full screen is blocked here.', true); }
  },
  shApp: async () => {
    const go = state === 'installed' && app?.install?.open;
    const r = await (go ? app.install.open() : app.install.request()); if (r === 'installed') { state = r; paint(); }
    if (r === 'failed') toast('That didn\'t work. Try "Install as app" in the menu above KBP HQ.', true);
  }
});
document.addEventListener('fullscreenchange', paint); addEventListener('resize', paint);
window.claude?.use?.('desktop').then(async d => { app = d; state = d?.window ? 'inside' : (await d?.install?.state?.()) || ''; paint(); }).catch(() => {});
K.shell = { menu, paint };
K.after.push(paint); // the link to its own tab comes from the saved settings
paint();
});
