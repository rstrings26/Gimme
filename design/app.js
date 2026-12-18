// Clickable design only. Sample data, nothing is saved or sent.
const $ = (s, r = document) => r.querySelector(s), view = $('#view'), over = $('#over');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = s => Math.min(99999999, parseInt(String(s).replace(/\D/g, '') || '0', 10));
const rs = n => 'Rs ' + n.toLocaleString('en-US');
const MOOD = { sweet: 'Sweet', drama: 'Drama', mum: 'Mum', notice: 'Notice', straight: 'Straight' };
const LANG = { en: 'English', ro: 'Roman Urdu', ur: 'اردو' };
const COL = [[C.red, C.orange], [C.pink, C.rose], [C.blue, C.sky], [C.sea, C.aqua], [C.green, C.leaf], [C.orange, C.yellow]];

const S = {
  lang: 'en', me: 'Zoya', what: 'Biryani', total: 6000, friends: ['Ali', 'Bilal', 'Maha'], inc: true, hand: false, shares: {}, sent: {},
  one: { name: 'Ali', amt: 1500, what: 'Biryani', days: 12 }, mine: [],
  card: { name: 'Ali', amt: 1500, what: 'Biryani', days: 12, total: 6000, mood: 'drama', lang: 'en', i: 0, own: false, h: '', b: '' },
  fl: 'en', fstate: '',
  people: [
    { n: 'Bilal', amt: 1500, got: 0, what: 'Biryani', st: 'said', note: 'Says paid, 10 minutes ago' },
    { n: 'Ali', amt: 1500, got: 0, what: 'Biryani', st: 'wait', note: 'Waiting for 12 days' },
    { n: 'Maha', amt: 1500, got: 500, what: 'Biryani', st: 'time', note: 'Will pay on Sunday' },
    { n: 'Usman', amt: 800, got: 0, what: 'Trip', st: 'dispute', note: '“I only had chai”' },
    { n: 'Hira', amt: 2000, got: 2000, what: 'Rent', st: 'paid', note: 'Paid yesterday' }],
  pay: [['Easypaisa', '0300 0000000'], ['Raast', '0300 0000000'], ['Bank account', 'PK00 SAMPLE 0000 0000 0000']],
};
const owed = () => S.people.reduce((a, p) => a + (p.st === 'paid' ? 0 : p.amt - p.got), 0);

// Whole rupees only. Shares always add up: people you have not set by hand absorb the rest.
function split() {
  const who = [...(S.inc ? ['me'] : []), ...S.friends], out = {}, set = S.hand ? who.filter(w => w in S.shares) : [], un = who.filter(w => !set.includes(w));
  const rest = S.total - set.reduce((a, w) => a + (out[w] = S.shares[w]), 0), base = Math.floor(rest / (un.length || 1)), over = un.length ? rest % un.length : 0;
  un.forEach((w, i) => out[w] = base + (i < over ? 1 : 0));
  return { who, out, extra: un.slice(0, over) };
}
function setShare(w, v) {
  const { who } = split(); S.hand = true; v = who.length === 1 ? S.total : Math.min(v, S.total);
  delete S.shares[w]; let room = S.total - v; const old = Object.entries(S.shares).reverse(); S.shares = {};
  const keep = old.filter(([k, a]) => who.includes(k) && a <= room && (room -= a, true)).reverse(); if (keep.length >= who.length - 1) keep.shift();
  keep.forEach(([k, a]) => S.shares[k] = a); S.shares[w] = v;
}
const nm = w => w === 'me' ? 'You' : w;

