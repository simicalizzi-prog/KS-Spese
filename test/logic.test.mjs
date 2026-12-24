import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, splitShares, balance, monthTotals, fmt, addMonths, addDays, nextDate, expandRepeat } from '../src/logic.js';
test('importi', () => {
  for (const [s, v] of [['12,50', 1250], ['12.5', 1250], ['1.250', 125000], ['1.250,99', 125099], ['1,250.99', 125099], ['€ 7', 700], ['0,1', 10], ['', null], ['abc', null], ['12,345', null], ['-5', null], ['19,99', 1999]]) assert.equal(parseAmount(s), v, s);
});
test('quote', () => {
  assert.deepEqual(splitShares(1001, 'equal', 0), [501, 500]); assert.deepEqual(splitShares(1001, 'equal', 1), [500, 501]);
  assert.deepEqual(splitShares(900, 'only1', 0), [0, 900]); assert.equal(splitShares(900, 'custom', 0, 901), null);
  assert.deepEqual(splitShares(900, 'custom', 0, 0), [0, 900]);
});
test('saldo', () => {
  const l = [{ type: 'spesa', amount: 1000, paidBy: 0, shares: [500, 500] }, { type: 'spesa', amount: 400, paidBy: 1, shares: [400, 0] }, { type: 'ricavo', amount: 9999, paidBy: 0, shares: [0, 0] }];
  assert.equal(balance(l), 100);
  l.push({ type: 'saldo', amount: 100, paidBy: 1, shares: [100, 0] }); assert.equal(balance(l), 0);
});
test('ripetizioni', () => {
  assert.equal(nextDate('2027-01-31', 1, 31), '2027-02-28'); assert.equal(nextDate('2027-02-28', 1, 31), '2027-03-31'); assert.equal(nextDate('2026-12-24', 12, 24), '2027-12-24');
  const e = { id: 'a', type: 'spesa', amount: 100, date: '2027-01-31', receipt: true, repeat: { every: 1, day: 31, id: 's' } };
  assert.deepEqual(expandRepeat(e, '2027-02-27', 1), []);
  const l = expandRepeat(e, '2027-03-31', 1);
  assert.deepEqual(l.map(x => [x.id, x.date, !!x.repeat, x.receipt]), [['a', '2027-01-31', false, true], ['s-2027-02-28', '2027-02-28', false, false], ['s-2027-03-31', '2027-03-31', true, false]]);
  assert.deepEqual(expandRepeat(l[2], '2027-04-29', 1), []);
});
test('mese', () => {
  const l = [{ type: 'spesa', category: 'affitto', amount: 1000, paidBy: 0, shares: [600, 400], date: '2026-12-01' }, { type: 'ricavo', category: 'stipendio', amount: 5000, paidBy: 1, date: '2026-12-31' }, { type: 'saldo', category: 'saldo', amount: 50, paidBy: 0, shares: [0, 50], date: '2026-12-02' }];
  const a = monthTotals(l, '2026-12'), b = monthTotals(l, '2026-12', 1);
  assert.deepEqual([a.spese, a.casa, a.ricavi], [1000, 1000, 5000]); assert.deepEqual([b.spese, b.ricavi], [400, 5000]);
  assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(fmt(123456), '€\u00a01.234,56');
});
