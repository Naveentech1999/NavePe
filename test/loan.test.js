import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, addDays, dueDays } from '../src/loan.js';

test('flat 36% on 90,000 for 5 months', () => {
  const q = calculate({});
  assert.equal(q.days, 150);
  assert.equal(q.instalment, 690);
  assert.equal(q.interest, 13500);
  assert.equal(q.total, 103500);
  assert.equal(q.charges, 2950);
  assert.equal(q.received, 87050);
});

test('reducing balance clears the loan', () => {
  const q = calculate({ method: 'reducing' });
  assert.equal(q.instalment, 646);
  assert.equal(q.schedule.length, 150);
  assert.ok(q.schedule.at(-1).amount > 0 && q.schedule.at(-1).amount <= 646);
  assert.ok(q.total > 96800 && q.total < 96900);
});

test('dates roll over months', () => assert.equal(addDays('2026-12-31', 1), '2027-01-01'));

test('demo auto-debit is due from 6 PM India time', () => {
  const loan = { start: '2026-12-22', paidDays: [] };
  assert.equal(dueDays(loan, Date.parse('2026-12-23T12:29:59Z')).length, 0);
  assert.equal(dueDays(loan, Date.parse('2026-12-23T12:30:00Z')).length, 1);
  assert.equal(dueDays({ ...loan, paidDays: [1] }, Date.parse('2026-12-23T12:30:00Z')).length, 0);
  assert.equal(dueDays(loan, Date.parse('2027-12-01T00:00:00Z')).length, 150);
});
