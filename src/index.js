import { push, vapid, validEndpoint, b64 } from './push.js';
import { note, LANGS } from './texts.js';
import { hear, understand, joke } from './voice.js';
import { MAX } from '../public/money.js';

const DAY = 86400000, MIN = 60000, LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const MOODS = ['sweet', 'drama', 'mum', 'notice', 'straight'], PAY = ['easypaisa', 'jazzcash', 'raast', 'bank', 'title'];
const VOICE_EACH = 30, VOICE_ALL = 150, CHAT_EACH = 400; // a day, to stay inside the free allowance
const pairOf = (a, b) => [a, b].sort().join(' ');

class Bad extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const random = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const hash = async s => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const pick = (v, list, fallback) => list.includes(v) ? v : fallback;
// Control characters and hidden direction marks are removed, so a name can't scramble the page.
const tidy = v => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim() : '';
const words = (v, max, code = 'text') => { const s = tidy(v); if (!s || [...s].length > max) throw new Bad(code); return s; };
const maybe = (v, max) => { const s = tidy(v); if ([...s].length > max) throw new Bad('text'); return s; };
const rupees = (v, min = 1) => { if (!Number.isInteger(v) || v < min || v > MAX) throw new Bad('amount'); return v; };
const key = v => { if (typeof v !== 'string' || !/^[\w-]{16,40}$/.test(v)) throw new Bad('id'); return v; };
export const day = t => new Date(t + 5 * 3600000).toISOString().slice(0, 10); // the date in Pakistan
const sinceOf = (v, now) => Number.isInteger(v) && v <= now && v > now - 3650 * DAY ? v : now;

const luhn = s => [...s].reverse().reduce((a, d, i) => a + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : +d), 0) % 10 === 0;
function payDetails(p) {
  const out = {};
  for (const k of PAY) {
    const s = maybe(p?.[k], 60); if (!s) continue;
    const d = s.replace(/[\s-]/g, '');
    if (/^[45]\d{15}$/.test(d) && luhn(d)) throw new Bad('card');
    if (/^\d{5}-\d{7}-\d$/.test(s) || k !== 'title' && /^\d{13}$/.test(d) && k !== 'bank') throw new Bad('cnic');
    if (k !== 'title' && !/^[\w\s+@.\-/:]+$/.test(s)) throw new Bad('pay');
    out[k] = s;
  }
  return out;
}
function cardOf(c) {
  if (!c || typeof c !== 'object') throw new Bad('card');
  const h = maybe(c.h, 40), b = maybe(c.b, 220);
  if (!h && !b) throw new Bad('text');
  return JSON.stringify({ mood: pick(c.mood, MOODS, 'sweet'), lang: pick(c.lang, LANGS, 'en'), h, b });
}
// One reminder a day per friend. The first few minutes are free, in case WhatsApp was closed by mistake.
export const canSend = (d, now) => d.st !== 'paid' && (!d.sent || day(d.sent) !== day(now) || now - d.sent < 15 * MIN);

