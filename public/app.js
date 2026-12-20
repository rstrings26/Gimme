import { C, svg, art, gul, COL, moodArt, MOODS, drawCard } from './art.js';
import { money, whatIn, usable, cardData, certData } from './lines.js';
import { T, LANGS, friendMsg } from './i18n.js';
import { split, setShare, num } from './money.js';

const $ = (s, r = document) => r.querySelector(s), view = $('#view'), over = $('#over'), phone = $('#phone');
const DAY = 86400000, MOOD = ['sweet', 'drama', 'mum', 'notice', 'straight'], PRE = ['Biryani', 'Trip', 'Rent'], PAYK = ['easypaisa', 'jazzcash', 'raast', 'bank'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const uid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');

/* ---------- what the app knows ---------- */
const link = location.pathname.startsWith('/c/') ? location.pathname.slice(3) : null; // a friend opened a card
let lang = read('g.lang', 'en'); if (!Object.hasOwn(LANGS, lang)) lang = 'en';
let token = read('g.token', null), S = link ? null : read('g.state', null), F = null, wait = false, installer = null;
const newBill = () => ({ id: uid(), what: 'Biryani', total: 0, friends: [], inc: true, hand: false, fixed: {} });
const newOne = () => ({ id: uid(), name: '', amt: 0, what: 'Biryani', days: 0 });
const W = { bill: newBill(), one: newOne(), mine: [], cards: {}, ...read('g.draft', {}) }; // everything typed is kept on the phone
const keep = () => write('g.draft', W);
const pals = () => S?.friends || [], owing = () => S?.owe || [], pal = id => pals().find(f => f.id === id);
/** A typed or spoken name is tied to a Gimme friend only when exactly one has that name. It is always shown on screen. */
const match = n => { const l = pals().filter(f => f.name.trim().toLowerCase() === n.trim().toLowerCase()); return l.length === 1 ? l[0] : null; };
const debts = () => S?.debts || [], find = id => debts().find(d => d.id === id);
const raw = (k, v = {}) => { const s = T[k]; return s ? s[{ en: 0, ro: 1, ur: 2 }[lang]].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '') : k; };
const t = (k, v = {}) => raw(k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, esc(b)])));
const rs = n => money(n, lang), left = d => d.amt - d.got, owed = () => debts().reduce((a, d) => a + (d.st === 'paid' ? 0 : left(d)), 0);
const days = d => Math.max(0, Math.floor((Date.now() - d.since) / DAY));
const date = s => new Date(s + 'T12:00').toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short' });
const clock = ts => new Date(ts).toLocaleTimeString(lang === 'ur' ? 'ur-PK' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
const dayName = ts => { const k = x => new Date(x).toDateString(); return k(ts) === k(Date.now()) ? raw('today') : k(ts) === k(Date.now() - DAY) ? raw('yesterday') : new Date(ts).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short' }); };
const when = ts => `${dayName(ts)} ${clock(ts)}`;
const what = w => PRE.includes(w) ? raw(w) : lang === 'ur' ? whatIn(w, 'ur') : w;

async function api(method, path, body, ms = 20000) {
  let res;
  try { res = await fetch('/api/' + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) }); }
  catch { throw Object.assign(Error('net'), { code: 'net' }); }
  const j = await res.json().catch(() => ({ error: 'server' }));
  if (res.ok && !j.error) return j;
  if (j.error === 'signin' && token) { token = S = null; localStorage.removeItem('g.token'); localStorage.removeItem('g.state'); go('start', null, true); }
  throw Object.assign(Error(j.error), { code: j.error });
}
const set = s => { S = s; write('g.state', s); return s; };
const act = async (...a) => set(await api(...a));
async function loadFriend() {
  const first = !F, before = JSON.stringify(F);
  try { F = await api('GET', 'card/' + link); wait = false; if (first) { lang = read('g.f.' + link, F.card?.lang || 'en'); tellSeen(); } }
  catch (e) { if (e.code === 'gone') F = 0; else if (first) wait = 'net'; else return; }
  if ((first || before !== JSON.stringify(F)) && !over.firstChild) again();
}
/** The card counts as opened only when it is really on a screen. */
let told1 = false;
function tellSeen() { if (!link || !F || F.own || told1 || document.visibilityState !== 'visible') return; told1 = true; api('POST', 'card/' + link, { act: 'seen' }).catch(() => { told1 = false; }); }
async function refresh() {
  if (link) return loadFriend();
  if (!token) return;
  const key = () => JSON.stringify([S?.debts, S?.me, S?.friends, S?.owe]), before = key(), was = wait;
  try { await act('GET', 'state'); wait = false; } catch (e) { if (e.code !== 'net') return; wait = true; }
  if (cur.s === 'chat') return loadChat();
  if (['home', 'sendlist', 'cert', 'chats'].includes(cur.s) && (before !== key() || was !== wait) && !over.firstChild) again();
}
let tt; const toast = (m, ms = 2800) => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); };
const oops = e => { if (e.code === 'quiet') return; if (!e.code) console.error(e); toast(raw(T['e_' + e.code] ? 'e_' + e.code : e.code === 'today' ? 'tomorrowAgain' : 'e_server'), 4500); if (['today', 'paid', 'missing'].includes(e.code)) refresh(); };
/** One press, one action: more presses are ignored until it finishes. */
async function once(b, fn) {
  if (b?.getAttribute('aria-busy')) return; b?.setAttribute('aria-busy', 'true');
  try { return await fn(); } catch (e) { oops(e); } finally { b?.removeAttribute('aria-busy'); }
}

