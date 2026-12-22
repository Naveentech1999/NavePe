import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, addDays } from '../src/loan.js';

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
