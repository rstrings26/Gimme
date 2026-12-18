// Whole rupees only. Used by the app, the server and the tests.
export const MAX = 99999999;

/** Digits only, in English or Urdu numerals. */
export const num = v => Math.min(MAX, parseInt(String(v ?? '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 12) || '0', 10));

/** who: list of keys. fixed: shares set by hand. Everyone else splits the rest; the first few take the extra rupees. */
export function split(total, who, fixed = {}) {
  const out = {}, un = who.filter(w => !(w in fixed));
  const rest = total - who.reduce((a, w) => a + (w in fixed ? (out[w] = fixed[w]) : 0), 0);
  const base = Math.floor(rest / (un.length || 1)), over = un.length ? rest % un.length : 0;
  un.forEach((w, i) => out[w] = base + (i < over ? 1 : 0));
  return { out, extra: un.slice(0, over) };
}

/** Sets one share by hand. Older hand-set shares give way if needed, so the total is always exact. */
export function setShare(total, who, fixed, w, v) {
  v = who.length === 1 ? total : Math.max(0, Math.min(Math.floor(v), total));
  let room = total - v;
  const keep = Object.entries(fixed).filter(([k]) => k !== w && who.includes(k)).reverse().filter(([, a]) => a <= room && (room -= a, true)).reverse();
  if (who.length > 1 && keep.length >= who.length - 1) keep.shift();
  return Object.fromEntries([...keep, [w, v]]);
}