/* ---------- little painted parts ---------- */
const I = { back: 'M15 5l-7 7 7 7', go: 'M5 12h14M13 6l6 6-6 6', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4Z', split: 'M12 3v18M12 8H5M5 8l3-3M5 8l3 3M12 16h7M19 16l-3-3M19 16l-3 3', one: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20c1-4 4-5 8-5s7 1 8 5', mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5 11a7 7 0 0 0 14 0M12 18v3', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 13l4 4L19 7', copy: 'M12 4v11M7 10.5l5 5 5-5M5 20h14' };
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const flower = (n, i) => `<span class="flower">${svg('-50 -50 100 100', gul(0, 0, 49, ...COL[i % 6], C.white, 8))}<b>${esc([...n][0] || '?').toUpperCase()}</b></span>`;
const seg = (act, cur, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-${act}="${v}" ${v === 'ur' ? 'lang="ur"' : ''} aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const langs = Object.entries(LANG);
const round = (attr, icon, label, cls = '') => `<button class="rnd ${cls}" ${attr} aria-label="${label}">${ico(icon)}</button>`;
const head = (t, back, right = '<span class="rnd ghost"></span>') => `<header class="top">${round(`data-go="${back}"`, 'back', 'Back')}<h1>${t}</h1>${right}</header>`;
const garden = `<div class="garden">${[[8, 60, 62, 0], [27, 78, 88, 1], [52, 70, 54, 5], [70, 82, 94, 2], [91, 62, 66, 3], [11, 13, 40, 4]].map(([x, y, s, c], i) => `<span style="left:${x}%;top:${y}%;width:${s}px;animation-delay:${i * -.7}s">${svg('-50 -50 100 100', gul(0, 0, 48, ...COL[c]))}</span>`).join('')}</div>`;
const nav = on => `<nav class="nav" aria-label="Main">${[['home', 'home', 'Home'], ['split', 'split', 'Split']].map(n => tab(n, on)).join('')}<button class="fab" data-act="say" aria-label="Say it with your voice">${ico('mic')}</button>${[['one', 'one', 'One friend'], ['pay', 'gear', 'Settings']].map(n => tab(n, on)).join('')}</nav>`;
const tab = ([s, i, l], on) => `<button data-go="${s}" ${s === on ? 'aria-current="page"' : ''}>${ico(i)}<span>${l}</span></button>`;
const sayPill = t => `<button class="say" data-act="say"><span class="knob">${ico('mic')}</span><span><b>${t.say}</b><small>${t.sayS}</small></span></button>`;
const swipe = l => `<button class="swipe" id="swipe"><span class="knob">${ico('go')}</span><b>${l}</b><i aria-hidden="true">›››</i></button>`;

/* ---------- the card ---------- */
function usable(c) { const food = c.what === 'Biryani'; return LINES[c.lang][c.mood].filter(l => (c.days || !l[1].includes('{days}')) && (food || !l[2])); }
function cardData(c) {
  const ur = c.lang === 'ur', amt = ur ? `\u2066${c.amt.toLocaleString('en-US')}\u2069\u00a0روپے` : rs(c.amt), low = c.what.toLowerCase();
  const fill = t => t.replace(/\{(\w+)\}/g, (_, k) => ({ amt: amt.replace(' ', '\u00a0'), name: c.name || 'yaar', what: ur ? (UR_WHAT[low] || c.what) : c.lang === 'ro' ? c.what : low, days: c.days })[k] ?? '');
  const L = usable(c), l = c.own ? [c.h, c.b] : L[c.i % L.length];
  return { mood: c.mood, lang: c.lang, h: fill(l[0]), b: fill(l[1]), amt, stamp: c.mood === 'notice' ? STAMP[c.lang] : null, foot: FROM[c.lang].replace('{n}', S.me || 'a friend') };
}
const paint = () => view.querySelectorAll('canvas[data-c]').forEach(cv => drawCard(cv, cv.dataset.c === 'cert' ? cert() : cardData(S.card)));
const cert = () => ({ mood: 'cert', lang: 'en', h: 'Certified Good Human', amt: 'Paid back!', b: 'This is to certify that Bilal returned borrowed money. People like this still exist.', foot: 'Make your own with Gimme' });
const moodArt = { sweet: ['-400 -260 830 520', () => art.note()], drama: ['-460 -190 920 460', () => art.eyes()], mum: ['-340 -280 680 560', () => art.mum()], notice: ['-310 -240 620 470', () => art.pot()], straight: ['-280 -310 560 520', () => art.chai()] };

/* ---------- screens ---------- */
const V = {
  start() {
    const t = T[S.lang];
    return `<div class="scr start" ${S.lang === 'ur' ? 'dir="rtl" lang="ur"' : ''}>
      <div class="hero big"><div>${round('data-go="pay"', 'gear', 'Settings and language')}</div><span class="word" lang="en">Gimme</span>${garden}<div class="bird">${svg('-330 -230 720 450', art.bird())}</div></div>
      <div class="body"><h1 class="lead"><em>${t.lead}</em> ${t.tag}</h1>
        <div class="two tiles"><button class="tile t1" data-go="split">${svg('-190 -150 380 260', art.biryani())}<b>${t.split}</b><small>${t.splitS}</small></button>
        <button class="tile t2" data-go="one">${svg('-400 -260 830 520', art.note())}<b>${t.one}</b><small>${t.oneS}</small></button></div>
        ${sayPill(t)}<button class="link" data-go="home">${t.list} <b dir="ltr">${rs(owed())}</b></button></div></div>`;
  },
  home() {
    const lab = { said: 'Says paid', wait: 'Waiting', time: 'Asked for time', dispute: 'Says it’s wrong', paid: 'Paid' }, open = S.people.filter(p => p.st !== 'paid');
    return `<div class="scr"><div class="body" style="padding-top:calc(14px + env(safe-area-inset-top))">
      <div class="hi">${flower(S.me, 1)}<div><small>Salam,</small><b>${esc(S.me)}</b></div>${round('data-go="start"', 'plus', 'Start something new')}</div>
      <div class="owe"><div class="pic">${svg('-190 -150 380 260', art.biryani())}</div><span>Still out there</span><strong>${rs(owed())}</strong><div class="stack">${open.map((p, i) => flower(p.n, S.people.indexOf(p))).join('')}<small>${open.length} friends</small></div><button class="btn k" data-go="split">Split a bill</button><button class="rnd k corner" data-go="one" aria-label="One friend owes me">${ico('go')}</button></div>
      <h2>Who owes you</h2>
      <div class="list">${S.people.map((p, i) => `<button class="item" data-person="${i}">${flower(p.n, i)}<span class="n"><b>${esc(p.n)}</b><small>${esc(p.what)} · ${esc(p.note)}</small></span><span class="amt"><b>${rs(p.st === 'paid' ? p.amt : p.amt - p.got)}</b><span class="st ${p.st}">${lab[p.st]}</span>${p.got && p.st !== 'paid' ? `<small>${rs(p.got)} back</small>` : ''}</span></button>`).join('')}</div></div>${nav('home')}</div>`;
  },
  split() {
    const own = !['Biryani', 'Trip', 'Rent'].includes(S.what), more = ['Usman', 'Hira'].filter(f => !S.friends.includes(f));
    return `<div class="scr">${head('Split a bill', 'start', round('data-act="say"', 'mic', 'Say it instead', 'r'))}<div class="body">
      <div class="owe amount"><label for="total">The whole bill</label><div><span>Rs</span><input id="total" data-in="total" inputmode="numeric" maxlength="11" value="${S.total ? S.total.toLocaleString('en-US') : ''}" placeholder="0"></div></div>
      <div><label for="what">What was it?</label><div class="chips">${['Biryani', 'Trip', 'Rent'].map(w => `<button class="chip" data-what="${w}" aria-pressed="${S.what === w}">${w}</button>`).join('')}</div><input class="fld" id="what" data-in="what" maxlength="24" placeholder="Or type your own" value="${own ? esc(S.what) : ''}"></div>
      <div><label for="add">Who shares it with you?</label><div class="faces">${S.friends.map((f, i) => `<button data-rm="${i}" aria-label="Remove ${esc(f)}">${flower(f, i + 1)}<span>${esc(f)}</span><i>${ico('x')}</i></button>`).join('')}${more.map(f => `<button class="off" data-addf="${f}" aria-label="Add ${f}">${flower(f, 4)}<span>${f}</span><i>${ico('plus')}</i></button>`).join('')}</div>
        <div class="join"><input class="fld" id="add" maxlength="40" placeholder="Add a friend’s name">${round('data-act="add"', 'plus', 'Add friend', 'k')}</div></div>
      <div class="push"><button class="btn" data-go="shares" id="next" ${S.total && S.friends.length ? '' : 'disabled'}>Split it</button></div></div></div>`;
  },
  shares() {
    const { who, out } = split();
    return `<div class="scr"><div class="hero">${head('Who pays what', 'split')}<strong>${rs(S.total)}</strong><span>${esc(S.what)}</span></div><div class="body">
      <div style="display:flex">${seg('hand', S.hand ? '1' : '0', [['0', 'Equally'], ['1', 'By hand']])}</div>
      ${who.map((w, i) => `<div class="share" style="--c:${COL[i % 6][0]}">${flower(nm(w), i)}<b class="nm">${esc(nm(w))}${w === 'me' ? ' <small>already paid</small>' : ''}</b><span class="rsin">Rs<input inputmode="numeric" maxlength="11" aria-label="Share for ${esc(nm(w))}" data-share="${i}" value="${out[w].toLocaleString('en-US')}"></span><input type="range" min="0" max="${S.total}" step="1" aria-label="Slide the share for ${esc(nm(w))}" data-share="${i}" value="${out[w]}" style="--v:${out[w] / S.total * 100}%"></div>`).join('')}
      <button class="sw" role="switch" aria-checked="${S.inc}" data-act="inc">Count me in too<i></i></button>
      <p class="sum" id="sum" role="status">${sumText()}</p>
      <div class="dock"><button class="btn" id="next" data-go="sendlist">Make the cards</button></div></div></div>`;
  },
  sendlist() {
    const { out } = split();
    return `<div class="scr"><div class="hero">${head('Time to ask', 'shares')}<strong>${S.friends.length} ${S.friends.length === 1 ? 'card' : 'cards'} ready</strong><span>Each friend sees only their own amount</span></div><div class="body">
      <div class="list">${S.friends.map((f, i) => `<div class="item">${flower(f, i + 1)}<span class="n"><b>${esc(f)}</b><small>${rs(out[f])}</small></span><button class="btn s ${S.sent[f] ? 'w' : 'k'}" data-card="${i}">${S.sent[f] ? 'Sent' : 'Send'}</button></div>`).join('')}</div>
      <div class="push"><button class="btn w" data-go="home">Done for now</button></div></div></div>`;
  },
  one() {
    const o = S.one;
    return `<div class="scr">${head('One friend owes me', 'start', round('data-act="say"', 'mic', 'Say it instead', 'r'))}<div class="body">
      <div class="owe amount g"><label for="oamt">How much?</label><div><span>Rs</span><input id="oamt" data-one="amt" inputmode="numeric" maxlength="11" value="${o.amt ? o.amt.toLocaleString('en-US') : ''}" placeholder="0"></div></div>
      <div><label for="oname">Who?</label><input class="fld" id="oname" data-one="name" maxlength="40" value="${esc(o.name)}" placeholder="Friend’s name"></div>
      <div><label for="owhat">What for?</label><input class="fld" id="owhat" data-one="what" maxlength="24" value="${esc(o.what)}" placeholder="Biryani"></div>
      <div><span class="lab">Since when? (you can skip this)</span><div class="chips">${[[0, 'Skip'], [1, 'Yesterday'], [7, 'A week'], [12, '12 days'], [30, 'A month']].map(([d, l]) => `<button class="chip" data-days="${d}" aria-pressed="${o.days === d}">${l}</button>`).join('')}</div></div>
      <div><label for="me">Your name</label><input class="fld" id="me" data-in="me" maxlength="40" value="${esc(S.me)}" placeholder="So they know who is asking"></div>
      <div class="push"><button class="btn" id="next" data-act="onecard" ${o.name && o.amt && o.what ? '' : 'disabled'}>Make the card</button></div></div></div>`;
  },
  card() {
    const c = S.card, rtl = c.lang === 'ur' ? 'dir="rtl" lang="ur"' : '';
    return `<div class="scr">${head('Card for ' + esc(c.name), c.from || 'start', round('data-act="save"', 'copy', 'Save picture'))}<div class="body">
      <canvas class="card pop fitc" data-c="card" width="1080" height="1350" role="img" aria-label="Preview of the card"></canvas>
      <div class="moods">${Object.entries(MOOD).map(([k, l]) => `<button data-mood="${k}" style="--m:${MOODS[k].ui}" aria-pressed="${c.mood === k}"><span>${svg(moodArt[k][0], moodArt[k][1]())}</span>${l}</button>`).join('')}</div>
      <div style="display:flex">${seg('clang', c.lang, langs)}</div>
      ${c.own ? `<div class="panel"><div><label for="ch">Big words on top</label><input class="fld" id="ch" data-own="h" maxlength="28" ${rtl} value="${esc(c.h)}"></div>
        <div><label for="cb">Your message</label><textarea class="fld" id="cb" data-own="b" rows="3" maxlength="140" ${rtl}>${esc(c.b)}</textarea>
        <div class="chips">${round('data-act="sayjoke"', 'mic', 'Say your message', 'r')}${[['{name}', 'Their name'], ['{amt}', 'Amount'], ['{what}', 'What for']].map(([k, l]) => `<button class="chip" data-ins="${k}">+ ${l}</button>`).join('')}</div></div>
        <div class="two"><button class="btn w s" data-act="ready">Ready-made</button><button class="btn k s" data-act="keep">Save my joke</button></div></div>`
        : `<div class="two"><button class="btn w s" data-act="next">Next joke</button><button class="btn w s" data-act="own">Write my own</button></div>`}
      ${S.mine.length ? `<div><span class="lab">My jokes</span><div class="chips">${S.mine.map((m, i) => `<button class="chip" dir="auto" data-mine="${i}">${esc(m.h || m.b.slice(0, 18))}</button>`).join('')}</div></div>` : ''}
      <div class="dock">${swipe('Swipe to send')}</div></div></div>`;
  },
  friend() {
    const c = S.card, t = T[S.fl], n = esc(S.me), rtl = S.fl === 'ur';
    return `<div class="scr" ${rtl ? 'dir="rtl" lang="ur"' : ''}><div class="body" style="padding-top:calc(14px + env(safe-area-inset-top))">
      <canvas class="card" data-c="card" width="1080" height="1350" role="img" aria-label="${esc(cardData(c).b)}"></canvas>
      <div class="owe"><span>${t.asks.replace('{n}', n)}</span><strong dir="ltr">${rs(c.amt)}</strong><div class="facts"><span>${t.for}</span><b>${esc(rtl && UR_WHAT[c.what.toLowerCase()] || c.what)}</b>${c.total ? `<span>${t.whole}</span><b dir="ltr">${rs(c.total)}</b><span>${t.share}</span><b dir="ltr">${rs(c.amt)}</b>` : ''}</div></div>
      <h2>${t.how.replace('{n}', n)}</h2><div class="list">${S.pay.map(([k, v], i) => `<div class="item pay"><span class="n"><small>${k}</small><b dir="ltr">${esc(v)}</b></span><button class="btn w s" data-copy="${i}">${t.copy}</button></div>`).join('')}</div>
      ${S.fstate ? `<p class="sum" role="status">${S.fstate}</p>` : `<button class="btn g" data-act="fpaid">${t.paid}</button><div class="two"><button class="btn w" data-act="ftime">${t.time}</button><button class="btn w" data-act="fwrong">${t.wrong}</button></div>`}
      <p class="safe">${t.safe}</p><div style="display:flex" dir="ltr">${seg('flang', S.fl, langs)}</div></div></div>`;
  },
  cert() {
    return `<div class="scr">${head('What Bilal gets', 'home')}<div class="body"><canvas class="card pop" data-c="cert" width="1080" height="1350" role="img" aria-label="Certified Good Human certificate"></canvas>
      <button class="btn" data-act="sharecert">Show it off</button><button class="btn w" data-go="start">Make your own</button><p class="safe">The certificate never shows the amount, so it is safe to post.</p></div></div>`;
  },
  pay() {
    return `<div class="scr">${head('Settings', S.from || 'home')}<div class="body"><div><span class="lab">App language</span><div style="display:flex">${seg('lang', S.lang, langs)}</div></div>
      <h2>How friends pay you</h2>${S.pay.map(([k, v], i) => `<div><label for="p${i}">${k}</label><input class="fld" id="p${i}" value="${esc(v)}"></div>`).join('')}
      <p class="safe">Friends see these only on their own private link. Never type a PIN, OTP, password, card number or CNIC here.</p>
      <div class="push"><button class="btn" data-act="saved">Save</button></div></div>${nav('pay')}</div>`;
  },
};
const sumText = () => { const { extra } = split(); return extra.length ? `It does not divide evenly, so ${extra.map(w => w === 'me' ? 'you' : esc(w)).join(' and ')} pay${extra.length === 1 && extra[0] !== 'me' ? 's' : ''} Rs 1 extra.` : `Adds up to exactly ${rs(S.total)}`; };

/* ---------- voice: say it, check it, approve it ----------
   In this design the sentences are examples. The real app will listen to the microphone. */
const SAY = [
  { l: 'English', t: 'We had biryani for six thousand rupees. I paid. Split it with Ali, Bilal and Maha.', r: { kind: 'split', what: 'Biryani', amt: 6000, names: ['Ali', 'Bilal', 'Maha'], days: 0 } },
  { l: 'Mix', t: 'Ali ne mere pandrah sau dene hain, chai ke, aik hafta ho gaya yaar.', r: { kind: 'one', what: 'Chai', amt: 1500, names: ['Ali'], days: 7 } },
  { l: 'اردو', t: 'ٹرپ پر نو ہزار لگے، میں نے دیے۔ عثمان اور حرا کے ساتھ بانٹ دو۔', r: { kind: 'split', what: 'Trip', amt: 9000, names: ['Usman', 'Hira'], days: 0 } },
  { l: 'Missing amount', t: 'Maha owes me for chai.', r: { kind: 'one', what: 'Chai', amt: 0, names: ['Maha'], days: 0 } },
];
let talk = 0;
const bloom = `<div class="bloom">${[0, 1, 2].map(i => `<span style="animation-delay:${i * -.35}s">${svg('-50 -50 100 100', gul(0, 0, 49, ...COL[[0, 1, 5][i]], C.yellow, 12))}</span>`).join('')}<b>${ico('mic')}</b></div>`;
function listen(list, pick) {
  talk++;
  over.innerHTML = `<div class="listen" role="dialog" aria-modal="true" aria-label="Say it">${round('data-act="close"', 'x', 'Close')}<h2>Just say it</h2><p>Urdu, English or a mix of both</p>${bloom}<p class="heard" aria-live="polite">“We had biryani for 6,000, split it with Ali and Maha”</p><div class="try"><small>In this design, tap an example to hear how it works</small><div class="chips">${list.map((s, i) => `<button class="chip" data-${pick}="${i}">${s.l}</button>`).join('')}</div></div></div>`;
}
async function hear(s, done) {
  const me = ++talk, el = $('.heard', over), w = s.t.split(' '); $('.listen', over).classList.add('on'); $('.listen h2', over).textContent = 'Listening';
  el.dir = 'auto'; el.textContent = '';
  for (const x of w) { if (me !== talk || !el.isConnected) return; el.textContent += x + ' '; await new Promise(r => setTimeout(r, 130)); }
  await new Promise(r => setTimeout(r, 450)); if (me === talk && el.isConnected) done();
}
function approve() {
  const h = S.heard, one = h.kind === 'one', n = h.names.length + 1, ok = h.amt && h.names.length && h.what;
  const each = !one && h.amt ? (h.amt % n ? `about ${rs(Math.floor(h.amt / n))}` : rs(h.amt / n)) + ' each, with you' : '';
  sheet(`<h2>Did I get this right?</h2><p class="quote" dir="auto">${esc(h.t)}</p>
    <div class="owe amount ${one ? 'g' : ''}"><label for="hamt">${one ? esc(h.names[0] || 'A friend') + ' owes you' : 'The whole bill'}</label><div><span>Rs</span><input id="hamt" data-heard="amt" inputmode="numeric" maxlength="11" placeholder="0" value="${h.amt ? h.amt.toLocaleString('en-US') : ''}"></div><small id="heach">${each}</small></div>
    ${h.amt ? '' : '<p class="sum bad" id="hmiss" role="status">I did not hear how much. Type it, or say it again.</p>'}
    <div><label for="hwhat">What for</label><input class="fld" id="hwhat" data-heard="what" maxlength="24" value="${esc(h.what)}"></div>
    <div><span class="lab">${one ? 'Who' : 'Split with'}</span><div class="faces">${h.names.map((f, i) => `<button ${one ? 'disabled' : `data-hrm="${i}" aria-label="Remove ${esc(f)}"`}>${flower(f, i + 1)}<span>${esc(f)}</span>${one ? '' : `<i>${ico('x')}</i>`}</button>`).join('')}</div></div>
    <button class="btn" id="hyes" data-act="yes" ${ok ? '' : 'disabled'}>Yes, make ${one ? 'the card' : 'the cards'}</button><div class="two"><button class="btn w s" data-act="say">Say it again</button><button class="btn w s" data-act="fix">Change more</button></div>`);
}
let cur = 'start';
function go(s, keep) { const y = view.scrollTop; cur = s; over.innerHTML = ''; view.innerHTML = V[s](); view.scrollTop = keep ? y : 0; talk++; if (keep) view.querySelectorAll('.body>*,.pop').forEach(e => e.style.animation = 'none'); paint();
  document.querySelectorAll('#jump button').forEach(b => b.setAttribute('aria-current', b.dataset.jump === s)); }
const again = () => go(cur, true);
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); };
const sheet = h => { over.innerHTML = `<button class="veil" data-act="close" aria-label="Close"></button><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`; $('.sheet', over).focus({ preventScroll: true }); };
const openCard = (o, from) => { Object.assign(S.card, { total: 0, days: 0, i: 0, own: false, lang: S.lang }, o, { from }); S.fstate = ''; go('card'); };

