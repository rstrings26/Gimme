import { push, vapid, validEndpoint, b64 } from './push.js';
import { note, LANGS } from './texts.js';
import { hear, understand, joke } from './voice.js';
import { MAX } from '../public/money.js';

const DAY = 86400000, MIN = 60000, LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const MOODS = ['sweet', 'drama', 'mum', 'notice', 'straight'], PAY = ['easypaisa', 'jazzcash', 'raast', 'bank', 'title'];
const VOICE_EACH = 30, VOICE_ALL = 150; // a day, to stay inside the free allowance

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

const mine = (d, now) => ({ id: d.id, bill: d.bill, link: d.link, name: d.name, what: d.what, amt: d.amt, got: d.got, since: d.since, st: d.st, until: d.until, note: d.note, card: d.card && JSON.parse(d.card), sent: d.sent, canSend: canSend(d, now), created: d.created, updated: d.updated });
async function state(env, id, now) {
  const [u, debts, subs] = (await env.DB.batch([
    env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id),
    env.DB.prepare('SELECT * FROM debts WHERE owner = ? ORDER BY created DESC, rowid LIMIT 500').bind(id),
    env.DB.prepare('SELECT COUNT(*) AS n FROM subs WHERE owner = ?').bind(id),
  ])).map(r => r.results);
  return { now, me: { name: u[0].name, lang: u[0].lang, pay: JSON.parse(u[0].pay), push: subs[0].n > 0 }, debts: debts.map(d => mine(d, now)) };
}
async function newSession(env, owner, now) {
  const token = random(32);
  await env.DB.prepare('INSERT INTO sessions (token, owner, created) VALUES (?, ?, ?)').bind(await hash(token), owner, now).run();
  return token;
}
async function count(env, k, max) {
  const r = await env.DB.prepare('INSERT INTO usage (key, n) VALUES (?, 1) ON CONFLICT (key) DO UPDATE SET n = n + 1 RETURNING n').bind(k).first();
  if (r.n > max) throw new Bad('voicelimit', 429);
}

