import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, addDays, dueDays, loanView, countdown, istDate } from '../src/loan.js';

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

test('loan view tracks balance and the next debit', () => {
  const v = loanView({ start: '2026-12-22', paidDays: [1, 2] });
  assert.equal(v.balance, 102120);
  assert.equal(v.paidAmount, 1380);
  assert.equal(v.next.day, 3);
  assert.equal(v.end, '2027-05-21');
});

test('countdown and India date', () => {
  assert.equal(countdown(3661000), '01:01:01');
  assert.equal(countdown(90000000), '1d 01:00:00');
  assert.equal(countdown(-5), '00:00:00');
  assert.equal(istDate(Date.parse('2026-12-22T18:30:00Z')), '2026-12-23');
});