const mine = (d, now) => ({ id: d.id, bill: d.bill, link: d.link, name: d.name, what: d.what, amt: d.amt, got: d.got, since: d.since, st: d.st, until: d.until, note: d.note, card: d.card && JSON.parse(d.card), sent: d.sent, seen: d.seen, friend: d.friend, canSend: canSend(d, now), created: d.created, updated: d.updated });
async function state(env, id, now) {
  const [u, debts, subs, friends, owe] = (await env.DB.batch([
    env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id),
    env.DB.prepare('SELECT * FROM debts WHERE owner = ? ORDER BY created DESC, rowid LIMIT 500').bind(id),
    env.DB.prepare('SELECT COUNT(*) AS n FROM subs WHERE owner = ?').bind(id),
    env.DB.prepare(`SELECT u.id, u.name, f.created,
      EXISTS (SELECT 1 FROM subs WHERE owner = u.id) AS push,
      (SELECT COUNT(*) FROM msgs m WHERE m.b = f.owner AND m.a = f.friend AND m.read IS NULL) AS unread,
      (SELECT json_object('mine', m.a = f.owner, 'kind', m.kind, 'body', m.body, 'at', m.created, 'read', m.read) FROM msgs m
        WHERE m.pair = CASE WHEN f.owner < f.friend THEN f.owner || ' ' || f.friend ELSE f.friend || ' ' || f.owner END ORDER BY m.created DESC, m.rowid DESC LIMIT 1) AS last
      FROM friends f JOIN users u ON u.id = f.friend WHERE f.owner = ? LIMIT 200`).bind(id),
    // What this person owes, once they were actually asked.
    env.DB.prepare("SELECT d.*, u.name AS who FROM debts d JOIN users u ON u.id = d.owner WHERE d.friend = ? AND d.st <> 'paid' AND (d.sent IS NOT NULL OR d.seen IS NOT NULL OR d.st <> 'wait') ORDER BY d.created DESC LIMIT 200").bind(id),
  ])).map(r => r.results);
  return { now, me: { name: u[0].name, lang: u[0].lang, pay: JSON.parse(u[0].pay), push: subs[0].n > 0 }, debts: debts.map(d => mine(d, now)),
    friends: friends.map(f => ({ id: f.id, name: f.name, push: !!f.push, unread: f.unread, last: f.last && JSON.parse(f.last), created: f.created })),
    owe: owe.map(d => ({ link: d.link, friend: d.owner, name: d.who, what: d.what, amt: d.amt, got: d.got, since: d.since, st: d.st, until: d.until })) };
}
async function newSession(env, owner, now) {
  const token = random(32);
  await env.DB.prepare('INSERT INTO sessions (token, owner, created) VALUES (?, ?, ?)').bind(await hash(token), owner, now).run();
  return token;
}
async function count(env, k, max, code = 'voicelimit') {
  const r = await env.DB.prepare('INSERT INTO usage (key, n) VALUES (?, 1) ON CONFLICT (key) DO UPDATE SET n = n + 1 RETURNING n').bind(k).first();
  if (r.n > max) throw new Bad(code, 429);
}