/* ---------- parts ---------- */
const I = { back: 'M15 5l-7 7 7 7', go: 'M5 12h14M13 6l6 6-6 6', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4Z', split: 'M12 3v18M12 8H5M5 8l3-3M5 8l3 3M12 16h7M19 16l-3-3M19 16l-3 3', one: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20c1-4 4-5 8-5s7 1 8 5', mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5 11a7 7 0 0 0 14 0M12 18v3', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', save: 'M12 4v11M7 10.5l5 5 5-5M5 20h14', chat: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 11h.01M12 11h.01M16 11h.01', dots: 'M5 12h.01M12 12h.01M19 12h.01' };
const ico = k => `<svg class="i i-${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const tone = n => [...n].reduce((a, c) => a + c.codePointAt(0), 0) % 6;
const flower = (n, i = tone(n)) => `<span class="flower" aria-hidden="true">${svg('-50 -50 100 100', gul(0, 0, 49, ...COL[i % 6], C.white, 8))}<b>${esc(([...n.trim()][0] || '?').toUpperCase())}</b></span>`;
const seg = (k, now, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-${k}="${v}" ${v === 'ur' ? 'lang="ur"' : ''} aria-pressed="${v === now}">${l}</button>`).join('')}</div>`;
const langs = Object.entries(LANGS);
const rnd = (attr, icon, label, cls = '') => `<button class="rnd ${cls}" ${attr} aria-label="${label}">${ico(icon)}</button>`;
const head = (title, right = '<span class="rnd ghost"></span>') => `<header class="top">${rnd('data-act="back"', 'back', t('back'))}<h1>${title}</h1>${right}</header>`;
const garden = `<div class="garden" aria-hidden="true">${[[8, 60, 62, 0], [27, 78, 88, 1], [52, 70, 54, 5], [70, 82, 94, 2], [91, 62, 66, 3], [11, 13, 40, 4]].map(([x, y, s, c], i) => `<span style="left:${x}%;top:${y}%;width:${s}px;animation-delay:${i * -.7}s">${svg('-50 -50 100 100', gul(0, 0, 48, ...COL[c]))}</span>`).join('')}</div>`;
const unread = () => pals().reduce((a, f) => a + f.unread, 0), dot = n => n ? `<i class="dot">${n > 99 ? '99+' : n}</i>` : '';
const tab = ([s, i, l], on) => `<button data-go="${s}" ${s === on ? 'aria-current="page"' : ''}>${ico(i)}<span>${t(l)}</span>${s === 'chats' ? dot(unread()) : ''}</button>`;
const onG = n => match(n) ? `<small class="ong">${t('onG')}</small>` : '';
const nav = on => `<nav class="nav">${[['home', 'home', 'home'], ['chats', 'chat', 'chats']].map(n => tab(n, on)).join('')}<button class="fab" data-act="say" aria-label="${t('say')}">${ico('mic')}</button>${[['split', 'split', 'split'], ['pay', 'gear', 'settings']].map(n => tab(n, on)).join('')}</nav>`;
const canvas = (k, label, cls = '') => `<canvas class="card ${cls}" data-c="${k}" width="1080" height="1350" role="img" aria-label="${esc(label)}"></canvas>`;
const amountBox = (id, label, value, key, extra = '', cls = '') => `<div class="owe amount ${cls}"><label for="${id}">${label}</label><div dir="ltr"><span>Rs</span><input id="${id}" ${key} inputmode="numeric" autocomplete="off" maxlength="11" value="${value ? value.toLocaleString('en-US') : ''}" placeholder="0"></div>${extra}</div>`;

/* ---------- the card being made ---------- */
const cardOf = d => W.cards[d.id] ||= { mood: d.card?.mood || (days(d) >= 5 ? 'drama' : 'sweet'), lang: d.card?.lang || lang, i: d.card ? Math.floor(Math.random() * 8) : 0, own: false, h: '', b: '' };
const facts = d => ({ name: d.name, amt: left(d), what: d.what, days: days(d), from: S.me.name });
function wording(d) { const c = cardOf(d); if (c.own) return { mood: c.mood, lang: c.lang, h: c.h, b: c.b }; const l = usable(c.mood, c.lang, facts(d)), [h, b] = l[c.i % l.length]; return { mood: c.mood, lang: c.lang, h, b }; }
const PLAIN = { mood: 'straight', lang: 'en', h: 'Hi {name}', b: 'Your share for {what} is {amt}. Thank you!' };
const friendCard = () => cardData(F.card || PLAIN, { name: F.name, amt: F.amt - F.got, what: F.what, days: days(F), from: F.from });
const paint = () => view.querySelectorAll('canvas[data-c]').forEach(cv => {
  const k = cv.dataset.c, d = find(cur.a);
  drawCard(cv, k === 'friend' ? friendCard() : k === 'fcert' ? certData(F.name, lang) : k === 'cert' ? certData(d.name, d.card?.lang || lang) : cardData(wording(d), facts(d)));
});
const picture = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));

/* ---------- splitting ---------- */
const who = () => [...(W.bill.inc ? ['me'] : []), ...W.bill.friends.map((_, i) => 'f' + i)];
const nm = w => w === 'me' ? raw('you') : W.bill.friends[+w.slice(1)];
const shares = () => split(W.bill.total, who(), W.bill.hand ? W.bill.fixed : {});
const sumText = () => { const { extra } = shares(); return extra.length ? t('extra', { n: extra.map(nm).join(', ') }) : t('exact', { a: rs(W.bill.total) }); };

/* ---------- notifications and home screen ---------- */
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushOn = () => canPush && S?.me.push && Notification.permission === 'granted';
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function subscribe() {
  const reg = await navigator.serviceWorker.ready, { key } = await api('GET', 'key');
  let sub = await reg.pushManager.getSubscription();
  const same = sub && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey || []))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === key;
  if (sub && !same) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
  await act('POST', 'push', { sub: sub.toJSON() });
}
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const installRow = () => standalone ? '' : `<button class="item" data-act="install"><span class="n"><b>${t('install')}</b><small>${t('installS')}</small></span>${ico('go')}</button>`;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });

/* ---------- screens ---------- */
const tip = () => {
  const some = debts().some(d => d.sent);
  const p = debts().length && !PAYK.some(k => S.me.pay[k]) ? ['data-go="pay"', 'addPay', 'addPayS'] : some && canPush && !pushOn() && Notification.permission !== 'denied' ? ['data-act="notify"', 'notif', 'notifS'] : some && installer ? ['data-act="install"', 'install', 'installS'] : null;
  return tipRow(p);
};
const tipRow = p => {
  return p ? `<button class="item tip" ${p[0]}><span class="n"><b>${t(p[1])}</b><small>${t(p[2])}</small></span>${ico('go')}</button>` : '';
};
const OWE = { wait: 'toPay', said: 'youSaid', time: 'youTime', dispute: 'youWrong' };
const oweRows = l => l.map(d => `<button class="item" data-open="${esc(d.link)}">${flower(d.name)}<span class="n"><b dir="auto">${esc(d.name)}</b><small>${esc(what(d.what))}</small></span><span class="amt"><b>${rs(left(d))}</b><span class="st ${d.st}">${t(OWE[d.st])}</span></span></button>`).join('');
const stat = d => d.st === 'wait' ? !d.sent ? 'ready' : d.seen ? 'opened' : 'wait' : d.st;
const RANK = { said: 0, dispute: 1, time: 2, wait: 3, paid: 9 };
const V = {
  start: () => `<div class="scr start"><div class="hero big"><div>${rnd('data-go="pay"', 'gear', t('settingsL'))}</div><h1 class="word" lang="en" dir="ltr">Gimme</h1>${garden}<div class="bird" aria-hidden="true">${svg('-330 -230 720 450', art.bird())}</div></div>
    <div class="body"><p class="lead"><em>${t('lead')}</em> ${t('tag')}</p>
      <div class="two tiles"><button class="tile t1" data-go="split">${svg('-190 -150 380 260', art.biryani())}<b>${t('splitBill')}</b><small>${t('splitS')}</small></button>
      <button class="tile t2" data-go="one">${svg('-400 -260 830 520', art.note())}<b>${t('oneOwes')}</b><small>${t('oneS')}</small></button></div>
      <button class="say" data-act="say"><span class="knob">${ico('mic')}</span><span><b>${t('say')}</b><small>${t('sayS')}</small></span></button>
      <button class="btn w" data-go="chats">${ico('chat')}${t('chatFr')}</button>
      ${debts().length ? `<button class="link" data-go="home">${t('myMoney')} <b>${rs(owed())}</b></button>` : token ? '' : `<button class="link" data-act="haveCode">${t('haveCode')}</button>`}</div></div>`,

  home() {
    const name = S?.me.name || '', hi = plus => `<div class="hi">${flower(name || '?', 1)}<div><small>${t('salam')}</small><b dir="auto">${esc(name)}</b></div>${plus}</div>`;
    const mineToPay = owing().length ? `<h2>${t('youOwe')}</h2><div class="list">${oweRows(owing())}</div>` : '';
    if (!debts().length) return `<div class="scr"><div class="body first">${hi('')}${mineToPay}<div class="empty">${svg('-400 -260 830 520', art.note(true))}<h2>${t('emptyH')}</h2><p>${t('emptyB')}</p><button class="btn" data-go="split">${t('splitBill')}</button><button class="btn w" data-go="one">${t('oneOwes')}</button></div></div>${nav('home')}</div>`;
    const open = debts().filter(d => d.st !== 'paid'), list = [...debts()].sort((a, b) => RANK[a.st] - RANK[b.st] || (a.st === 'paid' ? b.updated - a.updated : b.created - a.created));
    const line = d => d.st === 'time' ? t('until', { d: date(d.until) }) : d.st === 'dispute' ? `“${esc(d.note)}”` : days(d) < 1 ? t('today') : days(d) === 1 ? t('yesterday') : t('daysAgo', { n: days(d) });
    return `<div class="scr"><div class="body first">${hi(rnd('data-go="start"', 'plus', t('startNew')))}
      ${wait ? `<p class="sum bad" role="status">${t('offline')}</p>` : ''}
      <div class="owe"><div class="pic" aria-hidden="true">${svg('-190 -150 380 260', art.biryani())}</div><span>${t('out')}</span><strong>${rs(owed())}</strong><div class="stack">${open.slice(0, 4).map(d => flower(d.name)).join('')}<small>${t('nFriends', { n: open.length })}</small></div><button class="btn k" data-go="split">${t('splitBill')}</button><button class="rnd k corner" data-go="one" aria-label="${t('oneOwes')}">${ico('go')}</button></div>
      ${tip()}${mineToPay}<h2>${t('whoOwes')}</h2>
      <div class="list">${list.map(d => `<button class="item" data-person="${esc(d.id)}">${flower(d.name)}<span class="n"><b dir="auto">${esc(d.name)}</b><small>${esc(what(d.what))} · ${line(d)}</small></span><span class="amt"><b>${rs(d.st === 'paid' ? d.amt : left(d))}</b><span class="st ${d.st}">${t(stat(d))}</span>${d.got && d.st !== 'paid' ? `<small>${t('gotSome', { a: rs(d.got) })}</small>` : ''}</span></button>`).join('')}</div></div>${nav('home')}</div>`;
  },

  split() {
    const b = W.bill, more = [...new Set([...pals().map(f => f.name), ...debts().map(d => d.name)])].filter(n => !b.friends.includes(n)).slice(0, 8);
    return `<div class="scr">${head(t('splitBill'), rnd('data-act="say"', 'mic', t('say'), 'r'))}<div class="body">
      ${amountBox('total', t('wholeBill'), b.total, 'data-in="total"')}
      <div><label for="what">${t('whatWas')}</label><div class="chips">${PRE.map(w => `<button class="chip" data-what="${w}" aria-pressed="${b.what === w}">${t(w)}</button>`).join('')}</div><input class="fld" id="what" data-in="what" maxlength="24" dir="auto" autocomplete="off" placeholder="${t('typeOwn')}" value="${PRE.includes(b.what) ? '' : esc(b.what)}"></div>
      <div><label for="add">${t('whoShares')}</label><div class="faces">${b.friends.map((f, i) => `<button data-rm="${i}" aria-label="${t('remove', { n: f })}">${flower(f)}<span>${esc(f)}</span>${onG(f)}<i>${ico('x')}</i></button>`).join('')}${more.map(f => `<button class="off" data-addf="${esc(f)}" aria-label="${t('add', { n: f })}">${flower(f)}<span>${esc(f)}</span>${onG(f)}<i>${ico('plus')}</i></button>`).join('')}</div>
        <div class="join"><input class="fld" id="add" maxlength="40" dir="auto" autocomplete="off" enterkeyhint="done" placeholder="${t('addName')}">${rnd('data-act="add"', 'plus', t('addFriend'), 'k')}</div></div>
      <div class="push"><button class="btn" data-act="toShares" id="next" ${b.total && b.friends.length && b.what ? '' : 'disabled'}>${t('splitIt')}</button></div></div></div>`;
  },

  shares() {
    const b = W.bill; if (!b.total || !b.friends.length) return V.split();
    const { out } = shares();
    return `<div class="scr"><div class="hero">${head(t('whoPays'))}<strong>${rs(b.total)}</strong><span>${esc(what(b.what))}</span></div><div class="body">
      <div class="flex">${seg('hand', b.hand ? '1' : '0', [['0', t('equally')], ['1', t('byHand')]])}</div>
      ${who().map(w => `<div class="share" style="--c:${COL[w === 'me' ? 0 : tone(nm(w))][0]}">${flower(nm(w), w === 'me' ? 0 : undefined)}<b class="nm" dir="auto">${esc(nm(w))}${w === 'me' ? ` <small>${t('already')}</small>` : ''}</b><span class="rsin" dir="ltr">Rs<input inputmode="numeric" autocomplete="off" maxlength="11" aria-label="${t('shareOf', { n: nm(w) })}" data-share="${w}" value="${out[w].toLocaleString('en-US')}"></span><input type="range" dir="ltr" min="0" max="${b.total}" step="1" aria-label="${t('shareOf', { n: nm(w) })}" data-share="${w}" value="${out[w]}" style="--v:${out[w] / b.total * 100}%"></div>`).join('')}
      <button class="sw" role="switch" aria-checked="${b.inc}" data-act="inc">${t('countMe')}<i></i></button>
      <p class="sum" id="sum" role="status">${sumText()}</p>
      <div class="dock"><button class="btn" id="next" data-act="makeBill">${t('makeCards')}</button></div></div></div>`;
  },

  sendlist(bill) {
    const list = debts().filter(d => d.bill === bill);
    return `<div class="scr"><div class="hero">${head(t('timeToAsk'))}<strong>${t('cardsReady', { n: list.length })}</strong><span>${t('onlyOwn')}</span></div><div class="body">
      <div class="list">${list.map(d => `<div class="item">${flower(d.name)}<span class="n"><b dir="auto">${esc(d.name)}</b><small>${rs(d.amt)}${pal(d.friend) ? ` · ${t('onG')}` : ''}</small></span><button class="btn s ${d.sent ? 'w' : 'k'}" data-card="${esc(d.id)}">${t(d.sent ? 'sent' : 'send')}</button></div>`).join('')}</div>
      ${tip()}<div class="push"><button class="btn w" data-go="home">${t('done')}</button></div></div></div>`;
  },

  one() {
    const o = W.one;
    return `<div class="scr">${head(t('oneOwes'), rnd('data-act="say"', 'mic', t('say'), 'r'))}<div class="body">
      ${amountBox('oamt', t('howMuch'), o.amt, 'data-one="amt"', '', 'g')}
      <div><label for="oname">${t('who')}</label><input class="fld" id="oname" data-one="name" maxlength="40" dir="auto" autocomplete="off" value="${esc(o.name)}" placeholder="${t('friendName')}">${pals().length ? `<div class="chips under">${pals().slice(0, 8).map(f => `<button class="chip" dir="auto" data-pick="${esc(f.name)}" aria-pressed="${match(o.name)?.id === f.id}">${esc(f.name)}</button>`).join('')}</div>` : ''}</div>
      <div><label for="owhat">${t('whatFor')}</label><input class="fld" id="owhat" data-one="what" maxlength="24" dir="auto" autocomplete="off" value="${esc(o.what)}" placeholder="${t('Biryani')}"></div>
      <div><span class="lab">${t('since')}</span><div class="chips">${[0, 1, 7, 14, 30].map(d => `<button class="chip" data-days="${d}" aria-pressed="${o.days === d}">${t('d' + d)}</button>`).join('')}</div></div>
      <div class="push"><button class="btn" id="next" data-act="makeOne" ${o.name && o.amt && o.what ? '' : 'disabled'}>${t('makeCard')}</button></div></div></div>`;
  },

  card(id) {
    const d = find(id); if (!d) return V.home();
    const c = cardOf(d), rtl = c.lang === 'ur' ? 'dir="rtl" lang="ur"' : 'dir="ltr"';
    return `<div class="scr">${head(t('cardFor', { n: d.name }), rnd('data-act="savePic"', 'save', t('savePic')))}<div class="body">
      ${canvas('card', raw('cardPic'), 'pop fitc')}
      <div class="moods">${MOOD.map(k => `<button data-mood="${k}" style="--m:${MOODS[k].ui}" aria-pressed="${c.mood === k}"><span>${svg(...moodArt[k])}</span>${t(k)}</button>`).join('')}</div>
      <div class="flex" dir="ltr" role="group" aria-label="${t('cardLang')}">${seg('clang', c.lang, langs)}</div>
      ${c.own ? `<div class="panel"><div><label for="ch">${t('bigWords')}</label><input class="fld" id="ch" data-own="h" maxlength="28" autocomplete="off" ${rtl} value="${esc(c.h)}"></div>
        <div><label for="cb">${t('yourMsg')}</label><textarea class="fld" id="cb" data-own="b" rows="3" maxlength="160" ${rtl}>${esc(c.b)}</textarea>
        <div class="chips">${rnd('data-act="sayJoke"', 'mic', t('sayMsg'), 'r')}${[['{name}', 'theirName'], ['{amt}', 'amount'], ['{what}', 'whatForS']].map(([k, l]) => `<button class="chip" data-ins="${k}">+ ${t(l)}</button>`).join('')}</div></div>
        <div class="two"><button class="btn w s" data-act="ready">${t('readyMade')}</button><button class="btn k s" data-act="keepJoke">${t('saveJoke')}</button></div></div>`
        : `<div class="two"><button class="btn w s" data-act="next">${t('nextJoke')}</button><button class="btn w s" data-act="own">${t('writeOwn')}</button></div>`}
      ${W.mine.length ? `<div><span class="lab">${t('myJokes')}</span><div class="chips">${W.mine.map((m, i) => `<button class="chip" dir="auto" data-mine="${i}">${esc(m.h || [...m.b].slice(0, 18).join(''))}</button>`).join('')}</div></div>` : ''}
      <div class="dock">${d.canSend ? `<button class="swipe" id="swipe" dir="ltr"><span class="knob">${ico('go')}</span><b dir="auto">${t('swipe')}</b><i aria-hidden="true">›››</i></button>` : `<button class="btn" disabled>${t('tomorrowAgain')}</button>`}</div></div></div>`;
  },

  chats() {
    const list = [...pals()].sort((a, b) => (b.last?.at || b.created) - (a.last?.at || a.created));
    const line = f => !f.last ? t('sayHi', { n: f.name }) : f.last.kind === 'text' ? `${f.last.mine ? `${t('you')}: ` : ''}${esc([...f.last.body].slice(0, 60).join(''))}` : f.last.kind === 'card' ? t('k_card') : kindText(f.last.mine, f.last.kind, JSON.parse(f.last.body), f.name);
    const add = `<button class="btn${list.length ? ' w' : ''}" data-act="addFriend">${t('addF')}</button>`;
    return `<div class="scr"><div class="body first"><h1 class="title">${t('chats')}</h1>
      ${list.length ? `${canPush && !pushOn() && Notification.permission !== 'denied' ? tipRow(['data-act="notify"', 'notif', 'newMsgS']) : ''}<div class="list">${list.map(f => `<button class="item" data-chat="${esc(f.id)}">${flower(f.name)}<span class="n"><b dir="auto">${esc(f.name)}</b><small class="one" dir="auto">${line(f)}</small></span><span class="amt"><small>${f.last ? esc(dayName(f.last.at) === raw('today') ? clock(f.last.at) : dayName(f.last.at)) : ''}</small>${dot(f.unread)}</span></button>`).join('')}</div>${add}`
        : `<div class="empty">${svg('-330 -230 720 450', art.bird())}<h2>${t('noChatH')}</h2><p>${t('addFS')}</p>${add}</div>`}</div>${nav('chats')}</div>`;
  },

  chat(id) {
    const f = pal(id); if (!f) return V.chats();
    return `<div class="scr chat">${head(`<span dir="auto">${esc(f.name)}</span>`, rnd('data-act="palMenu"', 'dots', t('rmF')))}<div class="body"><div id="msgs" role="log" aria-live="polite">${chatBody(id)}</div>
      <div class="dock"><div class="say2">${rnd('data-act="askMoney"', 'plus', t('askMoney'), 'k')}<textarea class="fld" id="cmsg" rows="1" maxlength="1000" dir="auto" enterkeyhint="send" aria-label="${t('typeMsg')}" placeholder="${t('typeMsg')}">${esc(W.chat?.[id])}</textarea><button class="rnd r" id="csend" data-act="chatSend" aria-label="${t('send')}">${ico('go')}</button></div></div></div></div>`;
  },

  cert(id) {
    const d = find(id); if (!d) return V.home();
    return `<div class="scr">${head(t('certTitle', { n: d.name }))}<div class="body">${canvas('cert', certData(d.name, lang).b, 'pop')}
      <button class="btn" data-act="sendCert">${t('sendCert')}</button><button class="btn w" data-act="savePic">${t('savePic')}</button><p class="safe">${t('certSafe')}</p></div></div>`;
  },

  pay() {
    const p = { ...S?.me.pay, ...W.pay };
    return `<div class="scr">${head(t('settings'))}<div class="body"><div><span class="lab">${t('appLang')}</span><div class="flex" dir="ltr">${seg('lang', lang, langs)}</div></div>
      ${token ? `<h2>${t('howPay')}</h2>${[...PAYK, 'title'].map(k => `<div><label for="p-${k}">${t(k)}</label><input class="fld" id="p-${k}" data-pay="${k}" maxlength="60" autocomplete="off" dir="${k === 'title' ? 'auto' : 'ltr'}" ${k === 'bank' || k === 'title' ? '' : 'inputmode="tel"'} value="${esc(p[k])}"></div>`).join('')}
      <p class="safe">${t('paySafe')}</p><div><label for="pname">${t('yourName')}</label><input class="fld" id="pname" data-pay="_name" maxlength="40" dir="auto" autocomplete="off" value="${esc(W.pay?._name ?? S?.me.name)}"></div>
      <button class="btn" data-act="savePay">${t('save')}</button>
      <div class="list">${canPush ? `<button class="item" data-act="notify"><span class="n"><b>${t('notif')}</b><small>${t('notifS')}</small></span><span class="st ${pushOn() ? 'paid' : ''}">${t(pushOn() ? 'isOn' : 'turnOn')}</span></button>` : ''}
        ${installRow()}
        <button class="item" data-act="move"><span class="n"><b>${t('otherPhone')}</b><small>${t('otherS')}</small></span>${ico('go')}</button>
        <button class="item" data-act="delAcc"><span class="n"><b class="red">${t('delAcc')}</b></span>${ico('go')}</button></div>`
      : `<button class="btn w" data-act="haveCode">${t('haveCode')}</button>${standalone ? '' : `<div class="list">${installRow()}</div>`}`}</div>${token ? nav('pay') : ''}</div>`;
  },

  friend() {
    const mid = h => `<div class="scr"><div class="body center"><div class="empty">${h}</div></div></div>`;
    if (F === 0) return mid(`${svg('-400 -260 830 520', art.note())}<h2>${t('gone')}</h2><p>${t('goneS')}</p><button class="btn" data-act="toApp">${t('makeOwn')}</button>`);
    if (!F) return mid(`<div class="${wait ? '' : 'hop'}">${svg('-330 -230 720 450', art.bird())}</div><h2 role="status">${t(wait ? 'e_net' : 'opening')}</h2>${wait ? `<button class="btn" data-act="retry">${t('retry')}</button>` : ''}`);
    const n = F.from, sw = `<div class="flex" dir="ltr">${seg('flang', lang, langs)}</div>`;
    const join = F.chat ? `<button class="btn w" data-act="fChat">${t('chatN', { n })}</button>` : F.own || F.taken ? '' : `<div class="panel"><h2>${t('joinH')}</h2><p>${t('joinS', { n })}</p><button class="btn k" data-act="fJoin">${t('joinB', { n })}</button></div>`;
    if (F.st === 'paid') return `<div class="scr"><div class="body first"><div class="big"><h2>${t('youDid')}</h2><p>${t('youDidS', { n })}</p></div>${canvas('fcert', certData(F.name, lang).b, 'pop')}
      <button class="btn" data-act="showOff">${t('showOff')}</button><button class="btn w" data-act="toApp">${t('makeOwn')}</button><p class="safe">${t('certSafe')}</p>${join}${sw}</div></div>`;
    const told = F.st === 'said' ? t('toldPaid', { n }) : F.st === 'time' ? t('toldTime', { n, d: date(F.until) }) : F.st === 'dispute' ? t('toldWrong', { n, w: F.note }) : '', pays = PAYK.filter(k => F.pay[k]);
    return `<div class="scr"><div class="body first">${canvas('friend', friendCard().b)}
      <div class="owe"><span>${t('asks', { n })}</span><strong>${rs(F.amt - F.got)}</strong><div class="facts"><span>${t('forL')}</span><b dir="auto">${esc(what(F.what))}</b>${F.total ? `<span>${t('wholeBill')}</span><b>${rs(F.total)}</b><span>${t('share')}</span><b>${rs(F.amt)}</b>` : ''}${F.got ? `<span>${t('backAlready')}</span><b>${rs(F.got)}</b>` : ''}</div></div>
      ${told ? `<p class="sum" id="told" role="status">${told}</p>` : ''}
      <h2>${t('howTo', { n })}</h2>${pays.length ? `<div class="list">${pays.map(k => `<div class="item pay"><span class="n"><small>${t(k)}</small><b dir="ltr">${esc(F.pay[k])}</b></span><button class="btn w s" data-copy="${k}">${t('copy')}</button></div>`).join('')}${F.pay.title ? `<div class="item pay"><span class="n"><small>${t('title')}</small><b dir="auto">${esc(F.pay.title)}</b></span></div>` : ''}</div>` : `<p class="sum bad">${t('noPay', { n })}</p>`}
      ${F.st === 'said' ? '' : `<button class="btn g" data-act="fPaid">${t('ivePaid')}</button>`}<div class="two"><button class="btn w" data-act="fTime">${t('needTime')}</button><button class="btn w" data-act="fWrong">${t('isWrong')}</button></div>
      <p class="safe">${t('safe')}${F.own ? '' : ` ${t('seesOpen', { n })}`}</p>${join}${sw}</div></div>`;
  },
};

/* ---------- chat ---------- */
const CH = {}; let chatTimer, touched = 0; // messages by friend, kept while the app is open
const kindText = (mine, k, b, n) => t((mine ? 'me_' : 'k_') + k, { n, w: what(b.what), d: b.until ? date(b.until) : '' });
function bubble(m, f) {
  if (m.kind === 'text') return `<div class="bub ${m.mine ? 'mine' : ''}"><p dir="auto">${esc(m.body)}</p><small>${clock(m.at)}</small></div>`;
  const b = m.body, go = m.mine ? m.debt && find(m.debt) ? `data-person="${esc(m.debt)}"` : '' : m.link ? `data-open="${esc(m.link)}"` : '';
  if (m.kind !== 'card') return `<div class="pill"><span>${kindText(m.mine, m.kind, b, f.name)}${b.note ? `<br>“${esc(b.note)}”` : ''}</span>${m.kind === 'got' && !m.mine && m.link ? `<button class="chip" ${go}>${t('openCert')}</button>` : m.kind === 'said' && !m.mine && find(sayer(m))?.st === 'said' ? `<button class="chip" data-person="${esc(sayer(m))}">${t('checkB')}</button>` : ''}</div>`;
  const c = cardData(b, { name: b.name, amt: b.amt, what: b.what, days: b.days, from: m.mine ? S.me.name : f.name });
  return `<button class="bub cardb ${m.mine ? 'mine' : ''}" style="--m:${MOODS[b.mood].ui}" ${go || 'disabled'}><span class="cart">${svg(...moodArt[b.mood])}</span><b dir="auto" ${b.lang === 'ur' ? 'lang="ur"' : ''}>${esc(c.h)}</b><span class="camt">${rs(b.amt)}</span><span class="copen">${t(m.mine ? 'k_card' : 'openCard')}</span><small>${clock(m.at)}</small></button>`;
}
const sayer = m => debts().find(d => d.link === m.link)?.id;
function chatBody(id) {
  const f = pal(id), list = [...(CH[id] || []), ...(W.out?.[id] || [])]; let day = '';
  const open = debts().filter(d => d.friend === id && d.st !== 'paid'), owe = owing().filter(d => d.friend === id), last = list.at(-1);
  return `${open.length || owe.length ? `<div class="list mini">${open.slice(0, 4).map(d => `<button class="item" data-person="${esc(d.id)}"><span class="n"><small>${t('owesYou')}</small><b>${rs(left(d))} · ${esc(what(d.what))}</b></span><span class="st ${d.st}">${t(stat(d))}</span></button>`).join('')}${owe.slice(0, 4).map(d => `<button class="item" data-open="${esc(d.link)}"><span class="n"><small>${t('youOwe')}</small><b>${rs(left(d))} · ${esc(what(d.what))}</b></span><span class="st ${d.st}">${t(OWE[d.st])}</span></button>`).join('')}</div>` : ''}
    ${list.length ? '' : CH[id] ? `<p class="hint">${t('sayHi', { n: f.name })}</p>` : ''}
    ${list.map(m => { const k = dayName(m.at), h = k === day ? '' : `<p class="daysep">${esc(k)}</p>`; day = k; return h + bubble(m, f); }).join('')}
    ${!last?.mine || !['text', 'card'].includes(last.kind) ? '' : last.fail ? `<button class="tick bad" data-act="chatRetry">${t('notSent')}</button>` : `<p class="tick">${last.wait ? t('sending') : last.read ? t('seen', { d: clock(last.read) }) : t('sent')}</p>`}`;
}
const atEnd = () => view.scrollHeight - view.scrollTop - view.clientHeight < 140;
function showChat(end = atEnd()) { const b = $('#msgs'); if (!b) return; const h = chatBody(cur.a); if (b._h !== h) { b.innerHTML = b._h = h; } if (end) view.scrollTop = view.scrollHeight; }
async function loadChat() {
  const id = cur.a; if (cur.s !== 'chat' || !token) return;
  const before = CH[id]?.at(-1)?.id, visible = document.visibilityState === 'visible';
  try {
    const { msgs } = await api('POST', 'chat/' + id, { seen: visible }); CH[id] = msgs;
    if (W.out?.[id]) W.out[id] = W.out[id].filter(o => !msgs.some(m => m.id === o.id));
    const f = pal(id); if (f && visible && f.unread) { f.unread = 0; write('g.state', S); }
    const last = msgs.at(-1); if (before && last && last.id !== before) { touched = Date.now(); if (last.kind !== 'text') await act('GET', 'state'); }
    if (cur.s === 'chat' && cur.a === id) showChat();
    if (visible) navigator.serviceWorker?.getRegistration().then(r => r?.getNotifications?.({ tag: 'chat-' + id })).then(l => l?.forEach(n => n.close())).catch(() => {});
  } catch (e) { if (e.code === 'friend') { oops(e); await act('GET', 'state'); go('chats', null, true); } }
}
// While a chat is open it looks for news: quicker just after someone writes, slower when quiet, never in the background.
function watchChat() { clearTimeout(chatTimer); if (cur.s !== 'chat') return; chatTimer = setTimeout(async () => { if (document.visibilityState === 'visible') await loadChat(); watchChat(); }, Date.now() - touched < 120000 ? 8000 : 30000); }
async function post(id, m) {
  m.wait = true; m.fail = false; showChat(true);
  try { const { msgs } = await api('POST', `chat/${id}/send`, { id: m.id, text: m.body }); CH[id] = msgs; W.out[id] = W.out[id].filter(o => !msgs.some(x => x.id === o.id)); }
  catch (e) { m.fail = true; m.wait = false; if (e.code !== 'net') oops(e); }
  keep(); if (cur.s === 'chat' && cur.a === id) showChat(true);
}
const tall = x => { x.style.height = 'auto'; x.style.height = Math.min(130, x.scrollHeight + 4) + 'px'; };

/* ---------- moving around, with the phone's back button ---------- */
let cur = { s: link ? 'friend' : 'start', a: null }, named;
function render(still) {
  const y = view.scrollTop; phone.lang = lang === 'ro' ? 'ur-Latn' : lang; phone.dir = lang === 'ur' ? 'rtl' : 'ltr'; view.innerHTML = V[cur.s](cur.a);
  view.scrollTop = still ? y : 0; if (still) view.querySelectorAll('.body>*,.pop').forEach(e => e.style.animation = 'none'); paint();
  clearTimeout(chatTimer); if (cur.s === 'chat' && pal(cur.a)) { touched = Date.now(); tall($('#cmsg')); if (!still) view.scrollTop = view.scrollHeight; loadChat(); watchChat(); }
}
const again = () => render(true);
const clear = () => { stopMic(); over.innerHTML = ''; view.inert = false; const n = named; named = null; n?.no({ code: 'quiet' }); };
function go(s, a = null, replace) {
  const sheeted = history.state?.sheet; clear();
  const same = cur.s === s && cur.a === a; cur = { s, a };
  history[replace || sheeted || same ? 'replaceState' : 'pushState'](cur, ''); render(); view.focus({ preventScroll: true });
}
const open = h => { over.innerHTML = h; view.inert = true; if (!history.state?.sheet) history.pushState({ ...cur, sheet: 1 }, ''); over.lastElementChild.focus({ preventScroll: true }); };
const sheet = h => open(`<button class="veil" data-act="close" aria-label="${t('close')}" tabindex="-1"></button><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`);
const close = () => { if (history.state?.sheet) history.back(); else clear(); };
addEventListener('popstate', e => {
  clear(); const s = e.state || { s: link ? 'friend' : 'start', a: null };
  if (s.s !== cur.s || s.a !== cur.a) { cur = { s: s.s, a: s.a }; render(); } else if (['home', 'sendlist', 'card', 'chats'].includes(cur.s)) again(); else if (cur.s === 'chat') showChat();
  if (s.sheet) history.back();
});
const sure = (h, b, yes, data) => sheet(`<h2>${h}</h2><p>${b}</p><button class="btn" ${data}>${yes}</button><button class="btn w" data-act="close">${t('keep')}</button>`);

/** A name is the only thing we ever ask for, and only when something must be saved. */
function ensure() {
  if (token) return Promise.resolve();
  return new Promise((ok, no) => { sheet(`<h2><label for="name">${t('nameQ')}</label></h2><p>${t('nameS')}</p><input class="fld" id="name" maxlength="40" dir="auto" autocomplete="nickname" enterkeyhint="go" placeholder="${t('yourName')}" value="${esc(W.name || (link && F ? F.name : ''))}"><button class="btn" data-act="signup">${t('go')}</button>`); named = { ok, no }; $('#name').focus(); });
}
async function signedIn(tk) {
  token = tk; write('g.token', tk); navigator.storage?.persist?.().catch(() => {});
  window.caches?.open('gimme-key').then(c => c.put('/key', new Response(tk))).catch(() => {});
}

/* ---------- one friend's sheet ---------- */
function person(id) {
  const d = find(id); if (!d) return; const n = d.name, v = esc(id), bin = `<button class="link" data-askdel="${v}">${t('del')}</button>`;
  const top = `<h2 dir="auto">${esc(n)}</h2><p class="lab">${esc(what(d.what))} · ${d.st === 'paid' ? t('paidBack', { a: rs(d.amt) }) : t('left', { a: rs(left(d)) })}${d.st === 'time' ? '<br>' + t('until', { d: date(d.until) }) : ''}${d.sent && d.st !== 'paid' ? `<br>${d.seen ? t('openedAt', { d: when(d.seen) }) : t('notOpened')}` : ''}</p>${d.st === 'dispute' ? `<p class="quote" dir="auto">“${esc(d.note)}”</p>` : ''}`;
  const f = pal(d.friend), talk = f && !(cur.s === 'chat' && cur.a === f.id) ? `<button class="btn w" data-chat="${esc(f.id)}">${t('chatN', { n: f.name })}</button>` : '';
  const which = pals().length && d.st !== 'paid' ? `<div><span class="lab">${t('whichF')}</span><div class="chips">${pals().slice(0, 12).map(x => `<button class="chip" dir="auto" data-tie="${v} ${esc(x.id)}" aria-pressed="${x.id === d.friend}">${esc(x.name)}</button>`).join('')}</div></div>` : '';
  if (d.st === 'paid') return sheet(`${top}<button class="btn" data-cert="${v}">${t('seeCert')}</button><button class="btn w" data-undo="${v}">${t('undo')}</button>${bin}`);
  const part = `<div><label for="part">${t('gotSomeQ')}</label><div class="join"><input class="fld" id="part" inputmode="numeric" autocomplete="off" placeholder="Rs 500" maxlength="11"><button class="btn k s" data-part="${v}">${t('addBtn')}</button></div></div>`;
  const fix = d.st === 'dispute' ? `<div><label for="newamt">${t('fixAmt')}</label><div class="join"><input class="fld" id="newamt" inputmode="numeric" autocomplete="off" maxlength="11" value="${d.amt.toLocaleString('en-US')}"><button class="btn k s" data-fix="${v}">${t('change')}</button></div></div>` : '';
  sheet(top + (d.st === 'said' ? `<p>${t('checkFirst')}</p><div class="two"><button class="btn g" data-got="${v}">${t('gotIt')}</button><button class="btn w" data-notgot="${v}">${t('notGot')}</button></div>`
    : `${fix}<button class="btn" data-card="${v}" ${d.canSend ? '' : 'disabled'}>${t(!d.canSend ? 'tomorrowAgain' : d.sent ? 'funnyRem' : 'sendCard')}</button><button class="btn g" data-got="${v}">${t('theyPaid')}</button>`)
    + talk + part + which + `<div class="two"><a class="link" href="/c/${esc(d.link)}" target="_blank" rel="noopener">${t('seePage')}</a>${bin}</div>`);
}
function yay(d) {
  open(`<div class="yay" role="dialog" aria-modal="true" tabindex="-1">${Array.from({ length: 16 }, (_, i) => `<span class="fall" style="left:${(i * 37) % 100}%;animation-duration:${2.6 + (i % 5) * .5}s;animation-delay:${-(i * .7) % 4}s">${svg('-50 -50 100 100', gul(0, 0, 48, ...COL[i % 6]))}</span>`).join('')}
    <div class="run">${svg('-400 -290 800 570', art.note(true))}</div><h2>${t('cameHome')}</h2><p class="lab">${t('nPaid', { n: d.name, a: rs(d.amt) })}</p><button class="btn" data-cert="${esc(d.id)}">${t('seeCert')}</button><button class="btn w" data-act="close">${t('backMoney')}</button></div>`);
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([40, 60, 40, 60, 120]);
}

/* ---------- sending ---------- */
let file;
const url = d => `${location.origin}/c/${d.link}`;
async function sendSheet() {
  const d = find(cur.a), card = wording(d); if (!(card.h + card.b).trim()) return toast(raw('typeFirst'));
  await act('POST', `debt/${d.id}/card`, { card });
  const cv = $('canvas.card'); await drawCard(cv, cardData(card, facts(d))); file = new File([await picture(cv)], 'gimme.png', { type: 'image/png' });
  const both = navigator.canShare?.({ files: [file] }), f = pal(d.friend);
  sheet(`<h2>${t('sendTo', { n: d.name })}</h2>${f ? `<button class="btn g" data-act="remind">${t('sendG')}</button><p class="safe">${t(f.push ? 'sendGY' : 'sendGN', { n: f.name })}</p><h2 class="or">${t('orShare')}</h2>` : ''}<div><label for="wa">${t('msgWith')}</label><textarea class="fld" id="wa" rows="3" dir="auto" maxlength="300">${esc(friendMsg[card.lang](d.name))}</textarea></div><p class="safe">${t('linkNote')}</p>
    ${both ? `<button class="btn ${f ? 'w' : 'g'}" data-act="share">${t('shareBoth')}</button>` : ''}<button class="btn ${both || f ? 'w' : 'g'}" data-act="whatsapp">${t('whatsapp')}</button><div class="two"><button class="btn w s" data-act="saveFile">${t('savePic')}</button><button class="btn w s" data-act="copyLink">${t('copyLink')}</button></div>`);
}
const message = d => `${$('#wa').value.trim()}\n${url(d)}`.trim();
const askSent = () => sheet(`<h2>${t('didSend')}</h2><button class="btn g" data-act="markSent">${t('yesSent')}</button><button class="btn w" data-act="close">${t('notYet')}</button>`);
const saveFile = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); toast(raw('saved')); };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; (over.lastElementChild || document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); }
  toast(raw('copied'));
}
async function shareFile(f, text) {
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  saveFile(f);
}

/* ---------- voice: say it, check it, approve it ---------- */
let rec, heard, joke, mode;
const bloom = [0, 1, 2].map(i => `<span>${svg('-50 -50 100 100', gul(0, 0, 49, ...COL[[0, 1, 5][i]], C.yellow, 12))}</span>`).join('');
function stopMic() { if (!rec) return; const r = rec; rec = null; r.dead = true; clearTimeout(r.timer); cancelAnimationFrame(r.frame); if (r.media.state !== 'inactive') r.media.stop(); r.stream.getTracks().forEach(x => x.stop()); r.audio?.close().catch(() => {}); }
const voiceFail = code => open(`<div class="listen" role="dialog" aria-modal="true" tabindex="-1">${rnd('data-act="close"', 'x', t('close'))}<h2>${t('say')}</h2><p class="heard" role="alert">${t(T['e_' + code] ? 'e_' + code : 'e_server')}</p><button class="btn" data-act="${mode === 'joke' ? 'sayJoke' : 'say'}">${t('sayAgain')}</button><button class="btn w" data-act="${mode === 'joke' ? 'close' : 'typeIt'}">${t('typeInstead')}</button></div>`);
async function listen(m) {
  mode = m; stopMic(); await ensure();
  if (!navigator.onLine) return voiceFail('net');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); } catch { return voiceFail('mic'); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(x => MediaRecorder.isTypeSupported(x)), parts = [];
  open(`<div class="listen on" role="dialog" aria-modal="true" tabindex="-1">${rnd('data-act="close"', 'x', t('close'))}<h2 role="status">${t('listening')}</h2><p>${t('tapDone')}</p><button class="bloom" data-act="micDone" aria-label="${t('tapDone')}">${bloom}<b>${ico('mic')}</b></button><p class="heard">${t(m === 'joke' ? 'exampleJ' : 'example')}</p><small>${t('voicePriv')}</small></div>`);
  const r = rec = { stream, media: new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 32000 }) };
  r.media.ondataavailable = e => e.data.size && parts.push(e.data);
  r.media.onstop = async () => {
    const dead = r.dead; if (rec === r) stopMic(); if (dead) return;
    const el = $('.listen', over); el.classList.add('busy'); $('h2', el).textContent = raw('thinking'); $('.heard', el).textContent = ''; $('.bloom', el).disabled = true; $('.bloom', el).removeAttribute('style');
    try {
      const buf = new Uint8Array(await new Blob(parts).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
      const res = await api('POST', 'voice', { audio: btoa(s), lang: m === 'joke' ? cardOf(find(cur.a)).lang : lang, mode: m }, 60000);
      if (!el.isConnected) return;
      if (m === 'joke') { joke = res.joke; sheet(`<h2>${t('useMsg')}</h2><p class="quote" dir="auto">${esc(joke)}</p><button class="btn" data-act="useJoke">${t('putCard')}</button><button class="btn w" data-act="sayJoke">${t('sayAgain')}</button>`); }
      else { heard = { ...res, id: uid() }; approve(); }
    } catch (e) { if (el.isConnected) voiceFail(e.code || 'server'); }
  };
  r.media.start(); r.timer = setTimeout(() => A.micDone(), 30000);
  try { // the flower opens with your voice
    r.audio = new AudioContext(); const an = r.audio.createAnalyser(); an.fftSize = 512; r.audio.createMediaStreamSource(stream).connect(an); const d = new Uint8Array(an.fftSize); let z = 0;
    const tick = () => { if (rec !== r) return; an.getByteTimeDomainData(d); const v = Math.sqrt(d.reduce((a, x) => a + (x - 128) ** 2, 0) / d.length) / 128; z += (Math.min(1, v * 6) - z) * .25; $('.bloom', over)?.style.setProperty('transform', `scale(${.88 + z * .3})`); r.frame = requestAnimationFrame(tick); }; tick();
  } catch {}
}
const heardNames = () => [...new Set(heard.names.map(x => x.trim()).filter(Boolean))];
const eachText = () => { const n = heardNames().length + (heard.me ? 1 : 0); return heard.kind === 'split' && heard.amt && n ? t(heard.amt % n ? 'aboutEach' : 'each', { a: rs(Math.floor(heard.amt / n)) }) : ''; };
function checkHeard() {
  const ok = heardNames().length; $('#heach').innerHTML = eachText(); $('#hyes').disabled = !(heard.amt && heard.what && ok);
  $('#hmiss').hidden = !!(heard.amt && ok); $('#hmiss').textContent = raw(heard.amt ? 'noWho' : 'noAmt');
}
function approve() {
  const h = heard, one = h.kind === 'one'; if (!h.names.length) h.names.push('');
  sheet(`<h2>${t('right')}</h2><p class="quote" dir="auto">${esc(h.heard)}</p>
    ${amountBox('hamt', t(one ? 'owesYou' : 'wholeBill'), h.amt, 'data-heard="amt"', '<small id="heach"></small>', one ? 'g' : '')}<p class="sum bad" id="hmiss" role="status" hidden></p>
    <div><label for="hwhat">${t('whatFor')}</label><input class="fld" id="hwhat" data-heard="what" maxlength="24" dir="auto" autocomplete="off" value="${esc(h.what)}"></div>
    <div><span class="lab">${t(one ? 'who' : 'splitWith')}</span>${(one ? h.names.slice(0, 1) : h.names).map((f, i) => `<div class="join name"><input class="fld" data-hname="${i}" maxlength="40" dir="auto" autocomplete="off" aria-label="${t('friendName')}" placeholder="${t('friendName')}" value="${esc(f)}">${onG(f)}${one ? '' : rnd(`data-hrm="${i}"`, 'x', t('remove', { n: f }))}</div>`).join('')}${one ? '' : `<button class="chip" data-act="hadd">+ ${t('addFriend')}</button>`}</div>
    ${one ? '' : `<button class="sw" role="switch" aria-checked="${h.me}" data-act="hme">${t('countMe')}<i></i></button>`}
    <button class="btn" id="hyes" data-act="heardYes">${t(one ? 'yesCard' : 'yesCards')}</button><div class="two"><button class="btn w s" data-act="say">${t('sayAgain')}</button><button class="btn w s" data-act="heardFix">${t('changeMore')}</button></div>`);
  checkHeard();
}
function useHeard() {
  const h = heard, names = heardNames();
  if (h.kind === 'one') W.one = { id: h.id, name: names[0] || '', amt: h.amt, what: h.what, days: h.days || 0 }; else W.bill = { ...newBill(), id: h.id, what: h.what, total: h.amt, friends: names, inc: h.me, days: h.days || 0 };
  keep();
}

/* ---------- saving ---------- */
async function makeBill() {
  const b = W.bill, { out } = shares(), friends = b.friends.map((name, i) => ({ name, amt: out['f' + i], friend: match(name)?.id })).filter(f => f.amt);
  if (!friends.length) return toast(raw('e_amount'));
  await ensure();
  await act('POST', 'bill', { id: b.id, what: b.what, total: b.total, mine: out.me || 0, friends, since: Date.now() - (b.days || 0) * DAY });
  W.bill = newBill(); keep(); go('sendlist', b.id);
}
async function makeOne() {
  await ensure(); const o = W.one; await act('POST', 'debt', { id: o.id, name: o.name, what: o.what, amt: o.amt, friend: match(o.name)?.id, since: Date.now() - o.days * DAY });
  W.one = newOne(); keep(); go('card', o.id);
}

/* ---------- presses ---------- */
const card = () => cardOf(find(cur.a)); let invite, inviting;
function afterSend(d, note) { delete W.cards[d.id]; keep(); const more = d.bill && debts().some(x => x.bill === d.bill && !x.sent); go(more ? 'sendlist' : 'home', more ? d.bill : null); toast(note); }
async function askInvite(c) { const { name, own } = await api('GET', 'invite/' + c); if (own) return toast(raw('e_self')); inviting = { c, n: name }; sheet(`<h2>${t('invH', { n: name })}</h2><p>${t('invS')}</p><button class="btn" data-act="yesInv">${t('addN', { n: name })}</button><button class="btn w" data-act="close">${t('notYet')}</button>`); }
const A = {
  close, back: () => cur.s !== 'start' && history.length > 1 ? history.back() : go(token ? 'home' : 'start', null, true),
  say: () => listen('bill'), sayJoke: () => listen('joke'), micDone() { if (rec && rec.media.state !== 'inactive') rec.media.stop(); },
  typeIt: () => go(cur.s === 'one' ? 'one' : 'split'),
  hadd() { heard.names.push(''); approve(); [...over.querySelectorAll('[data-hname]')].pop().focus(); }, hme(b) { heard.me = !heard.me; b.setAttribute('aria-checked', heard.me); checkHeard(); },
  async heardYes() { useHeard(); await (heard.kind === 'one' ? makeOne() : makeBill()); }, heardFix() { useHeard(); go(heard.kind === 'one' ? 'one' : 'split'); },
  useJoke() { const c = card(); c.own = true; c.b = [...joke].slice(0, 160).join(''); keep(); close(); },
  async signup() {
    const n = $('#name').value.trim(); if (!n) { $('#name').focus(); return toast(raw('typeFirst')); } W.name = n; keep();
    await signedIn((await api('POST', 'signup', { name: n, lang: link ? read('g.lang', 'en') : lang })).token); await act('GET', 'state'); const f = named; named = null; f?.ok();
  },
  haveCode() { sheet(`<h2><label for="code">${t('codeQ')}</label></h2><input class="fld code" id="code" maxlength="12" dir="ltr" autocomplete="one-time-code" autocapitalize="characters"><button class="btn" data-act="login">${t('go')}</button>`); $('#code').focus(); },
  async login() { await signedIn((await api('POST', 'login', { code: $('#code').value })).token); await act('GET', 'state'); lang = S.me.lang; write('g.lang', lang); go('home'); },
  async move() { const { code } = await api('POST', 'move'); sheet(`<h2>${t('codeH')}</h2><p class="code" dir="ltr">${esc(code.slice(0, 4))} ${esc(code.slice(4))}</p><p>${t('codeS')}</p><button class="btn w" data-act="close">${t('close')}</button>`); },
  delAcc: () => sure(t('delQ'), t('delAccB'), t('yesDel'), 'data-act="delAccYes"'),
  async delAccYes() {
    await api('DELETE', 'me'); ['g.token', 'g.state', 'g.draft'].forEach(k => localStorage.removeItem(k)); token = S = null;
    Object.assign(W, { bill: newBill(), one: newOne(), mine: [], cards: {}, name: '', pay: null, op: null }); go('start');
    try { await window.caches?.delete('gimme-key'); const r = await navigator.serviceWorker?.getRegistration(); await (await r?.pushManager?.getSubscription())?.unsubscribe(); } catch {}
  },
  add() { const i = $('#add'), v = i.value.trim(); if (!v) { i.focus(); return toast(raw('typeFirst')); } if (D.addf(v)) $('#add').focus(); },
  toShares() { if ($('#add').value.trim()) A.add(); if (W.bill.friends.length) go('shares'); }, inc() { W.bill.inc = !W.bill.inc; W.bill.fixed = {}; keep(); again(); },
  makeBill, makeOne,
  next() { card().i++; keep(); again(); $('canvas.card').style.animation = ''; },
  own() { const w = wording(find(cur.a)); Object.assign(card(), { own: true, h: [...w.h].slice(0, 28).join(''), b: w.b }); keep(); again(); },
  ready() { card().own = false; keep(); again(); },
  keepJoke() { const { h, b, lang: l, mood } = card(); if (!(h + b).trim()) return toast(raw('typeFirst')); if (!W.mine.some(m => m.h === h && m.b === b)) W.mine = [{ h, b, lang: l, mood }, ...W.mine].slice(0, 20); keep(); again(); toast(raw('saved')); },
  async share() { const text = message(find(cur.a)); try { await navigator.share({ files: [file], text }); } catch (e) { if (e.name !== 'AbortError') toast(raw('e_server')); return; } askSent(); },
  whatsapp() { window.open('https://wa.me/?text=' + encodeURIComponent(message(find(cur.a))), '_blank', 'noopener'); askSent(); },
  async copyLink() { await copy(message(find(cur.a))); askSent(); }, saveFile: () => saveFile(file),
  async markSent() { const d = find(cur.a); await act('POST', `debt/${d.id}/sent`); afterSend(d, raw('sent')); },
  async remind() { const d = find(cur.a), c = card(); c.rid ||= uid(); keep(); await act('POST', `debt/${d.id}/remind`, { id: c.rid, card: wording(d) }); afterSend(d, raw('sentTo', { n: pal(d.friend)?.name || d.name })); },
  async addFriend() {
    await ensure(); const { code } = await api('POST', 'invite'); invite = `${location.origin}/a/${code}`;
    sheet(`<h2>${t('addF')}</h2><p>${t('addFS')}</p><button class="btn" data-act="shareInv">${t('shareMy')}</button><button class="btn w" data-act="copyInv">${t('copyLink')}</button><div><label for="finv">${t('pasteF')}</label><div class="join"><input class="fld" id="finv" dir="ltr" autocomplete="off" maxlength="200" placeholder="https://"><button class="btn k s" data-act="pasteInv">${t('addBtn')}</button></div></div>`);
  },
  async shareInv() { const text = `${raw('invMsg')} ${invite}`; if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } } window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); },
  copyInv: () => copy(invite),
  async pasteInv() { const c = /\/a\/([\w-]{16})(?![\w-])/.exec($('#finv').value)?.[1]; if (!c) return toast(raw('e_invite')); await askInvite(c); },
  async yesInv() { const { c, n } = inviting; await ensure(); const s = await act('POST', 'invite/' + c); go('chat', s.added); toast(raw('nowFriends', { n })); },
  palMenu() { const f = pal(cur.a); sure(t('rmFQ', { n: f.name }), t('rmFB', { n: f.name }), t('yesRm'), 'data-act="rmPal"'); },
  async rmPal() { const id = cur.a; await act('DELETE', 'friend/' + id); delete CH[id]; if (W.out) delete W.out[id]; keep(); go('chats', null, true); },
  askMoney() { W.one = { ...newOne(), name: pal(cur.a).name }; keep(); go('one'); },
  chatSend() { const x = $('#cmsg'), id = cur.a, body = x.value.trim(); if (!body) return x.focus(); const m = { id: uid(), mine: true, kind: 'text', body, at: Date.now() }; ((W.out ||= {})[id] ||= []).push(m); x.value = ''; tall(x); if (W.chat) delete W.chat[id]; keep(); touched = Date.now(); watchChat(); post(id, m); },
  chatRetry() { const id = cur.a; (W.out?.[id] || []).filter(m => m.fail).forEach(m => post(id, m)); },
  async fJoin() { await ensure(); F = await api('POST', 'card/' + link, { act: 'join' }); go('friend', null, true); toast(raw('nowFriends', { n: F.from })); },
  fChat: () => { location.href = '/#c-' + F.chat; },
  async savePic() { saveFile(new File([await picture($('canvas.card'))], 'gimme.png', { type: 'image/png' })); },
  async sendCert() { const d = find(cur.a); await shareFile(new File([await picture($('canvas.card'))], 'good-human.png', { type: 'image/png' }), `${raw('certMsg', { n: d.name })}\n${url(d)}`); },
  async showOff() { await shareFile(new File([await picture($('canvas.card'))], 'good-human.png', { type: 'image/png' }), `${raw('makeOwn')}: ${location.origin}`); },
  async savePay() { const { _name, ...pay } = { ...S.me.pay, ...W.pay }; await act('POST', 'me', { pay, name: (_name ?? S.me.name).trim() || S.me.name }); W.pay = null; keep(); toast(raw('saved')); again(); },
  async notify() { if (await Notification.requestPermission() !== 'granted') return toast(raw('notBlocked'), 6000); await subscribe(); again(); toast(raw('isOn')); },
  async install() { if (!installer) return sheet(`<h2>${t('install')}</h2>${iphone ? `<ol class="steps">${['ios1', 'ios2', 'ios3', 'ios4'].map(k => `<li>${t(k)}</li>`).join('')}</ol>${token ? `<p class="safe">${t('iosCode')}</p>` : ''}` : `<p>${t('installHow')}</p>`}<button class="btn w" data-act="close">${t('close')}</button>`); const p = installer; installer = null; p.prompt(); await p.userChoice; again(); },
  async retry() { wait = false; again(); await loadFriend(); }, toApp: () => { location.href = '/'; },
  async fPaid() { F = await api('POST', 'card/' + link, { act: 'paid' }); again(); $('#told')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  fTime() { const d = n => new Date(Date.now() + n * DAY + 5 * 3600000).toISOString().slice(0, 10); sheet(`<h2>${t('whenPay')}</h2><div class="chips">${[[1, 'tomorrow'], [3, 'in3'], [7, 'in7']].map(([n, l]) => `<button class="chip" data-when="${d(n)}">${t(l)}</button>`).join('')}</div><div><label for="dt">${t('pickDate')}</label><input class="fld" type="date" id="dt" min="${d(0)}" max="${d(300)}"></div><button class="btn" data-act="fDate">${t('tell', { n: F.from })}</button>`); },
  fDate() { const v = $('#dt').value; return v ? D.when(v) : toast(raw('typeFirst')); },
  fWrong() { sheet(`<h2><label for="why">${t('whatWrong')}</label></h2><textarea class="fld" id="why" rows="3" maxlength="200" dir="auto" placeholder="${t('onlyChai')}"></textarea><button class="btn" data-act="fWhy">${t('tell', { n: F.from })}</button>`); $('#why').focus(); },
  async fWhy() { const why = $('#why').value.trim(); if (!why) return toast(raw('typeFirst')); F = await api('POST', 'card/' + link, { act: 'wrong', why }); told(); },
};
const told = () => { go('friend', null, true); $('#told')?.scrollIntoView({ block: 'center' }); };
const D = {
  go: v => go(v === 'home' && !token ? 'start' : v), act: (v, b) => A[v](b),
  lang: async v => { lang = v; write('g.lang', v); again(); if (token) await act('POST', 'me', { lang: v }); }, flang: v => { lang = v; write('g.f.' + link, v); again(); },
  clang: v => { const c = card(); c.lang = v; c.i = 0; keep(); again(); }, mood: v => { const c = card(); c.mood = v; c.i = 0; keep(); again(); },
  mine: v => { Object.assign(card(), W.mine[v], { own: true }); keep(); again(); },
  ins: v => { const x = $('#cb'), a = x.selectionStart, s = x.value; if (s.length + v.length > 160) return toast(raw('noRoom')); x.value = s.slice(0, a) + v + s.slice(x.selectionEnd); x.focus(); x.selectionStart = x.selectionEnd = a + v.length; card().b = x.value; keep(); paint(); },
  what: v => { W.bill.what = v; keep(); again(); }, rm: v => { W.bill.friends.splice(v, 1); W.bill.fixed = {}; keep(); again(); },
  addf: v => { const f = W.bill.friends; if (f.includes(v)) { toast(raw('hereAlready', { n: v })); return false; } if (f.length >= 30) { toast(raw('noRoom')); return false; } f.push(v); W.bill.fixed = {}; keep(); again(); return true; },
  hand: v => { W.bill.hand = v === '1'; W.bill.fixed = {}; keep(); again(); }, days: v => { W.one.days = +v; keep(); again(); },
  card: v => go('card', v), chat: v => go('chat', v), open: v => { location.href = '/c/' + v; }, pick: v => { W.one.name = v; keep(); again(); },
  tie: async v => { const [d, f] = v.split(' '), on = find(d).friend === f; await act('POST', `debt/${d}/link`, { friend: on ? null : f }); person(d); },
  person, cert: v => go('cert', v),
  got: async v => { await act('POST', `debt/${v}/got`); again(); yay(find(v)); }, notgot: async v => { await act('POST', `debt/${v}/notgot`); close(); }, undo: async v => { await act('POST', `debt/${v}/undo`); close(); },
  part: async v => {
    const d = find(v), n = num($('#part').value); if (!n) return toast(raw('typeFirst')); if (n > left(d)) return toast(raw('onlyLeft', { a: rs(left(d)) }));
    if (W.op?.k !== v + ':' + n) W.op = { k: v + ':' + n, id: uid() }; keep(); await act('POST', `debt/${v}/part`, { n, op: W.op.id }); W.op = null; keep();
    const x = find(v); if (x.st === 'paid') { again(); yay(x); } else { close(); toast(raw('added', { a: rs(n) })); }
  },
  fix: async v => { const amt = num($('#newamt').value); if (!amt) return toast(raw('typeFirst')); await act('POST', `debt/${v}/amount`, { amt }); close(); toast(raw('saved')); },
  askdel: v => sure(t('delQ'), t('delB'), t('yesDel'), `data-del="${esc(v)}"`), del: async v => { await act('DELETE', 'debt/' + v); delete W.cards[v]; keep(); close(); },
  hrm: v => { heard.names.splice(v, 1); approve(); }, copy: v => copy(F.pay[v]), when: async v => { F = await api('POST', 'card/' + link, { act: 'time', until: v }); told(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.id === 'swipe') return b._drag || once(b, sendSheet);
  for (const k in b.dataset) if (Object.hasOwn(D, k)) return once(b, async () => D[k](b.dataset[k], b));
});
document.addEventListener('pointerdown', e => {
  if (e.target.closest('#csend')) return e.preventDefault(); // keeps the keyboard open
  const b = e.target.closest('#swipe'); if (!b) return; const k = $('.knob', b), x = e.clientX, max = b.clientWidth - k.offsetWidth - 12; let d = 0;
  const mv = m => { d = Math.max(0, Math.min(max, m.clientX - x)); b.style.setProperty('--x', d + 'px'); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); b.style.setProperty('--x', '0px'); b._drag = d > 6; if (d > max * .6) once(b, sendSheet); setTimeout(() => b._drag = false, 60); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && over.firstChild) close();
  if (e.key === 'Enter' && !e.isComposing) { if (e.target.id === 'cmsg' && !e.shiftKey) { e.preventDefault(); return A.chatSend(); } const f = { add: 'add', name: 'signup', code: 'login', finv: 'pasteInv' }[e.target.id]; if (f) { e.preventDefault(); once($(`[data-act="${f}"]`), async () => A[f]()); } }
});
const typed = x => { const n = num(x.value), end = x.value.length - x.selectionEnd; x.value = n ? n.toLocaleString('en-US') : ''; const p = Math.max(0, x.value.length - end); x.setSelectionRange(p, p); return n; };
document.addEventListener('input', e => {
  const x = e.target, d = x.dataset, nx = $('#next'), B = W.bill;
  if (d.in) { B[d.in] = d.in === 'total' ? typed(x) : x.value.trim(); B.fixed = {}; if (d.in === 'what') view.querySelectorAll('[data-what]').forEach(b => b.setAttribute('aria-pressed', false)); }
  if (d.in || x.id === 'add') nx.disabled = !(B.total && B.what && (B.friends.length || $('#add').value.trim()));
  if (d.one) { W.one[d.one] = d.one === 'amt' ? typed(x) : x.value.trim(); nx.disabled = !(W.one.name && W.one.amt && W.one.what); }
  if (d.own) { card()[d.own] = x.value; paint(); }
  if (x.id === 'cmsg') { (W.chat ||= {})[cur.a] = x.value; tall(x); }
  if (d.pay) (W.pay ||= {})[d.pay] = x.value;
  if (x.id === 'part' || x.id === 'newamt') typed(x);
  if (d.heard) { heard[d.heard] = d.heard === 'amt' ? typed(x) : x.value.trim(); checkHeard(); }
  if (d.hname) { heard.names[d.hname] = x.value; checkHeard(); }
  if (d.share) {
    B.fixed = setShare(B.total, who(), B.hand ? B.fixed : {}, d.share, x.type === 'range' ? +x.value : num(x.value)); B.hand = true; const { out } = shares();
    view.querySelectorAll('[data-share]').forEach(i => { const v = out[i.dataset.share]; if (i.type === 'range') { i.value = v; i.style.setProperty('--v', v / B.total * 100 + '%'); } else if (i !== x || num(x.value) > B.total) i.value = v.toLocaleString('en-US'); });
    $('#sum').innerHTML = sumText(); view.querySelectorAll('[data-hand]').forEach(i => i.setAttribute('aria-pressed', i.dataset.hand === '1'));
  }
  keep();
});

/* ---------- start ---------- */
const openFrom = h => { const id = /#p-([\w-]+)/.exec(h)?.[1]; if (id && find(id)) { go('home'); person(id); } const c = /#c-([\w-]+)/.exec(h)?.[1]; if (c && pal(c)) { if (cur.s !== 'chat') go('chats'); go('chat', c); } };
if (link) { lang = 'en'; history.replaceState(cur, ''); render(); loadFriend(); } // opens in the card's language; English until we know it
else {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(e => console.error(e));
    navigator.serviceWorker.addEventListener('message', async e => { await refresh(); if (e.data?.go) openFrom(e.data.go); });
  }
  const hash = location.hash, inv = /^\/a\/([\w-]{16})$/.exec(location.pathname)?.[1]; if (token && (debts().length || owing().length || pals().length)) cur.s = 'home'; history.replaceState(cur, '', '/'); render();
  refresh().then(() => { if (cur.s === 'start' && !history.state?.sheet && token && (debts().length || owing().length || pals().length)) go('home', null, true); if (hash) openFrom(hash); if (inv) askInvite(inv).catch(oops); if (token && S && !wait && S.me.lang !== lang) act('POST', 'me', { lang }).catch(() => {}); if (token && canPush && Notification.permission === 'granted') subscribe().catch(() => {}); });
}
// Fresh when opened or told by a notification; otherwise only now and then, to stay inside the free limits.
let last = Date.now(); const maybe = gap => { if (document.visibilityState === 'visible' && Date.now() - last > gap) { last = Date.now(); refresh(); } };
document.addEventListener('visibilitychange', () => { tellSeen(); if (cur.s === 'chat' && document.visibilityState === 'visible') loadChat(); maybe(5000); }); addEventListener('online', () => { last = Date.now(); refresh(); }); setInterval(() => cur.s !== 'chat' && maybe(170000), 30000);
