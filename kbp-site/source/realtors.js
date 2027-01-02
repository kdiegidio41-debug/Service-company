// The realtor side of the site: /realtors, the switch at the top of both pages, and the links between them.
// build.py puts this file into the site's code, so it uses the same header, phone, pad, questions, calendar and footer
// as the home page (sl, rf, bc, tl, cf, ol there). To change words, edit them here and run: sh kbp-site/source/build.sh
// Ad blockers hide what is labeled as an ad in the code: no class or id may use that word.
var KbpSide = I.createContext('/'), KbpSwitch, KbpOther, KbpRealtors, kbpWork, kbpRealtorTitle = 'Facebook ads for real estate teams | KBP Agency';
{
const h = I.createElement, SIDES = [['/', 'Home services'], ['/realtors', 'Real estate']];

// ---------- the words ----------
const WORDS = {
  lead: 'I\'m Kris. I run Facebook and Instagram ads for real estate teams, anywhere in the U.S. Homeowners who might sell leave you their number, and you call them back.',
  note: 'Samples I wrote to show the idea. Yours use your photos, your towns and your brokerage\'s name.',
};
const MENU = [{ label: 'How it works', to: 'how' }, { label: 'Before we talk', to: 'calls' }, { label: 'What it costs', to: 'price' }, { label: 'Questions', to: 'answers' }];
const STEPS = [
  { tab: 'The ad', title: 'A homeowner near you is on their phone.', body: 'They were looking at their cousin\'s vacation. Now they\'re looking at your ad. I write it, pick who sees it and run it, and nothing goes live until you and your broker have said yes.' },
  { tab: 'The reply', title: 'They want to know what it would sell for.', body: 'It takes a few taps. They leave a name, a number and a few words about the house. You don\'t even need a website.' },
  { tab: 'The call', title: 'It lands on your phone.', body: 'It comes straight to you, and never to another agent. Call while they\'re still thinking about it.' },
  { tab: 'The listing', title: 'You win the listing.', body: 'That part\'s yours. Some homeowners sell soon, some next year, some never. Once a month I show you what you spent, how many answered and what each one cost you, good or bad.' },
];
const PAD = {
  title: 'Your two ads are ready before we talk.',
  body: [
    'Pick a time, and I make two ads for your towns with your team\'s name on them. They\'re free. Your headshot and logo help, but you don\'t have to send anything.',
    'On the call we go through both. If you like them, they go live in your own ad account, once you and your broker are happy with them.',
  ],
  note: 'My list for your call. Both ads are yours to look at, whatever you decide.',
  list: [
    { who: 'Two ads for your towns', next: 'before we talk', good: true },
    { who: 'Your broker\'s name', next: 'on both of them', good: true },
    { who: 'Who would see them', next: '15 miles around you', good: true },
    { who: 'What to spend', next: '$20 to $30 a day', good: true },
    { who: 'Promise you listings', next: 'nobody can', good: false },
    { who: 'What happens next', next: 'you decide', good: true },
  ],
};
const COST = {
  title: 'What it costs.',
  body: [
    'You hear my price on the call, before you decide anything. It\'s one flat price a month, with no cut of your commission and no fee per name.',
    'The ad budget goes on your own card, straight to Meta. I\'d start around $20 to $30 a day, and you can stop it any time.',
    'It\'s month to month. Cancel whenever you want, and the next month isn\'t charged.',
  ],
  rows: [['The call and both ads', '$0'], ['My work, each month', 'one flat price'], ['Your ad budget', 'you decide'], ['A cut of your commission', 'none']],
};
const ASKED = [
  { q: 'Can you promise me listings?', a: 'No, and be careful with anyone who does. I put you in front of homeowners near you and show you every ad, every dollar and every name. Winning the listing is your part.' },
  { q: 'Are these ads allowed for real estate?', a: 'Yes. Facebook has its own rules for ads about homes: no picking people by age or ZIP code, and at least 15 miles around a place. I set every ad up that way, with your brokerage\'s name on it.' },
  { q: 'What if I tried ads and they didn\'t work?', a: 'Tell me what you ran and what came back. I\'d look at two things first: was it only a boosted post, and how fast did somebody call the people who answered? If I don\'t think I\'d do better, I\'ll say so.' },
  { q: 'What do you need from me?', a: 'Your Facebook Page, your own card for the ad budget, and your brokerage\'s name and phone number. You give me access inside Facebook, so I never see a password.' },
  { q: 'Who owns everything?', a: 'You do. Your Page, your ad account, the names that come in and the ads I make for you.' },
  { q: 'Who will I be dealing with?', a: 'Me. I\'m Kris. I make the ads, I run them, and I\'m the one who answers you.' },
];
const BOOK = { title: 'Pick a time. I\'ll call you.', text: 'Fifteen minutes, no charge. I bring two ads for your towns with your team\'s name on them, and we go through them together. If ads aren\'t the answer for you, I\'ll say so.' };

// ---------- the sample ads, with their own town and team in them ----------
// A link can bring both: /realtors?town=Springfield&team=The+Smith+Team
const neat = (v, max) => { const s = String(v || '').split(',')[0].replace(/[^\p{L}\p{N} .'’&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim(); return s && s === s.toLowerCase() ? s.replace(/(^|[ -])\p{L}/gu, c => c.toUpperCase()) : s; };
const month = new Date().getMonth(), season = month < 3 || month > 9 ? 'this spring' : month < 6 ? 'this summer' : 'this fall';
// a roof at dusk with one lit window
const roof = id => `<defs><linearGradient id="${id}1" x2="0" y2="1"><stop stop-color="#0e1c18"/><stop offset=".6" stop-color="#1b352d"/><stop offset="1" stop-color="#456a58"/></linearGradient><linearGradient id="${id}2" x2="0" y2="1"><stop stop-color="#ffe7bd"/><stop offset="1" stop-color="#f0b266"/></linearGradient><radialGradient id="${id}3"><stop stop-color="#ffd596" stop-opacity=".34"/><stop offset="1" stop-color="#ffd596" stop-opacity="0"/></radialGradient></defs><path fill="url(#${id}1)" d="M0 0h400v400H0z"/><path fill="#15291f" d="M0 352c60-20 96-8 150-14s130-22 250-4v66H0z"/><path fill="#0a1512" d="M168 400v-76l126-88 126 88v76z"/><path fill="#0a1512" d="M338 296v-88h20v88z"/><path fill="none" stroke="#6d9481" stroke-width="2.4" stroke-linejoin="round" d="M150 336l144-101 144 101"/><circle cx="294" cy="338" r="78" fill="url(#${id}3)"/><path fill="url(#${id}2)" d="M271 306h46v62h-46z"/><path stroke="#0a1512" stroke-width="3.4" d="M294 306v62M271 334h46"/>`;
// a floor plan in thin lines
const plan = () => '<path fill="#f2ebdd" d="M0 0h400v400H0z"/><g fill="none" stroke="#c9b998" stroke-linecap="square"><path stroke-width="6" d="M44 420V232h124m46 0h170v188"/><path stroke-width="4" d="M168 232v64m0 44v80M168 318h88m44 0h84M268 232v40"/><path stroke-width="1.8" d="M168 232a46 46 0 0 1 46-46v46M168 296a44 44 0 0 0 44 44h-44M256 318a44 44 0 0 1 44 44v-44"/><path stroke-width="1.8" d="M70 258h66v34H70zM70 310h66v34H70zM292 250h68v46h-68zM326 250v46M200 366h64v40h-64z"/></g>';
const samples = town => { const t = town ? (town.length < 15 ? town.replace(/ /g, '\u00a0') : town) + ' ' : ''; return [
  { name: 'Real estate', big: `What would your ${t}home sell for?`, line: 'Find out for free', draw: roof,
    text: 'A website guesses without ever seeing your kitchen. We come by, look at the house and show you what homes near you just sold for. It\'s free, and you don\'t have to sell.',
    go: 'Learn more', ask: `What would your ${t}home sell for?`, question: 'About the house', memo: '3 beds, maybe this year', notice: ' asked what the house would sell for. 3 beds, maybe this year.' },
  { name: 'Home plan', big: `Thinking about selling your ${t}home ${season}?`, line: 'Get your free plan', draw: plan,
    text: 'The weeks before the sign goes up decide a lot: what to fix, what to leave alone, what to ask. We walk through the house with you and write you a plan. It\'s free, and you don\'t have to list.' },
]; };
const picture = (draw, id) => h('svg', { viewBox: '0 0 400 400', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': true, dangerouslySetInnerHTML: { __html: draw(id) } });
Td['Real estate'] = big => h(I.Fragment, null, picture(roof, 'dusk'), h('p', null, big));
const initial = who => [...who.replace(/^(the|team) /i, '')][0].toUpperCase();
const Sheet = ({ who, x }) => h('article', { className: 'post sheet' },
  h('header', null, h('b', { className: 'face', 'aria-hidden': true }, initial(who)), h('span', null, h('strong', null, who), h('small', null, 'Sample ad'))),
  h('p', null, x.text),
  h('div', { className: `art art-${x.name.toLowerCase().replace(' ', '-')}${x.big.length > 50 ? ' art-long' : ''}` }, picture(x.draw, 'sheet'), h('p', null, x.big)),
  h('footer', null, h('span', null, h('small', null, 'Your brokerage\'s name'), h('strong', null, x.line)), h('b', { className: 'post-go' }, 'Learn more')));

// ---------- between the two sides ----------
const only = { exact: true, includeSearch: false, includeHash: false };
KbpSwitch = () => h('nav', { className: 'sides', 'aria-label': 'What you do' }, h('b', null, 'I\'m in'), SIDES.map(([to, label]) => h(To, { key: to, to, className: 'side', activeOptions: only }, label)));
KbpOther = () => { const [to, label] = SIDES[I.useContext(KbpSide) === '/' ? 1 : 0]; return h(To, { to }, to === '/' ? label : 'For realtors'); };
// "What do you do?" on the home page: real estate is the first answer, and it opens this page at the same spot.
kbpWork = make => [h(To, { key: 'realtors', to: '/realtors', hash: 'how', className: 'work-link' }, h('span', null, 'Real estate')), ...sc.map(make)];

// ---------- the page ----------
const Line = ({ label, hint, value, max, set }) => h('label', { className: 'payee team-line' }, h('span', null, label, ' ', h('span', { className: 'sr-only' }, `(${hint})`)),
  h('input', { type: 'text', value, maxLength: max, placeholder: hint, autoComplete: 'off', autoCapitalize: 'words', spellCheck: false, enterKeyHint: 'done', onChange: e => set(e.currentTarget.value), onKeyDown: e => e.key === 'Enter' && e.currentTarget.blur() }));
const Sign = ({ who, town }) => h('div', { className: 'story-check sign', 'aria-hidden': true }, h('i'), h('i'),
  h('div', { className: 'sign-board' }, h('b', null, 'For sale'), h('strong', { className: who.length > 24 ? 'sign-long' : who.length > 14 ? 'sign-mid' : undefined }, who), h('span', null, town || 'Your town'), h('small', null, 'Sample sign')));
const Cost = () => h('section', { id: 'price', className: 'slip' }, h('div', { className: 'wrap cost-grid' },
  h('div', { className: 'slip-words' }, h('h2', null, COST.title), COST.body.map(x => h('p', { key: x }, x))),
  h('div', { className: 'deposit cost' }, h('dl', null, COST.rows.map(([k, v]) => h('div', { key: k }, h('dt', null, k), h('dd', null, v)))))));
KbpRealtors = () => {
  const from = (k, max) => () => neat(new URLSearchParams(location.search).get(k), max);
  const [team, setTeam] = I.useState(from('team', 40)), [town, setTown] = I.useState(from('town', 28));
  const who = neat(team, 40) || 'Your team', place = neat(town, 28);
  const shared = I.useMemo(() => ({ name: team, called: who, trade: 'Real estate', setName: setTeam, setTrade() {}, own: { ...samples(place)[0], initial: initial(who) } }), [team, who, place]);
  return h(KbpSide, { value: '/realtors' }, h(cl, { value: shared },
    h(sl, { menu: MENU }),
    h('main', null,
      h('section', { className: 'hero' }, h('div', { className: 'wrap team-grid' },
        h(KbpSwitch),
        h('h1', null, `Meet ${place ? `${place} homeowners` : 'homeowners near you'} `, h('span', null, 'before they list.')),
        h('div', { className: 'team-words' }, h('p', null, WORDS.lead),
          h(Line, { label: 'An ad for', hint: 'your team', value: team, max: 40, set: setTeam }), h(Line, { label: 'in', hint: 'your town', value: town, max: 28, set: setTown })),
        h('div', { className: 'pair', role: 'group', 'aria-label': 'Two sample ads', tabIndex: 0 }, samples(place).map(x => h(Sheet, { key: x.name, who, x }))),
        h('div', { className: 'team-go' },
          h('div', { className: 'hero-actions' }, h(hc), h('p', null, 'or text ', h('a', { className: 'link', href: R.sms }, R.phone))),
          h('small', null, WORDS.note)))),
      h(rf, { steps: STEPS, end: h(Sign, { who, town: place }) }),
      h(bc, { words: PAD }),
      h(Cost),
      h(tl, { title: 'What agents ask first.', list: ASKED, own: ['Text me', 'and I\'ll answer you myself.'] }),
      h(cf, BOOK)),
    h(ol)));
};
}
