import { useEffect, useState } from 'react';
import { calculate, inr, istDate } from '../loan.js';
import * as store from '../store.js';
import { Icon } from '../ui.jsx';

const STEPS = ['Application received', 'Checking details', 'Approved (demo)', 'Setting up 6 PM auto-debit'];

export default function Apply({ user, onError }) {
  const [amount, setAmount] = useState(90000);
  const [months, setMonths] = useState(5);
  const [method, setMethod] = useState('flat');
  const [start, setStart] = useState(istDate(Date.now()));
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState(-1);
  const q = calculate({ amount, months, method });

  useEffect(() => {
    if (step < 0) return;
    if (step < STEPS.length) {
      const timer = setTimeout(() => setStep(step + 1), 900);
      return () => clearTimeout(timer);
    }
    const { schedule, ...terms } = q;
    store.addLoan(user.uid, { ...terms, start, paidDays: [], createdAt: Date.now() })
      .catch(() => onError('Could not save the loan. Check that the Firestore rules are published.'));
  }, [step]);

  if (step >= 0) {
    return (
      <section className="card processing" aria-live="polite">
        <img src="/logo.png" alt="" />
        <h1>Setting up your loan</h1>
        <ol>
          {STEPS.map((label, i) => (
            <li key={label} className={i < step ? 'done' : i === step ? 'doing' : ''}>
              <span>{i < step && <Icon name="check" />}</span>{label}
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <>
      <section className="card">
        <h1>Daily finance loan</h1>
        <p className="amount">{inr(amount)}</p>
        <input type="range" aria-label="Loan amount" min="10000" max="200000" step="5000" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <p className="range-ends"><span>{inr(10000)}</span><span>{inr(200000)}</span></p>
        <div className="months" role="group" aria-label="Months">
          {[3, 4, 5, 6, 10, 12].map((m) => <button key={m} className={m === months ? 'on' : ''} onClick={() => setMonths(m)}>{m} months</button>)}
        </div>
      </section>
      <section className="card">
        <p className="pay">{inr(q.instalment)} <small>every day for {q.days} days</small></p>
        <dl>
          <dt>Processing fee</dt><dd>{inr(q.fee)}</dd>
          <dt>GST {q.gst}% on fee</dt><dd>{inr(q.gstAmount)}</dd>
          <dt>Amount in hand</dt><dd>{inr(q.received)}</dd>
          <dt>Interest, {q.rate}% a year</dt><dd>{inr(q.interest)}</dd>
          <dt>Total repayment</dt><dd>{inr(q.total)}</dd>
          <dt>True yearly cost (APR)</dt><dd>{q.apr}%</dd>
        </dl>
        <div className="grid">
          <label>Interest type
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="flat">Flat</option>
              <option value="reducing">Reducing balance</option>
            </select>
          </label>
          <label>Loan date<input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        </div>
        <label className="agree">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          This is a demo. No money will be paid to me or taken from me.
        </label>
        <button className="primary" disabled={!agreed || !start} onClick={() => setStep(0)}>Apply for {inr(amount)}</button>
      </section>
      <p className="links"><button onClick={store.logout}>Logout</button></p>
    </>
  );
}
