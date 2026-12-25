import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, isInterestFree, validTerms, editLoan, addDays, dueDays, loanView, countdown, istDate } from '../src/loan.js';

test('flat 39% on 90,000 for 5 months', () => {
  const q = calculate({});
  assert.equal(q.days, 150);
  assert.equal(q.instalment, 698);
  assert.equal(q.interest, 14625);
  assert.equal(q.total, 104625);
  assert.equal(q.charges, 2950);
  assert.equal(q.received, 87050);
});

test('reducing balance clears the loan', () => {
  const q = calculate({ method: 'reducing' });
  assert.equal(q.instalment, 650);
  assert.equal(q.schedule.length, 150);
  assert.ok(q.schedule.at(-1).amount > 0 && q.schedule.at(-1).amount <= 650);
  assert.ok(q.total > 97300 && q.total < 97500);
});

test('dates roll over months', () => assert.equal(addDays('2026-12-31', 1), '2027-01-01'));

test('the daily mark is due from 6 PM India time', () => {
  const loan = { start: '2026-12-22', paidDays: [] };
  assert.equal(dueDays(loan, Date.parse('2026-12-23T12:29:59Z')).length, 0);
  assert.equal(dueDays(loan, Date.parse('2026-12-23T12:30:00Z')).length, 1);
  assert.equal(dueDays({ ...loan, paidDays: [1] }, Date.parse('2026-12-23T12:30:00Z')).length, 0);
  assert.equal(dueDays(loan, Date.parse('2027-12-01T00:00:00Z')).length, 150);
});

test('loan view tracks balance and the next debit', () => {
  const v = loanView({ start: '2026-12-22', paidDays: [1, 2] });
  assert.equal(v.balance, 103229);
  assert.equal(v.paidAmount, 1396);
  assert.equal(v.next.day, 3);
  assert.equal(v.end, '2027-05-21');
});

test('countdown and India date', () => {
  assert.equal(countdown(3661000), '01:01:01');
  assert.equal(countdown(90000000), '1d 01:00:00');
  assert.equal(countdown(-5), '00:00:00');
  assert.equal(istDate(Date.parse('2026-12-22T18:30:00Z')), '2026-12-23');
});

test('a loan with no rate or fee is interest-free, and gets a manual mark', () => {
  const saved = { amount: 150000, months: 5, rate: 0, fee: 0, gst: 18, method: 'flat', start: '2026-12-22', paidDays: [] };
  const v = loanView(saved);
  assert.equal(v.instalment, 1000);
  assert.deepEqual([v.total, v.interest, v.charges, v.received], [150000, 0, 0, 150000]);
  assert.ok(isInterestFree(v));
  assert.ok(!isInterestFree(loanView({ ...saved, rate: 39, fee: 2500 })));
});

test('validTerms bounds a loan edit', () => {
  assert.ok(validTerms({ amount: 150000, months: 5, rate: 0, fee: 0 }));
  assert.ok(validTerms({ amount: 90000, months: 5, rate: 39, fee: 2500 }));
  assert.ok(!validTerms({ amount: 40000, months: 5, rate: 39, fee: 2500 })); // below MIN_AMOUNT
  assert.ok(!validTerms({ amount: 90000, months: 7, rate: 39, fee: 2500 })); // not a listed term
  assert.ok(!validTerms({ amount: 90000, months: 5, rate: 150, fee: 2500 })); // rate over 100
  assert.ok(!validTerms({ amount: 90000, months: 5, rate: 39, fee: 90000 })); // fee not under amount
});

test('editLoan recomputes a saved loan at new terms, keeping its id and paid days', () => {
  const saved = { id: 'L1', amount: 90000, months: 5, rate: 39, fee: 2500, gst: 18, method: 'flat', start: '2026-12-22', paidDays: [1, 2] };
  const fields = editLoan(saved, { amount: 150000, months: 5, rate: 0, fee: 0, method: 'flat', start: '2026-12-23' });
  const v = loanView({ ...saved, ...fields });
  assert.deepEqual([v.instalment, v.total, v.interest, v.charges, v.received], [1000, 150000, 0, 0, 150000]);
  assert.equal(fields.start, '2026-12-23');
  assert.deepEqual(saved.paidDays, [1, 2]); // untouched by editLoan itself; the caller decides what to merge
});
