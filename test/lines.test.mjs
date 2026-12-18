import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINES, usable, cardData, certData } from '../public/lines.js';
import { T } from '../public/i18n.js';

test('at least 8 lines per mood in every language, all short enough to save', () => {
  for (const lang of ['en', 'ro', 'ur']) for (const mood of ['sweet', 'drama', 'mum', 'notice', 'straight']) {
    const l = LINES[lang][mood]; assert.ok(l.length >= 8, lang + mood); assert.equal(new Set(l.map(x => x[1])).size, l.length);
    for (const [h, b] of l) { assert.ok([...h].length <= 40 && [...b].length <= 220, h); assert.ok(!/\{(?!amt|name|what|days)/.test(h + b), h); if (lang === 'ur') assert.ok(!/[a-z]/i.test((h + b).replace(/\{\w+\}/g, '')), h); }
    assert.ok(usable(mood, lang, { days: 0, what: 'Rent' }).length >= 5);
  }
});
test('names can never fill other blanks or break the text', () => {
  const c = cardData({ mood: 'sweet', lang: 'en', h: '{name}', b: '{name} {amt}' }, { name: '$& {amt}', amt: 5, what: 'x', days: 0, from: '$1' });
  assert.equal(c.h, '$& {amt}'); assert.ok(c.foot.includes('$1')); assert.ok(certData('$&', 'ro').b.includes('$&'));
});
test('every screen text exists in all three languages with the same blanks', () => {
  const blanks = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k in T) { assert.equal(T[k].length, 3, k); T[k].forEach(s => { assert.ok(s, k); assert.equal(blanks(s), blanks(T[k][0]), k); }); }
});
