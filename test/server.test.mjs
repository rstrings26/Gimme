// Runs the real server code against an in-memory database, with a clock we control.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import * as ece from 'http_ece';
import { handle, preview } from '../src/index.js';
import { draft } from '../src/voice.js';

const HOUR = 3600000; let env, now, pushes, phones, waiting;
function d1(db) {
  const wrap = (sql, args = []) => ({
    bind: (...a) => { const list = []; const plain = /\?\d/.test(sql) ? sql.replace(/\?(\d)/g, (_, i) => { list.push(a[i - 1]); return '?'; }) : (list.push(...a), sql); return wrap(plain, list); },
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).all(...args)[0]; return r ? { ...r } : null; },
    run: async () => { db.prepare(sql).run(...args); return {}; },
  });
  return { prepare: sql => wrap(sql), batch: async list => { db.exec('BEGIN'); try { const out = []; for (const s of list) out.push(await s.all()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
beforeEach(() => {
  const db = new DatabaseSync(':memory:'); for (const f of ['0001_init', '0002_friends']) db.exec(readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), 'utf8'));
  env = { DB: d1(db), raw: db }; now = Date.parse('2026-12-19T14:00+05:00'); pushes = []; phones = new Map(); waiting = [];
  globalThis.fetch = async (url, o) => { const { owner, ecdh, auth } = phones.get(url); pushes.push({ to: owner, ...JSON.parse(ece.decrypt(Buffer.from(o.body), { version: 'aes128gcm', privateKey: ecdh, authSecret: auth })) }); return new Response(null, { status: 201 }); };
});
async function call(token, method, path, body) {
  const req = new Request('https://gimme.test/api/' + path, { method, headers: token ? { authorization: 'Bearer ' + token } : {}, body: body && JSON.stringify(body) });
  const res = await handle(req, env, { waitUntil: p => waiting.push(p) }, now); await Promise.all(waiting.splice(0)); return res.json();
}
const fails = (p, code) => assert.rejects(p, e => e.message === code);
const signup = async (name = 'Zoya', lang = 'en') => (await call(null, 'POST', 'signup', { name, lang })).token;
const id = () => crypto.randomBytes(12).toString('hex');
async function phone(token, owner) {
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const auth = crypto.randomBytes(16).toString('base64url'), endpoint = 'https://fcm.googleapis.com/fcm/send/' + owner;
  phones.set(endpoint, { owner, ecdh, auth }); await call(token, 'POST', 'push', { sub: { endpoint, keys: { p256dh: ecdh.getPublicKey('base64url'), auth } } });
}
const bill = (extra = {}) => ({ id: id(), what: 'Biryani', total: 6000, mine: 1500, friends: ['Ali', 'Bilal', 'Maha'].map(name => ({ name, amt: 1500 })), ...extra });
async function one(token, amt = 1500) { const s = await call(token, 'POST', 'debt', { id: id(), name: 'Ali', what: 'Chai', amt }); return s.debts[0]; }
const only = s => s.debts[0];

test('a bill makes one private link per friend, and sending it twice makes one bill', async () => {
  const z = await signup(), b = bill(); await call(z, 'POST', 'bill', b); const s = await call(z, 'POST', 'bill', b);
  assert.equal(s.debts.length, 3); assert.equal(new Set(s.debts.map(d => d.link)).size, 3); s.debts.forEach(d => assert.match(d.link, /^[\w-]{22}$/));
});
test('a bill that does not add up is refused', async () => {
  const z = await signup();
  await fails(call(z, 'POST', 'bill', bill({ total: 6001 })), 'sum'); await fails(call(z, 'POST', 'bill', bill({ mine: 1500.5 })), 'amount'); await fails(call(z, 'POST', 'bill', bill({ mine: -1500, total: 3000 })), 'amount');
  await fails(call(z, 'POST', 'bill', bill({ friends: [{ name: 'Ali', amt: 4500 }, { name: 'Ali', amt: 0 }] })), 'friends');
  for (const amt of [0, -5, 1.5, '1500', 1e9, null]) await fails(call(z, 'POST', 'debt', { id: id(), name: 'Ali', what: 'Chai', amt }), 'amount');
});
test('the friend sees only their own share', async () => {
  const z = await signup(); await call(z, 'POST', 'me', { pay: { easypaisa: '0300 1234567', title: 'Zoya K' } });
  const s = await call(z, 'POST', 'bill', bill()), ali = s.debts.find(d => d.name === 'Ali'), v = await call(null, 'GET', 'card/' + ali.link);
  assert.equal(v.amt, 1500); assert.equal(v.total, 6000); assert.equal(v.from, 'Zoya'); assert.equal(v.pay.easypaisa, '0300 1234567');
  const text = JSON.stringify(v); for (const secret of ['Bilal', 'Maha', ali.id, ali.bill]) assert.ok(!text.includes(secret));
});
test('people cannot see or touch each other’s money', async () => {
  const z = await signup(), x = await signup('Other'), d = await one(z);
  assert.equal((await call(x, 'GET', 'state')).debts.length, 0);
  for (const a of ['got', 'notgot', 'undo', 'sent']) await fails(call(x, 'POST', `debt/${d.id}/${a}`, {}), 'missing');
  await fails(call(x, 'DELETE', 'debt/' + d.id), 'missing'); await fails(call(null, 'GET', 'state'), 'signin'); await fails(call('wrong', 'GET', 'state'), 'signin');
  const b = bill(); await call(z, 'POST', 'bill', b); await fails(call(x, 'POST', 'bill', b), 'id');
});
test('“I’ve paid” is only a claim until the owner confirms', async () => {
  const z = await signup(); await phone(z, 'zoya'); const d = await one(z);
  assert.equal((await call(null, 'POST', 'card/' + d.link, { act: 'paid' })).st, 'said');
  assert.deepEqual(pushes.map(p => p.title), ['Ali says: paid!']); assert.equal(pushes[0].url, '/#p-' + d.id);
  await call(null, 'POST', 'card/' + d.link, { act: 'paid' }); assert.equal(pushes.length, 1); // double tap
  let s = only(await call(z, 'GET', 'state')); assert.equal(s.st, 'said'); assert.equal(s.got, 0);
  assert.equal(only(await call(z, 'POST', `debt/${d.id}/notgot`)).st, 'wait');
  await call(null, 'POST', 'card/' + d.link, { act: 'paid' }); s = only(await call(z, 'POST', `debt/${d.id}/got`)); assert.equal(s.st, 'paid'); assert.equal(s.got, 1500);
  const v = await call(null, 'POST', 'card/' + d.link, { act: 'wrong', why: 'x' }); assert.equal(v.st, 'paid'); assert.deepEqual(v.pay, {});
  s = only(await call(z, 'POST', `debt/${d.id}/undo`)); assert.equal(s.st, 'wait'); assert.equal(s.got, 0);
});
test('the friend can never mark it paid or change the amount', async () => {
  const z = await signup(), d = await one(z);
  for (const act of ['got', 'part', 'amount', undefined, '__proto__', 'constructor']) await fails(call(null, 'POST', 'card/' + d.link, { act, amt: 1, n: 1 }), 'act');
});
test('more time needs a real date; “not right” needs a reason', async () => {
  const z = await signup(); await phone(z, 'zoya'); const d = await one(z), c = 'card/' + d.link;
  for (const until of ['', '2026-12-18', '2030-01-01', '2026-13-45', 'soon']) await fails(call(null, 'POST', c, { act: 'time', until }), 'date');
  assert.equal((await call(null, 'POST', c, { act: 'time', until: '2026-12-25' })).until, '2026-12-25');
  await fails(call(null, 'POST', c, { act: 'wrong', why: '  ' }), 'text');
  const v = await call(null, 'POST', c, { act: 'wrong', why: 'I only had chai' }); assert.equal(v.st, 'dispute'); assert.equal(v.until, null);
  const s = only(await call(z, 'POST', `debt/${d.id}/amount`, { amt: 300 })); assert.equal(s.amt, 300); assert.equal(s.st, 'wait'); assert.equal(s.note, null);
  assert.equal(pushes.length, 2);
});
test('part payments: double press counts once, never more than is owed', async () => {
  const z = await signup(), d = await one(z), p = `debt/${d.id}/part`, op = id();
  await call(z, 'POST', p, { n: 500, op }); let s = only(await call(z, 'POST', p, { n: 500, op })); assert.equal(s.got, 500); assert.equal(s.st, 'wait');
  await fails(call(z, 'POST', p, { n: 1001, op: id() }), 'amount'); await fails(call(z, 'POST', `debt/${d.id}/amount`, { amt: 500 }), 'amount');
  s = only(await call(z, 'POST', p, { n: 1000, op: id() })); assert.equal(s.st, 'paid'); assert.equal(s.got, 1500);
  await fails(call(z, 'POST', p, { n: 1, op: id() }), 'paid'); s = only(await call(z, 'POST', `debt/${d.id}/undo`)); assert.equal(s.got, 500);
});
test('one reminder a day', async () => {
  const z = await signup(), d = await one(z), p = `debt/${d.id}/sent`;
  await call(z, 'POST', p); now += 10 * 60000; assert.equal(only(await call(z, 'POST', p)).canSend, true);
  now += 10 * 60000; await fails(call(z, 'POST', p), 'today'); now += 9.5 * HOUR; await fails(call(z, 'POST', p), 'today'); now += 2 * HOUR; assert.ok(await call(z, 'POST', p)); // past midnight in Pakistan
});
test('a deleted item’s link stops working', async () => {
  const z = await signup(), d = await one(z); await call(z, 'DELETE', 'debt/' + d.id);
  await fails(call(null, 'GET', 'card/' + d.link), 'gone'); await fails(call(null, 'POST', 'card/' + d.link, { act: 'paid' }), 'gone'); await fails(call(null, 'GET', 'card/short'), 'gone');
  const e = await one(z); await call(z, 'DELETE', 'me'); await fails(call(null, 'GET', 'card/' + e.link), 'gone'); await fails(call(z, 'GET', 'state'), 'signin');
  for (const t of ['users', 'sessions', 'debts', 'bills', 'subs']) assert.equal(env.raw.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, 0);
});
test('cards keep their words and language', async () => {
  const z = await signup(), d = await one(z);
  await call(z, 'POST', `debt/${d.id}/card`, { card: { mood: 'drama', lang: 'ur', h: 'دھوکا', b: 'اب {amt} بھیجو', evil: 1 } });
  assert.deepEqual((await call(null, 'GET', 'card/' + d.link)).card, { mood: 'drama', lang: 'ur', h: 'دھوکا', b: 'اب {amt} بھیجو' });
  await fails(call(z, 'POST', `debt/${d.id}/card`, { card: { h: '', b: '' } }), 'text'); await fails(call(z, 'POST', `debt/${d.id}/card`, { card: { h: 'x', b: 'y'.repeat(221) } }), 'text');
});
test('card and CNIC numbers are refused as payment details', async () => {
  const z = await signup(), pay = p => call(z, 'POST', 'me', { pay: p });
  await fails(pay({ bank: '4111 1111 1111 1111' }), 'card'); await fails(pay({ raast: '42101-1234567-1' }), 'cnic'); await fails(pay({ bank: '<b>hi</b>' }), 'pay');
  assert.deepEqual((await pay({ bank: 'PK36 SCBL 0000 0011 2345 6702', other: 'x' })).me.pay, { bank: 'PK36 SCBL 0000 0011 2345 6702' });
});
test('a new account is in English unless the person chose otherwise', async () => {
  assert.equal((await call((await call(null, 'POST', 'signup', { name: 'A' })).token, 'GET', 'state')).me.lang, 'en'); assert.equal((await call(await signup('B', 'ur'), 'GET', 'state')).me.lang, 'ur');
});
test('notifications use the owner’s language', async () => {
  const z = await signup('Zoya', 'ro'); await phone(z, 'zoya'); const d = await one(z); await call(null, 'POST', 'card/' + d.link, { act: 'paid' }); assert.equal(pushes[0].title, 'Ali ne kaha: de diye!');
});
test('moving to another phone: the code works once, for ten minutes', async () => {
  const z = await signup(); await one(z); const { code } = await call(z, 'POST', 'move'); const { token } = await call(null, 'POST', 'login', { code: code.toLowerCase() });
  assert.equal((await call(token, 'GET', 'state')).debts.length, 1); await fails(call(null, 'POST', 'login', { code }), 'code');
  const c = (await call(z, 'POST', 'move')).code; now += 11 * 60000; await fails(call(null, 'POST', 'login', { code: c }), 'code');
});
test('the WhatsApp preview gives nothing away', () => {
  const out = preview('<head><!--preview--><title>x</title><!--/preview--></head>', 'en', 'https://g.test'); assert.match(out, /noindex/); assert.ok(!/Rs|Zoya|1500|\{/.test(out));
});
test('voice never saves anything and cleans what it heard', async () => {
  assert.deepEqual(draft({ kind: 'split', what: 'Biryani', amount: 6000, names: ['Ali', 'Ali', ' Maha ', 7], me: true, days: 0 }, 'x'), { heard: 'x', kind: 'split', what: 'Biryani', amt: 6000, names: ['Ali', 'Maha'], me: true, days: 0 });
  assert.equal(draft({ amount: -5 }, 'x').amt, 0); assert.equal(draft({ amount: 1e15 }, 'x').amt, 0); assert.deepEqual(draft({}, 'x').names, []); assert.equal(draft({ kind: 'one', names: ['A', 'B'] }, '').kind, 'split');
  const z = await signup(); let n = 0;
  env.AI = { run: async (m, i) => { n++; return i.audio ? (i.language ? { text: 'علی نے پندرہ سو دینے ہیں' } : { text: 'अली ने पंद्रह सौ देने हैं' }) : { response: '```json\n{"kind":"one","what":"","amount":1500,"names":["Ali"]}\n```' }; } };
  const r = await call(z, 'POST', 'voice', { audio: 'A'.repeat(400) }); assert.equal(n, 3); assert.equal(r.heard, 'علی نے پندرہ سو دینے ہیں'); assert.equal(r.amt, 1500); assert.equal((await call(z, 'GET', 'state')).debts.length, 0);
  for (let i = 0; i < 29; i++) await call(z, 'POST', 'voice', { audio: 'A'.repeat(400) }); await fails(call(z, 'POST', 'voice', { audio: 'A'.repeat(400) }), 'voicelimit');
  await fails(call(null, 'POST', 'voice', { audio: 'A'.repeat(400) }), 'signin');
});

/* ---------- friends and chat ---------- */
async function pals() { // Zoya and Ali, connected by Zoya's friend link
  const z = await signup('Zoya'), a = await signup('Ali'), { code } = await call(z, 'POST', 'invite'); const s = await call(a, 'POST', 'invite/' + code);
  return { z, a, zid: s.added, aid: (await call(z, 'GET', 'state')).friends[0].id, code };
}
const CARD = { mood: 'sweet', lang: 'en', h: 'Come home!', b: 'Your {amt} misses me.' };
test('a friend link connects two people, once, and only with the link', async () => {
  const { z, a, zid, aid, code } = await pals(); assert.match(code, /^[\w-]{16}$/); await call(a, 'POST', 'invite/' + code);
  const s = await call(z, 'GET', 'state'); assert.equal(s.friends.length, 1); assert.equal(s.friends[0].name, 'Ali'); assert.equal(s.friends[0].unread, 0);
  assert.equal((await call(null, 'GET', 'invite/' + code)).name, 'Zoya'); await fails(call(z, 'POST', 'invite/' + code), 'self'); await fails(call(a, 'POST', 'invite/AAAAAAAAAAAAAAAA'), 'invite');
  const x = await signup('Stranger'); await fails(call(x, 'POST', `chat/${zid}/send`, { id: id(), text: 'hi' }), 'friend'); await fails(call(x, 'POST', 'chat/' + aid, { seen: true }), 'friend');
});
test('chat arrives once, notifies, and shows when it was read', async () => {
  const { z, a, zid, aid } = await pals(); await phone(a, 'ali'); const m = { id: id(), text: '  Salam\n<b>yaar</b> ' };
  await call(z, 'POST', `chat/${aid}/send`, m); let c = await call(z, 'POST', `chat/${aid}/send`, m);
  assert.equal(c.msgs.length, 1); assert.equal(c.msgs[0].body, 'Salam\n<b>yaar</b>'); assert.equal(c.msgs[0].read, null); assert.equal(pushes.length, 1); assert.equal(pushes[0].title, 'Zoya'); assert.equal(pushes[0].url, '/#c-' + zid);
  assert.equal((await call(a, 'GET', 'state')).friends[0].unread, 1);
  await call(z, 'POST', 'chat/' + aid, { seen: true }); assert.equal((await call(a, 'GET', 'state')).friends[0].unread, 1); // reading your own does not count
  await call(a, 'POST', 'chat/' + zid, {}); assert.equal((await call(a, 'GET', 'state')).friends[0].unread, 1);
  now += HOUR; await call(a, 'POST', 'chat/' + zid, { seen: true }); c = await call(z, 'POST', 'chat/' + aid, {}); assert.equal(c.msgs[0].read, now); assert.equal((await call(a, 'GET', 'state')).friends[0].unread, 0);
  for (const text of ['', '   ', 'x'.repeat(1001), 5, null]) await fails(call(z, 'POST', `chat/${aid}/send`, { id: id(), text }), 'text');
});
test('a reminder in Gimme: once a day, private, no amount in the notification, and read status', async () => {
  const { z, a, zid, aid } = await pals(); await phone(a, 'ali'); const did = id();
  await call(z, 'POST', 'debt', { id: did, name: 'Ali', what: 'Chai', amt: 1500, friend: aid }); assert.equal((await call(a, 'GET', 'state')).owe.length, 0); assert.equal(pushes.length, 0); // nothing until Zoya presses send
  const r = { id: id(), card: CARD }; await call(z, 'POST', `debt/${did}/remind`, r); let s = await call(z, 'POST', `debt/${did}/remind`, r);
  assert.equal(pushes.length, 1); assert.ok(!/1,?500/.test(JSON.stringify(pushes[0]))); assert.ok(s.debts[0].sent); assert.equal(s.debts[0].seen, null);
  await fails(call(z, 'POST', `debt/${did}/remind`, { id: id(), card: CARD }), 'today');
  const st = await call(a, 'GET', 'state'); assert.equal(st.owe[0].amt, 1500); assert.equal(st.owe[0].name, 'Zoya'); assert.ok(!JSON.stringify(st.owe).includes(did));
  const c = await call(a, 'POST', 'chat/' + zid, { seen: true }); assert.equal(c.msgs[0].body.h, 'Come home!'); assert.equal(c.msgs[0].link, st.owe[0].link); assert.equal(c.msgs[0].debt, null);
  assert.equal((await call(z, 'GET', 'state')).debts[0].seen, now); now += 24 * HOUR; s = await call(z, 'POST', `debt/${did}/remind`, { id: id(), card: CARD }); assert.equal(s.debts[0].seen, null); assert.equal(pushes.length, 2);
});
test('opening a shared card counts as seen, unless it is the owner looking', async () => {
  const z = await signup(), d = await one(z); await call(z, 'POST', 'card/' + d.link, { act: 'seen' }); assert.equal(only(await call(z, 'GET', 'state')).seen, null);
  await call(null, 'GET', 'card/' + d.link); assert.equal(only(await call(z, 'GET', 'state')).seen, null); await call(null, 'POST', 'card/' + d.link, { act: 'seen' }); assert.equal(only(await call(z, 'GET', 'state')).seen, now);
});
test('a card can be connected to one account only, and answers show in the chat', async () => {
  const z = await signup(), a = await signup('Ali'), x = await signup('Other'), d = await one(z), path = 'card/' + d.link; await phone(a, 'ali');
  await fails(call(null, 'POST', path, { act: 'join' }), 'signin'); await fails(call(z, 'POST', path, { act: 'join' }), 'self');
  const v = await call(a, 'POST', path, { act: 'join' }); assert.ok(v.chat); await fails(call(x, 'POST', path, { act: 'join' }), 'taken'); assert.equal((await call(x, 'GET', path)).chat, null); assert.equal((await call(null, 'GET', path)).taken, true);
  await call(null, 'POST', path, { act: 'wrong', why: 'x' }); assert.equal((await call(a, 'POST', 'chat/' + v.chat, {})).msgs.length, 0); // someone else with the link cannot speak as Ali
  await call(a, 'POST', path, { act: 'paid' }); await call(z, 'POST', `debt/${d.id}/got`, {}); const c = await call(a, 'POST', 'chat/' + v.chat, {}); assert.deepEqual(c.msgs.map(m => m.kind), ['said', 'got']); assert.equal(pushes.at(-1).title, 'Zoya got your money');
  await call(z, 'POST', `debt/${d.id}/undo`, {}); assert.equal((await call(a, 'POST', 'chat/' + v.chat, {})).msgs.length, 1);
  await call(z, 'DELETE', 'debt/' + d.id); assert.equal((await call(a, 'POST', 'chat/' + v.chat, {})).msgs.length, 0); assert.equal((await call(a, 'GET', 'state')).owe.length, 0);
});
test('removing a friend ends the chat for both, and they cannot add themselves back', async () => {
  const { z, a, zid, aid, code } = await pals(); await call(z, 'POST', 'debt', { id: id(), name: 'Ali', what: 'Chai', amt: 9, friend: aid }); await call(a, 'POST', `chat/${zid}/send`, { id: id(), text: 'hi' });
  const s = await call(z, 'DELETE', 'friend/' + aid); assert.equal(s.friends.length, 0); assert.equal(s.debts[0].friend, null); assert.equal((await call(a, 'GET', 'state')).friends.length, 0); assert.equal(env.raw.prepare('SELECT COUNT(*) n FROM msgs').get().n, 0);
  await fails(call(a, 'POST', `chat/${zid}/send`, { id: id(), text: 'hi' }), 'friend'); await fails(call(a, 'POST', 'invite/' + code), 'invite');
  const fresh = (await call(z, 'POST', 'invite')).code; assert.notEqual(fresh, code); await fails(call(a, 'POST', 'invite/' + fresh), 'blocked');
  const back = (await call(a, 'POST', 'invite')).code; assert.equal((await call(z, 'POST', 'invite/' + back)).friends.length, 1); // unless Zoya wants them back
});
test('a debt cannot be tied to a stranger, and deleting an account leaves nothing behind', async () => {
  const { z, a, aid } = await pals(), x = await signup('Other'); const s = await call(x, 'POST', 'debt', { id: id(), name: 'Ali', what: 'Chai', amt: 9, friend: aid }); assert.equal(s.debts[0].friend, null);
  await call(x, 'POST', `debt/${s.debts[0].id}/link`, { friend: aid }); await fails(call(x, 'POST', `debt/${s.debts[0].id}/remind`, { id: id(), card: CARD }), 'friend');
  await call(z, 'POST', `chat/${aid}/send`, { id: id(), text: 'hi' }); await call(a, 'DELETE', 'me'); const t = await call(z, 'GET', 'state'); assert.equal(t.friends.length, 0); for (const n of ['msgs', 'friends', 'blocks']) assert.equal(env.raw.prepare(`SELECT COUNT(*) n FROM ${n}`).get().n, 0);
});
