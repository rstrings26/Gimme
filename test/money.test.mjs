import { test } from 'node:test';
import assert from 'node:assert/strict';
import { split, setShare, num, MAX } from '../public/money.js';
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

test('equal split', () => assert.deepEqual(split(6000, ['me', 'f0', 'f1', 'f2']).out, { me: 1500, f0: 1500, f1: 1500, f2: 1500 }));
test('uneven split names who pays the extra rupee', () => {
  const r = split(1000, ['me', 'f0', 'f1']); assert.deepEqual(r.out, { me: 334, f0: 333, f1: 333 }); assert.deepEqual(r.extra, ['me']);
  assert.deepEqual(split(11, ['f0', 'f1', 'f2']).extra, ['f0', 'f1']);
});
test('less money than people still adds up', () => assert.equal(sum(split(2, ['me', 'f0', 'f1', 'f2']).out), 2));
test('a share set by hand moves the others', () => assert.deepEqual(split(6000, ['me', 'f0', 'f1'], setShare(6000, ['me', 'f0', 'f1'], {}, 'f0', 2000)).out, { f0: 2000, me: 2000, f1: 2000 }));
test('any mix of hand-set shares always adds up in whole rupees', () => {
  for (let k = 0; k < 20000; k++) {
    const total = 1 + Math.floor(Math.random() * (k % 2 ? 50 : MAX)), who = ['me', 'f0', 'f1', 'f2', 'f3'].slice(0, 1 + k % 5); let fixed = {};
    for (let i = 0; i < 6; i++) {
      const w = who[Math.floor(Math.random() * who.length)], v = Math.floor(Math.random() * total * 1.3); fixed = setShare(total, who, fixed, w, v);
      const { out } = split(total, who, fixed); assert.equal(sum(out), total); assert.ok(Object.values(out).every(x => Number.isInteger(x) && x >= 0));
      if (who.length > 1) assert.equal(out[w], Math.min(v, total));
    }
  }
});
test('typed numbers', () => { assert.equal(num('Rs 6,000'), 6000); assert.equal(num('۱۵۰۰'), 1500); assert.equal(num(''), 0); assert.equal(num('999999999999999'), MAX); });