function person(i) {
  const p = S.people[i], left = p.amt - p.got, n = esc(p.n);
  const top = `<h2>${n}</h2><p class="lab">${esc(p.what)} · ${p.st === 'paid' ? rs(p.amt) + ' paid back' : rs(left) + ' left'}<br>${esc(p.note)}</p>`;
  if (p.st === 'paid') return sheet(top + `<button class="btn" data-go="cert">See the certificate</button>`);
  const part = `<div><label for="part">Got only some of it?</label><div class="join"><input class="fld" id="part" inputmode="numeric" placeholder="Rs 500" maxlength="10"><button class="btn k s" data-part="${i}">Add</button></div></div>`;
  sheet(top + (p.st === 'said' ? `<p>Check your account first. Nothing is marked paid until you say so.</p><div class="two"><button class="btn g" data-got="${i}">Got it</button><button class="btn w" data-notgot="${i}">Not received</button></div>`
    : `<button class="btn" data-remind="${i}" ${p.sent ? 'disabled' : ''}>${p.sent ? 'Reminded today. Try tomorrow.' : 'Send a funny reminder'}</button><button class="btn g" data-got="${i}">They paid me</button>`) + part);
}
function yay(p) {
  over.innerHTML = `<div class="yay" role="dialog" aria-modal="true">${Array.from({ length: 16 }, (_, i) => `<span class="fall" style="left:${(i * 37) % 100}%;animation-duration:${2.6 + (i % 5) * .5}s;animation-delay:${-(i * .7) % 4}s">${svg('-50 -50 100 100', gul(0, 0, 48, ...COL[i % 6]))}</span>`).join('')}
    <div class="run">${svg('-400 -290 800 570', art.note(true))}</div><h2>It came home!</h2><p class="lab">${esc(p.n)} paid back ${rs(p.amt)}</p><button class="btn" data-go="cert">See their certificate</button><button class="btn w" data-act="backhome">Back to my money</button></div>`;
}

