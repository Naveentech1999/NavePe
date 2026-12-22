import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, addDays, dueDays, editLoan, loanView, countdown, istDate } from '../src/loan.js';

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

test('editing recalculates terms and the marked days', () => {
  const now = Date.parse('2026-12-23T12:30:00Z');
  const { schedule, ...terms } = calculate({ rate: 30, fee: 1000 });
  const loan = { id: 'x', createdAt: 1, ...terms, start: '2026-12-22', paidDays: [1] };
  const input = { amount: 60000, months: 3, method: 'flat', start: '2026-12-20' };
  const e = editLoan(loan, input, now);
  assert.deepEqual(e.paidDays, [1, 2, 3]);
  assert.equal(e.total, 64500);
  assert.equal(e.fee, 1000);
  assert.equal(e.start, '2026-12-20');
  assert.ok(!('id' in e) && !('createdAt' in e) && !('schedule' in e));
  assert.deepEqual(editLoan(loan, { ...input, start: '2026-12-23' }, now).paidDays, []);
  assert.equal(editLoan(loan, { ...input, start: '2026-01-01' }, now).paidDays.length, 90);
});

test('1,60,000 for 5 months has no interest, fee or GST', () => {
  // A loan saved before this rule still has the old rate and fee stored.
  const saved = { amount: 160000, months: 5, rate: 39, fee: 2500, gst: 18, start: '2026-12-22', paidDays: [1] };
  for (const method of ['flat', 'reducing']) {
    const v = loanView({ ...saved, method });
    assert.equal(v.instalment, 1067);
    assert.equal(v.rows.at(-1).amount, 1017);
    assert.deepEqual([v.total, v.interest, v.charges, v.received, v.apr], [160000, 0, 0, 160000, 0]);
    assert.equal(v.balance, 158933);
  }
  assert.ok(calculate({ amount: 160000, months: 6 }).interest > 0);
  assert.ok(calculate({ amount: 165000 }).interest > 0);
  const input = { amount: 90000, months: 5, method: 'flat', start: '2026-12-22' };
  assert.equal(editLoan({ ...saved, rate: 0, fee: 0, gst: 0 }, input, 0).total, 104625);
});