/* ---------- friends and messages ---------- */
const areFriends = async (env, a, b) => typeof b === 'string' && !!await env.DB.prepare('SELECT 1 AS x FROM friends WHERE owner = ? AND friend = ?').bind(a, b).first();
/** `me` opened a private link made by `other`, so both agreed. Someone who was removed cannot come back by themselves. */
async function befriend(env, me, other, now) {
  if (me === other) throw new Bad('self');
  if (await env.DB.prepare('SELECT 1 AS x FROM blocks WHERE owner = ? AND other = ?').bind(other, me).first()) throw new Bad('blocked', 403);
  if (await areFriends(env, me, other)) return false;
  for (const id of [me, other]) if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM friends WHERE owner = ?').bind(id).first()).n >= 200) throw new Bad('full');
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO friends (owner, friend, created) VALUES (?, ?, ?)').bind(me, other, now),
    env.DB.prepare('INSERT OR IGNORE INTO friends (owner, friend, created) VALUES (?, ?, ?)').bind(other, me, now),
    env.DB.prepare('DELETE FROM blocks WHERE owner = ? AND other = ?').bind(me, other),
  ]);
  return true;
}
const message = (env, id, a, b, kind, body, debt, now) => env.DB.prepare('INSERT OR IGNORE INTO msgs (id, pair, a, b, kind, body, debt, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, pairOf(a, b), a, b, kind, typeof body === 'string' ? body : JSON.stringify(body), debt, now);
async function ping(env, to, kind, about, now) {
  const u = await env.DB.prepare('SELECT lang FROM users WHERE id = ?').bind(to).first();
  if (u) await push(env, to, note(kind, u.lang, about), now);
}
async function thread(env, me, other) {
  const { results } = await env.DB.prepare('SELECT m.*, d.link FROM msgs m LEFT JOIN debts d ON d.id = m.debt WHERE m.pair = ? ORDER BY m.created DESC, m.rowid DESC LIMIT 100').bind(pairOf(me, other)).all();
  return { msgs: results.reverse().map(m => ({ id: m.id, mine: m.a === me, kind: m.kind, body: m.kind === 'text' ? m.body : JSON.parse(m.body), at: m.created, read: m.read, link: m.link, debt: m.a === me ? m.debt : null })) };
}

/* ---------- what the friend sees: only their own share, never other names or amounts ---------- */
async function friendView(env, d, viewer) {
  const u = await env.DB.prepare('SELECT name, pay FROM users WHERE id = ?').bind(d.owner).first();
  const b = d.bill && await env.DB.prepare('SELECT total FROM bills WHERE id = ?').bind(d.bill).first();
  return { from: u.name, name: d.name, what: d.what, amt: d.amt, got: d.got, total: b ? b.total : null, since: d.since, st: d.st, until: d.until, note: d.note, card: d.card && JSON.parse(d.card), pay: d.st === 'paid' ? {} : JSON.parse(u.pay),
    own: !!viewer && viewer === d.owner, chat: viewer && viewer === d.friend ? d.owner : null, taken: !!d.friend && d.friend !== viewer };
}
async function friend(req, env, link, body, now, later, viewer) {
  const find = () => env.DB.prepare('SELECT * FROM debts WHERE link = ?').bind(link).first();
  const d = /^[\w-]{22}$/.test(link || '') && await find();
  if (!d) throw new Bad('gone', 404);
  if (req.method === 'GET') return json(await friendView(env, d, viewer));
  if (req.method !== 'POST') throw new Bad('unknown', 404);
  if (body.act === 'seen') { // the friend's phone says the card was opened; looking at your own does not count
    if (viewer !== d.owner) await env.DB.prepare('UPDATE debts SET seen = ? WHERE id = ? AND seen IS NULL').bind(now, d.id).run();
    return json({ ok: true });
  }
  if (body.act === 'join') { // connect this card to the friend's own Gimme
    if (!viewer) throw new Bad('signin', 401);
    if (d.friend && d.friend !== viewer) throw new Bad('taken', 409);
    const fresh = await befriend(env, viewer, d.owner, now);
    await env.DB.prepare('UPDATE debts SET friend = ? WHERE id = ? AND friend IS NULL').bind(viewer, d.id).run();
    if (fresh) later((async () => { const u = await env.DB.prepare('SELECT name FROM users WHERE id = ?').bind(viewer).first(); await ping(env, d.owner, 'friend', { name: u.name, chat: viewer }, now); })());
    return json(await friendView(env, await find(), viewer));
  }
  if (d.st === 'paid') return json(await friendView(env, d, viewer));
  if (!['paid', 'time', 'wrong'].includes(body.act)) throw new Bad('act');
  const st = { paid: 'said', time: 'time', wrong: 'dispute' }[body.act];
  let until = null, why = null;
  if (st === 'time') {
    until = String(body.until || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || isNaN(Date.parse(until)) || until < day(now) || until > day(now + 366 * DAY)) throw new Bad('date');
  }
  if (st === 'dispute') why = words(body.why, 200);
  if (d.st === st && d.until === until && d.note === why) return json(await friendView(env, d, viewer)); // pressed twice
  if (d.acts >= 30) throw new Bad('slow', 429);
  const ok = await env.DB.prepare("UPDATE debts SET st = ?, until = ?, note = ?, acts = acts + 1, updated = ? WHERE id = ? AND st <> 'paid' RETURNING owner").bind(st, until, why, now, d.id).first();
  if (ok) later((async () => { const u = await env.DB.prepare('SELECT lang FROM users WHERE id = ?').bind(d.owner).first(); await push(env, d.owner, note(st, u.lang, d), now); })());
  if (ok && viewer && viewer === d.friend) await message(env, random(12), viewer, d.owner, st, { what: d.what, until, note: why }, d.id, now).run();
  return json(await friendView(env, await find(), viewer));
}

/* ---------- requests ---------- */
export async function handle(req, env, ctx, now = Date.now()) {
  const url = new URL(req.url), [, , what, id, act] = url.pathname.split('/'), route = `${req.method} ${what}`;
  const later = p => ctx.waitUntil(p.catch(e => console.error(e)));
  let body = {};
  if (req.method === 'POST') {
    const max = what === 'voice' ? 1500000 : 30000;
    if (+req.headers.get('content-length') > max) throw new Bad('size', 413);
    const raw = await req.text();
    if (raw.length > max) throw new Bad('size', 413);
    try { body = raw ? JSON.parse(raw) : {}; } catch { throw new Bad('json'); }
    if (!body || typeof body !== 'object') throw new Bad('json');
  }

  /* no account needed */
  if (route === 'GET key') return json({ key: (await vapid(env)).pub });
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const s = token && await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.owner WHERE s.token = ?').bind(await hash(token)).first();
  if (what === 'card') return friend(req, env, id, body, now, later, s ? s.id : null);
  if (route === 'GET invite') {
    const u = /^[\w-]{16}$/.test(id || '') && await env.DB.prepare('SELECT id, name FROM users WHERE invite = ?').bind(id).first();
    if (!u) throw new Bad('invite', 404);
    return json({ name: u.name, own: !!s && s.id === u.id });
  }
  if (route === 'POST login') {
    const c = await env.DB.prepare('DELETE FROM codes WHERE code = ? AND expires > ? RETURNING owner').bind(String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), now).first();
    if (!c) throw new Bad('code', 404);
    return json({ token: await newSession(env, c.owner, now) });
  }
  if (route === 'POST signup') {
    const uid = random(12);
    await env.DB.prepare('INSERT INTO users (id, name, lang, created) VALUES (?, ?, ?, ?)').bind(uid, words(body.name, 40), pick(body.lang, LANGS, 'en'), now).run();
    return json({ token: await newSession(env, uid, now) });
  }

  if (!s) throw new Bad('signin', 401);
  const me = s, fresh = async () => json(await state(env, me.id, now));
  const room = async n => { const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM debts WHERE owner = ?').bind(me.id).first(); if (r.n + n > 500) throw new Bad('full'); };
  const add = d => env.DB.prepare('INSERT OR IGNORE INTO debts (id, owner, bill, link, name, what, amt, since, friend, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(d.id, me.id, d.bill, random(16), d.name, d.what, d.amt, d.since, d.friend, now, now);
  const pal = async f => await areFriends(env, me.id, f) ? f : null;

  if (what === 'debt' && id) { // one friend's money
    const d = await env.DB.prepare('SELECT * FROM debts WHERE id = ? AND owner = ?').bind(id, me.id).first();
    if (!d) throw new Bad('missing', 404);
    const set = (sql, ...a) => env.DB.prepare(`UPDATE debts SET ${sql}, updated = ? WHERE id = ? AND owner = ?`).bind(...a, now, d.id, me.id).run();
    if (req.method === 'DELETE') {
      await env.DB.batch([env.DB.prepare('DELETE FROM debts WHERE id = ? AND owner = ?').bind(d.id, me.id), env.DB.prepare('DELETE FROM msgs WHERE debt = ?').bind(d.id)]);
      if (d.bill) await env.DB.prepare('DELETE FROM bills WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM debts WHERE bill = ?1)').bind(d.bill).run();
      return fresh();
    }
    if (req.method !== 'POST') throw new Bad('unknown', 404);
    const unpaid = () => { if (d.st === 'paid') throw new Bad('paid', 409); };
    const settled = async () => { // tell a connected friend their certificate is ready
      if (!d.friend) return;
      await message(env, random(12), me.id, d.friend, 'got', { what: d.what }, d.id, now).run();
      later(ping(env, d.friend, 'got', { name: me.name, what: d.what, chat: me.id }, now));
    };
    switch (act) {
      case 'card': unpaid(); await set('card = ?, seen = NULL', cardOf(body.card)); return fresh();
      case 'link': await set('friend = ?', body.friend ? await pal(body.friend) : null); return fresh();
      case 'remind': { // the same card, straight to the friend's Gimme. One a day, like everywhere else.
        const mid = key(body.id), card = cardOf(body.card);
        if (await env.DB.prepare('SELECT 1 AS x FROM msgs WHERE id = ?').bind(mid).first()) return fresh(); // pressed twice
        unpaid(); if (!await pal(d.friend)) throw new Bad('friend', 409);
        const last = await env.DB.prepare("SELECT created FROM msgs WHERE debt = ? AND kind = 'card' ORDER BY created DESC LIMIT 1").bind(d.id).first();
        if (!canSend(d, now) || last && day(last.created) === day(now)) throw new Bad('today', 409);
        await env.DB.batch([
          message(env, mid, me.id, d.friend, 'card', { ...JSON.parse(card), name: d.name, amt: d.amt - d.got, what: d.what, days: Math.max(0, Math.floor((now - d.since) / DAY)) }, d.id, now),
          env.DB.prepare('UPDATE debts SET card = ?, sent = ?, seen = NULL, updated = ? WHERE id = ?').bind(card, d.sent && day(d.sent) === day(now) ? d.sent : now, now, d.id),
        ]);
        later(ping(env, d.friend, 'card', { name: me.name, what: d.what, chat: me.id }, now));
        return fresh();
      }
      case 'sent': unpaid(); if (!canSend(d, now)) throw new Bad('today', 409); await set('sent = ?', d.sent && day(d.sent) === day(now) ? d.sent : now); return fresh();
      case 'got': if (d.st !== 'paid') { await set("was = got, got = amt, st = 'paid'"); await settled(); } return fresh();
      case 'undo': if (d.st === 'paid') await set("got = CASE WHEN was < amt THEN was ELSE 0 END, st = 'wait'"); await env.DB.prepare("DELETE FROM msgs WHERE debt = ? AND kind = 'got'").bind(d.id).run(); return fresh();
      case 'notgot': if (d.st === 'said') await set("st = 'wait'"); return fresh();
      case 'amount': {
        unpaid(); const amt = rupees(body.amt); if (amt <= d.got) throw new Bad('amount');
        await set("amt = ?, note = NULL, st = CASE WHEN st = 'dispute' THEN 'wait' ELSE st END", amt); return fresh();
      }
      case 'part': {
        const n = rupees(body.n), op = `${d.id}:${key(body.op)}`;
        if (await env.DB.prepare('SELECT 1 AS x FROM ops WHERE id = ?').bind(op).first()) return fresh(); // pressed twice
        unpaid(); if (n > d.amt - d.got) throw new Bad('amount');
        try {
          await env.DB.batch([
            env.DB.prepare('INSERT INTO ops (id, created) VALUES (?, ?)').bind(op, now),
            env.DB.prepare("UPDATE debts SET was = got, got = got + ?1, st = CASE WHEN got + ?1 = amt THEN 'paid' WHEN st = 'said' THEN 'wait' ELSE st END, updated = ?2 WHERE id = ?3 AND st <> 'paid'").bind(n, now, d.id),
          ]);
        } catch (e) {
          // Someone else got there first: the same press again, or another payment that filled the gap.
          if (!await env.DB.prepare('SELECT 1 AS x FROM ops WHERE id = ?').bind(op).first()) throw new Bad('amount', 409);
          return fresh();
        }
        if (d.got + n === d.amt) await settled();
        return fresh();
      }
    }
    throw new Bad('unknown', 404);
  }

  if (what === 'chat' && id) {
    if (!await areFriends(env, me.id, id)) throw new Bad('friend', 404);
    if (req.method !== 'POST') throw new Bad('unknown', 404);
    if (act === 'send') {
      const mid = key(body.id), text = typeof body.text === 'string' ? body.text.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : '';
      if (!text || [...text].length > 1000) throw new Bad('text');
      if (!await env.DB.prepare('SELECT 1 AS x FROM msgs WHERE id = ?').bind(mid).first()) {
        await count(env, `chat:${day(now)}:${me.id}`, CHAT_EACH, 'slow');
        await message(env, mid, me.id, id, 'text', text, null, now).run();
        later(ping(env, id, 'text', { name: me.name, text, chat: me.id }, now));
      }
    } else if (body.seen) await env.DB.batch([ // their messages are on screen now
      env.DB.prepare('UPDATE msgs SET read = ? WHERE b = ? AND a = ? AND read IS NULL').bind(now, me.id, id),
      env.DB.prepare('UPDATE debts SET seen = ? WHERE friend = ? AND owner = ? AND seen IS NULL AND sent IS NOT NULL').bind(now, me.id, id),
    ]);
    return json(await thread(env, me.id, id));
  }
  if (route === 'DELETE friend' && id) {
    if (await areFriends(env, me.id, id)) await env.DB.batch([
      env.DB.prepare('DELETE FROM friends WHERE (owner = ?1 AND friend = ?2) OR (owner = ?2 AND friend = ?1)').bind(me.id, id),
      env.DB.prepare('DELETE FROM msgs WHERE pair = ?').bind(pairOf(me.id, id)),
      env.DB.prepare('UPDATE debts SET friend = NULL WHERE (owner = ?1 AND friend = ?2) OR (owner = ?2 AND friend = ?1)').bind(me.id, id),
      env.DB.prepare('INSERT OR IGNORE INTO blocks (owner, other) VALUES (?, ?)').bind(me.id, id),
      env.DB.prepare('UPDATE users SET invite = NULL WHERE id = ?').bind(me.id),
    ]);
    return fresh();
  }
  if (route === 'POST invite') {
    if (!id) { // my own link, made the first time it is needed
      await env.DB.prepare('UPDATE users SET invite = ? WHERE id = ? AND invite IS NULL').bind(random(12), me.id).run();
      return json({ code: (await env.DB.prepare('SELECT invite FROM users WHERE id = ?').bind(me.id).first()).invite });
    }
    const u = /^[\w-]{16}$/.test(id) && await env.DB.prepare('SELECT id FROM users WHERE invite = ?').bind(id).first();
    if (!u) throw new Bad('invite', 404);
    if (await befriend(env, me.id, u.id, now)) later(ping(env, u.id, 'friend', { name: me.name, chat: me.id }, now));
    return json({ ...await state(env, me.id, now), added: u.id });
  }

  switch (route) {
    case 'GET state': return fresh();

    case 'POST bill': { // the same id sent twice makes one bill
      const bid = key(body.id), name = words(body.what, 24), total = rupees(body.total), own = rupees(body.mine ?? 0, 0);
      const list = Array.isArray(body.friends) ? body.friends : [];
      if (!list.length || list.length > 30) throw new Bad('friends');
      const friends = list.map(f => ({ name: words(f?.name, 40, 'name'), amt: rupees(f?.amt, 0), friend: f?.friend }));
      for (const f of friends) f.friend = f.friend ? await pal(f.friend) : null;
      if (new Set(friends.map(f => f.name)).size !== friends.length) throw new Bad('friends');
      if (friends.reduce((a, f) => a + f.amt, own) !== total) throw new Bad('sum');
      const owing = friends.filter(f => f.amt > 0);
      if (!owing.length) throw new Bad('friends');
      const old = await env.DB.prepare('SELECT owner FROM bills WHERE id = ?').bind(bid).first();
      if (old) { if (old.owner !== me.id) throw new Bad('id'); return fresh(); }
      await room(owing.length);
      await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO bills (id, owner, what, total, created) VALUES (?, ?, ?, ?, ?)').bind(bid, me.id, name, total, now),
        ...owing.map((f, i) => add({ id: `${bid}-${i}`, bill: bid, name: f.name, what: name, amt: f.amt, friend: f.friend, since: sinceOf(body.since, now) }))]);
      return fresh();
    }
    case 'POST debt': {
      const did = key(body.id);
      const d = { id: did, bill: null, name: words(body.name, 40, 'name'), what: words(body.what, 24), amt: rupees(body.amt), friend: body.friend ? await pal(body.friend) : null, since: sinceOf(body.since, now) };
      await room(1); await add(d).run(); return fresh();
    }

    case 'POST voice': {
      if (typeof body.audio !== 'string' || body.audio.length < 200 || !/^[A-Za-z0-9+/=]+$/.test(body.audio)) throw new Bad('audio');
      await count(env, `voice:${day(now)}:${me.id}`, VOICE_EACH); await count(env, `voice:${day(now)}`, VOICE_ALL);
      const lang = pick(body.lang, LANGS, 'en');
      let text, out;
      try {
        const h = await hear(env, body.audio); text = h.text;
        if (text) out = body.mode === 'joke' ? { heard: text, joke: await joke(env, text, lang) } : await understand(env, text, lang, h.other);
      } catch (e) { console.error('voice', e.message); throw new Bad('voicedown', 503); }
      if (!text) throw new Bad('silence', 422);
      return json(out);
    }

    case 'POST me':
      await env.DB.prepare('UPDATE users SET name = ?, lang = ?, pay = ? WHERE id = ?').bind(body.name === undefined ? me.name : words(body.name, 40, 'name'), pick(body.lang, LANGS, me.lang), body.pay === undefined ? me.pay : JSON.stringify(payDetails(body.pay)), me.id).run();
      return fresh();
    case 'DELETE me':
      await env.DB.batch([
        env.DB.prepare('DELETE FROM msgs WHERE a = ?1 OR b = ?1').bind(me.id), env.DB.prepare('DELETE FROM friends WHERE owner = ?1 OR friend = ?1').bind(me.id),
        env.DB.prepare('DELETE FROM blocks WHERE owner = ?1 OR other = ?1').bind(me.id), env.DB.prepare('UPDATE debts SET friend = NULL WHERE friend = ?').bind(me.id),
        ...['sessions', 'codes', 'bills', 'debts', 'subs'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE owner = ?`).bind(me.id)), env.DB.prepare('DELETE FROM users WHERE id = ?').bind(me.id)]);
      return json({ ok: true });
    case 'POST move': {
      const code = [...crypto.getRandomValues(new Uint8Array(8))].map(x => LETTERS[x % LETTERS.length]).join('');
      await env.DB.batch([env.DB.prepare('DELETE FROM codes WHERE owner = ? OR expires < ?').bind(me.id, now), env.DB.prepare('INSERT INTO codes (code, owner, expires) VALUES (?, ?, ?)').bind(code, me.id, now + 10 * MIN)]);
      return json({ code });
    }
    case 'POST push': {
      const { endpoint, keys } = body.sub || {};
      if (!validEndpoint(endpoint) || !/^[\w-]{87}$/.test(keys?.p256dh) || !/^[\w-]{22}$/.test(keys?.auth)) throw new Bad('push');
      await env.DB.prepare('INSERT OR REPLACE INTO subs (endpoint, owner, p256dh, auth) VALUES (?, ?, ?, ?)').bind(endpoint, me.id, keys.p256dh, keys.auth).run();
      return fresh();
    }
  }
  throw new Bad('unknown', 404);
}

/* The friend's link opens the same app, with a WhatsApp preview that gives nothing away. */
const PREVIEW = { en: ['Someone made you a card', 'Open it. It’s a funny one.'], ro: ['Kisi ne aap ke liye card banaya hai', 'Kholo, mazedar hai.'], ur: ['کسی نے آپ کے لیے کارڈ بنایا ہے', 'کھولیں، مزیدار ہے۔'] };
export function preview(html, lang, origin) {
  const [t, d] = PREVIEW[lang] || PREVIEW.en;
  return html.replace(/<!--preview-->[\s\S]*?<!--\/preview-->/, () => `<title>Gimme</title><meta name="robots" content="noindex,nofollow,noarchive"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${origin}/icons/card.png"><meta property="og:type" content="website">`);
}
async function cardPage(req, env) {
  const url = new URL(req.url), res = await env.ASSETS.fetch(new Request(url.origin + '/')), link = url.pathname.slice(3);
  const d = /^[\w-]{22}$/.test(link) && await env.DB.prepare('SELECT card FROM debts WHERE link = ?').bind(link).first();
  const h = new Headers(res.headers); h.set('x-robots-tag', 'noindex, nofollow, noarchive'); h.set('cache-control', 'no-store'); h.delete('etag'); h.delete('content-length');
  return new Response(preview(await res.text(), d?.card ? JSON.parse(d.card).lang : 'en', url.origin), { status: d ? 200 : 404, headers: h });
}

export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    try {
      if (path.startsWith('/c/')) return await cardPage(req, env);
      if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
      return await handle(req, env, ctx);
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.message }, e.status);
      console.error(e.stack || e);
      return json({ error: 'server' }, 500);
    }
  },
};