const A = {
  close: () => { talk++; over.innerHTML = ''; },
  say: () => listen(SAY, 'say'), sayjoke: () => listen([{ l: 'My own joke' }], 'sayj'),
  yes() { const h = S.heard; if (h.kind === 'one') return openCard({ name: h.names[0], amt: h.amt, what: h.what, days: h.days, mood: 'sweet' }, 'one', A.keepHeard()); A.keepHeard(); go('sendlist'); },
  fix() { A.keepHeard(); go(S.heard.kind === 'one' ? 'one' : 'split'); },
  keepHeard() { const h = S.heard; if (h.kind === 'one') S.one = { name: h.names[0], amt: h.amt, what: h.what, days: h.days }; else Object.assign(S, { what: h.what, total: h.amt, friends: [...h.names], inc: true, hand: false, shares: {}, sent: {} }); },
  backhome: () => go('home'), inc: () => { S.inc = !S.inc; S.shares = {}; again(); },
  add() { const v = $('#add').value.trim(); if (!v) return toast('Type a name first'); if (S.friends.includes(v)) return toast(v + ' is already here'); S.friends.push(v); S.shares = {}; again(); $('#add').focus(); },
  onecard: () => openCard({ ...S.one }, 'one'),
  next() { S.card.i++; again(); $('canvas.card').style.animation = ''; },
  own() { const d = usable(S.card), l = d[S.card.i % d.length]; Object.assign(S.card, { own: true, h: l[0], b: l[1] }); again(); },
  ready() { S.card.own = false; again(); },
  keep() { const { h, b, lang } = S.card; if (!(h + b).trim()) return toast('Write something first'); S.mine.push({ h, b, lang }); again(); toast('Saved in My jokes'); },
  send() { const c = S.card, txt = { en: `Hi ${c.name}! I made you a card. Open it here:`, ro: `${c.name}! Aap ke liye card banaya hai. Yahan kholo:`, ur: `${c.name}! آپ کے لیے کارڈ بنایا ہے۔ یہاں کھولیں:` }[c.lang];
    sheet(`<h2>Send to ${esc(c.name)}</h2><div><label for="wa">Message with the picture</label><textarea class="fld" id="wa" rows="3" dir="auto" maxlength="300">${esc(txt)}</textarea></div><p class="safe">The private link is added at the end. Its WhatsApp preview never shows the amount.</p><button class="btn g" data-act="sent">Open WhatsApp</button><button class="btn w" data-act="save">Save picture</button>`); },
  sent() { S.sent[S.card.name] = 1; S.fl = S.card.lang; sheet(`<h2>In the real app, WhatsApp opens here</h2><p class="lab">You always press send yourself. Now see what ${esc(S.card.name)} sees.</p><button class="btn" data-go="friend">Open the friend’s page</button><button class="btn w" data-go="home">Go to my money</button>`); },
  save() { $('canvas.card').toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gimme-card.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); toast('Picture saved'); }); },
  fpaid() { S.fstate = `${esc(S.me)} has been told. Once they check, you get your certificate.`; again(); },
  ftime: () => sheet(`<h2>When can you pay?</h2><div class="chips">${['Tomorrow', 'This Sunday', 'Salary day'].map(d => `<button class="chip" data-when="${d}">${d}</button>`).join('')}</div><div><label for="dt">Or choose a date</label><input class="fld" type="date" id="dt"></div><button class="btn" data-when="On that date">Tell ${esc(S.me)}</button>`),
  fwrong: () => sheet(`<h2>What isn’t right?</h2><textarea class="fld" rows="3" maxlength="200" aria-label="What isn’t right" placeholder="I only had chai"></textarea><button class="btn" data-when="wrong">Tell ${esc(S.me)}</button>`),
  usejoke() { Object.assign(S.card, { b: S.joke, lang: 'ro' }); over.innerHTML = ''; again(); },
  sharecert: () => toast('The share menu opens here'), saved: () => toast('Saved'),
};
const D = {
  say: v => hear(SAY[v], () => { S.heard = { ...SAY[v].r, names: [...SAY[v].r.names], t: SAY[v].t }; approve(); }),
  sayj: () => { const t = 'Yaar biryani khatam, sabr bhi khatam. Ab {amt} bhej do.'; hear({ t: 'Yaar biryani khatam, sabr bhi khatam. Ab paisay bhej do.' }, () => { S.joke = t; sheet(`<h2>Use this message?</h2><p class="quote">${esc(t.replace('{amt}', rs(S.card.amt)))}</p><button class="btn" data-act="usejoke">Yes, put it on the card</button><button class="btn w" data-act="sayjoke">Say it again</button>`); }); },
  hrm: v => { S.heard.names.splice(v, 1); approve(); },
  go: v => { if (v === 'pay' && cur !== 'pay') S.from = cur; if (v === 'friend') S.fl = S.card.lang; go(v); }, act: v => A[v](),
  lang: v => { S.lang = v; again(); }, clang: v => { S.card.lang = v; S.card.i = 0; again(); }, flang: v => { S.fl = v; again(); },
  what: v => { S.what = v; again(); }, rm: v => { S.friends.splice(v, 1); S.shares = {}; again(); }, addf: v => { S.friends.push(v); S.shares = {}; again(); },
  hand: v => { S.hand = v === '1'; S.shares = {}; again(); }, days: v => { S.one.days = +v; again(); },
  card: v => { const f = S.friends[v]; openCard({ name: f, amt: split().out[f], what: S.what, total: S.total, mood: 'sweet' }, 'sendlist'); },
  mood: v => { S.card.mood = v; S.card.i = 0; again(); }, mine: v => { Object.assign(S.card, S.mine[v], { own: true }); again(); },
  ins: v => { const t = $('#cb'), a = t.selectionStart, s = t.value; if (s.length + v.length > 140) return toast('No room left'); t.value = s.slice(0, a) + v + s.slice(t.selectionEnd); t.focus(); t.selectionStart = t.selectionEnd = a + v.length; S.card.b = t.value; paint(); },
  copy: v => { navigator.clipboard?.writeText(S.pay[v][1]).catch(() => {}); toast(T[S.fl].copied); },
  when: v => { S.fstate = v === 'wrong' ? `${esc(S.me)} will see your message.` : `${esc(S.me)} knows you need more time.`; again(); },
  person: v => person(v), got: v => { const p = S.people[v]; Object.assign(p, { got: p.amt, st: 'paid', note: 'Paid just now' }); go('home'); yay(p); },
  notgot: v => { Object.assign(S.people[v], { st: 'wait', note: 'You have not received it yet' }); go('home', true); toast('Okay. Still waiting.'); },
  part: v => { const p = S.people[v], n = num($('#part').value), left = p.amt - p.got; if (!n) return toast('Type an amount'); if (n > left) return toast(`Only ${rs(left)} is left`); if (n === left) return D.got(v); p.got += n; p.st = 'wait'; p.note = 'Paid some of it'; go('home', true); toast(`${rs(n)} added`); },
  remind: v => { const p = S.people[v]; p.sent = 1; openCard({ name: p.n, amt: p.amt - p.got, what: p.what, days: p.n === 'Ali' ? 12 : 0, mood: 'drama' }, 'home'); },
  jump: v => { $('#jump').classList.remove('on'); $('#jumpBtn').setAttribute('aria-expanded', false); $('#board').hidden = v !== 'board'; if (v === 'board') showBoard(); else if (v === 'voice') { go('home'); A.say(); } else go(v); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.id === 'swipe') return b._drag || A.send();
  if (b.id === 'jumpBtn') { const on = $('#jump').classList.toggle('on'); return b.setAttribute('aria-expanded', on); }
  for (const k in b.dataset) if (D[k]) return D[k](b.dataset[k]);
});
// Swipe to send. A plain tap or the keyboard works too.
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('#swipe'); if (!b) return; const k = $('.knob', b), x = e.clientX, max = b.clientWidth - k.offsetWidth - 12; let d = 0;
  const mv = m => { d = Math.max(0, Math.min(max, m.clientX - x)); b.style.setProperty('--x', d + 'px'); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); b.style.setProperty('--x', '0px'); b._drag = d > 6; if (d > max * .6) A.send(); setTimeout(() => b._drag = false, 60); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') A.close(); if (e.key === 'Enter' && e.target.id === 'add') A.add(); });
