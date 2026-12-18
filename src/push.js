// Web Push: RFC 8291 encryption and RFC 8292 (VAPID) sign-in, using only WebCrypto.
const te = new TextEncoder();
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', namedCurve: 'P-256' };

export const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

/** Keys are made once and kept in the database, so there is nothing to set up by hand. */
export async function vapid(env) {
  const read = () => env.DB.prepare("SELECT value FROM meta WHERE key = 'vapid'").first();
  let row = await read();
  if (!row) {
    const pair = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']);
    const value = JSON.stringify({ pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey) });
    await env.DB.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('vapid', ?)").bind(value).run();
    row = await read();
  }
  return JSON.parse(row.value);
}

// Only the browsers' own push services, so the server can't be pointed at other addresses.
const HOSTS = /^(fcm\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
export function validEndpoint(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname);
  } catch { return false; }
}

async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

export async function encrypt(text, p256dh, auth) {
  const theirs = unb64(p256dh);
  const pair = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const pub = await crypto.subtle.importKey('raw', theirs, CURVE, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, pair.privateKey, 256));
  const ikm = await hkdf(unb64(auth), shared, join(te.encode('WebPush: info\0'), theirs, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(te.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, sealed);
}

async function authorization(keys, endpoint, now) {
  const part = o => b64(te.encode(JSON.stringify(o)));
  const body = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43200, sub: 'https://github.com/rstrings26/gimme' });
  const key = await crypto.subtle.importKey('jwk', keys.jwk, SIGN, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(body));
  return `vapid t=${body}.${b64(sig)}, k=${keys.pub}`;
}

/** Sends to every phone the person uses, and forgets phones that have unsubscribed. */
export async function push(env, userId, payload, now = Date.now()) {
  const { results } = await env.DB.prepare('SELECT * FROM subs WHERE owner = ? LIMIT 5').bind(userId).all();
  if (!results.length) return 0;
  const keys = await vapid(env);
  const sent = await Promise.all(results.map(async sub => {
    try {
      const res = await fetch(sub.endpoint, {
        method: 'POST',
        headers: { authorization: await authorization(keys, sub.endpoint, now), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high' },
        body: await encrypt(JSON.stringify(payload), sub.p256dh, sub.auth)
      });
      if (res.status === 404 || res.status === 410) await env.DB.prepare('DELETE FROM subs WHERE endpoint = ?').bind(sub.endpoint).run();
      else if (!res.ok) console.error('push refused', res.status, await res.text());
      if (res.ok) console.log('push sent', payload.kind);
      return res.ok;
    } catch (e) {
      console.error('push failed', e.message);
      return false;
    }
  }));
  return sent.filter(Boolean).length;
}