/* ---------- what the friend sees: only their own share, never other names or amounts ---------- */
async function friendView(env, d) {
  const u = await env.DB.prepare('SELECT name, pay FROM users WHERE id = ?').bind(d.owner).first();
  const b = d.bill && await env.DB.prepare('SELECT total FROM bills WHERE id = ?').bind(d.bill).first();
  return { from: u.name, name: d.name, what: d.what, amt: d.amt, got: d.got, total: b ? b.total : null, since: d.since, st: d.st, until: d.until, note: d.note, card: d.card && JSON.parse(d.card), pay: d.st === 'paid' ? {} : JSON.parse(u.pay) };
}
async function friend(req, env, link, body, now, later) {
  const find = () => env.DB.prepare('SELECT * FROM debts WHERE link = ?').bind(link).first();
  const d = /^[\w-]{22}$/.test(link || '') && await find();
  if (!d) throw new Bad('gone', 404);
  if (req.method === 'GET') return json(await friendView(env, d));
  if (req.method !== 'POST') throw new Bad('unknown', 404);
  if (d.st === 'paid') return json(await friendView(env, d));
  if (!['paid', 'time', 'wrong'].includes(body.act)) throw new Bad('act');
  const st = { paid: 'said', time: 'time', wrong: 'dispute' }[body.act];
  let until = null, why = null;
  if (st === 'time') {
    until = String(body.until || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || isNaN(Date.parse(until)) || until < day(now) || until > day(now + 366 * DAY)) throw new Bad('date');
  }
  if (st === 'dispute') why = words(body.why, 200);
  if (d.st === st && d.until === until && d.note === why) return json(await friendView(env, d)); // pressed twice
  if (d.acts >= 30) throw new Bad('slow', 429);
  const ok = await env.DB.prepare("UPDATE debts SET st = ?, until = ?, note = ?, acts = acts + 1, updated = ? WHERE id = ? AND st <> 'paid' RETURNING owner").bind(st, until, why, now, d.id).first();
  if (ok) later((async () => { const u = await env.DB.prepare('SELECT lang FROM users WHERE id = ?').bind(d.owner).first(); await push(env, d.owner, note(st, u.lang, d), now); })());
  return json(await friendView(env, await find()));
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
  if (what === 'card') return friend(req, env, id, body, now, later);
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

  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const s = token && await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.owner WHERE s.token = ?').bind(await hash(token)).first();
  if (!s) throw new Bad('signin', 401);
  const me = s, fresh = async () => json(await state(env, me.id, now));
  const room = async n => { const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM debts WHERE owner = ?').bind(me.id).first(); if (r.n + n > 500) throw new Bad('full'); };
  const add = d => env.DB.prepare('INSERT OR IGNORE INTO debts (id, owner, bill, link, name, what, amt, since, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(d.id, me.id, d.bill, random(16), d.name, d.what, d.amt, d.since, now, now);

  if (what === 'debt' && id) { // one friend's money
    const d = await env.DB.prepare('SELECT * FROM debts WHERE id = ? AND owner = ?').bind(id, me.id).first();
    if (!d) throw new Bad('missing', 404);
    const set = (sql, ...a) => env.DB.prepare(`UPDATE debts SET ${sql}, updated = ? WHERE id = ? AND owner = ?`).bind(...a, now, d.id, me.id).run();
    if (req.method === 'DELETE') {
      await env.DB.prepare('DELETE FROM debts WHERE id = ? AND owner = ?').bind(d.id, me.id).run();
      if (d.bill) await env.DB.prepare('DELETE FROM bills WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM debts WHERE bill = ?1)').bind(d.bill).run();
      return fresh();
    }
    if (req.method !== 'POST') throw new Bad('unknown', 404);
    const unpaid = () => { if (d.st === 'paid') throw new Bad('paid', 409); };
    switch (act) {
      case 'card': unpaid(); await set('card = ?', cardOf(body.card)); return fresh();
      case 'sent': unpaid(); if (!canSend(d, now)) throw new Bad('today', 409); await set('sent = ?', d.sent && day(d.sent) === day(now) ? d.sent : now); return fresh();
      case 'got': if (d.st !== 'paid') await set("was = got, got = amt, st = 'paid'"); return fresh();
      case 'undo': if (d.st === 'paid') await set("got = CASE WHEN was < amt THEN was ELSE 0 END, st = 'wait'"); return fresh();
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
        }
        return fresh();
      }
    }
    throw new Bad('unknown', 404);
  }

  switch (route) {
    case 'GET state': return fresh();

    case 'POST bill': { // the same id sent twice makes one bill
      const bid = key(body.id), name = words(body.what, 24), total = rupees(body.total), own = rupees(body.mine ?? 0, 0);
      const list = Array.isArray(body.friends) ? body.friends : [];
      if (!list.length || list.length > 30) throw new Bad('friends');
      const friends = list.map(f => ({ name: words(f?.name, 40, 'name'), amt: rupees(f?.amt, 0) }));
      if (new Set(friends.map(f => f.name)).size !== friends.length) throw new Bad('friends');
      if (friends.reduce((a, f) => a + f.amt, own) !== total) throw new Bad('sum');
      const owing = friends.filter(f => f.amt > 0);
      if (!owing.length) throw new Bad('friends');
      const old = await env.DB.prepare('SELECT owner FROM bills WHERE id = ?').bind(bid).first();
      if (old) { if (old.owner !== me.id) throw new Bad('id'); return fresh(); }
      await room(owing.length);
      await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO bills (id, owner, what, total, created) VALUES (?, ?, ?, ?, ?)').bind(bid, me.id, name, total, now),
        ...owing.map((f, i) => add({ id: `${bid}-${i}`, bill: bid, name: f.name, what: name, amt: f.amt, since: sinceOf(body.since, now) }))]);
      return fresh();
    }
    case 'POST debt': {
      const did = key(body.id);
      const d = { id: did, bill: null, name: words(body.name, 40, 'name'), what: words(body.what, 24), amt: rupees(body.amt), since: sinceOf(body.since, now) };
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
      await env.DB.batch([...['sessions', 'codes', 'bills', 'debts', 'subs'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE owner = ?`).bind(me.id)), env.DB.prepare('DELETE FROM users WHERE id = ?').bind(me.id)]);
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