const money = t => { const n = num(t.value); t.value = n ? n.toLocaleString('en-US') : ''; return n; };
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, nx = $('#next');
  if (d.in === 'total') { S.total = money(t); S.shares = {}; } else if (d.in) S[d.in] = t.value.trim();
  if (d.in === 'what') document.querySelectorAll('[data-what]').forEach(b => b.setAttribute('aria-pressed', false));
  if (d.one) S.one[d.one] = d.one === 'amt' ? money(t) : t.value.trim();
  if (d.own) { S.card[d.own] = t.value; paint(); }
  if (nx && cur === 'split') nx.disabled = !(S.total && S.friends.length);
  if (nx && cur === 'one') nx.disabled = !(S.one.name && S.one.amt && S.one.what);
  if (d.share) { const w = split().who[d.share]; setShare(w, num(t.value)); const { who, out } = split();
    view.querySelectorAll('[data-share]').forEach(e => { const v = out[who[e.dataset.share]]; if (e.type === 'range') { e.value = v; e.style.setProperty('--v', v / S.total * 100 + '%'); } else if (e !== t || num(t.value) > S.total) e.value = v.toLocaleString('en-US'); });
    $('#sum').innerHTML = sumText(); view.querySelectorAll('[data-hand]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hand === '1')); }
  if (d.heard) { const h = S.heard; h[d.heard] = d.heard === 'amt' ? money(t) : t.value.trim(); $('#hyes').disabled = !(h.amt && h.what && h.names.length); if (h.amt) $('#hmiss')?.remove(); const n = h.names.length + 1; if (h.kind === 'split') $('#heach').textContent = h.amt ? (h.amt % n ? 'about ' : '') + rs(Math.floor(h.amt / n)) + ' each, with you' : ''; }
});

/* ---------- design-only helpers ---------- */
$('#jump').innerHTML = `<p>Design only, with sample data. Tap any screen, or just use the app.</p>` + [['board', 'All cards'], ['start', 'First screen'], ['split', 'Split a bill'], ['shares', 'Who pays what'], ['sendlist', 'Time to ask'], ['one', 'One friend owes me'], ['card', 'Card maker'], ['friend', 'Friend’s page'], ['home', 'My money'], ['cert', 'Certificate'], ['pay', 'Settings'], ['voice', 'Voice']].map(([k, l]) => `<button data-jump="${k}">${l}</button>`).join('');
function showBoard() {
  const base = { name: 'Ali', amt: 1500, what: 'Biryani', days: 12, i: 0 };
  const all = [...Object.keys(MOOD).map(m => [MOOD[m] + ', English', { ...base, mood: m, lang: 'en' }]), ['Sweet, Roman Urdu', { ...base, mood: 'sweet', lang: 'ro' }], ['Drama, Urdu', { ...base, mood: 'drama', lang: 'ur' }]];
  $('#board').innerHTML = `<h1>All cards</h1><div>${all.map(a => `<figure><canvas class="card"></canvas><figcaption>${a[0]}</figcaption></figure>`).join('')}<figure><canvas class="card"></canvas><figcaption>Certificate</figcaption></figure></div>`;
  const cv = $('#board').querySelectorAll('canvas'); all.forEach((a, i) => drawCard(cv[i], cardData(a[1]))); drawCard(cv[all.length], cert());
}
go('start');
