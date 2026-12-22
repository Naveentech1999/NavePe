import { useState } from 'react';
import { calculate, inr, istDate, MIN_AMOUNT, MAX_AMOUNT } from '../loan.js';

// The loan inputs with a live quote, shared by adding and editing a loan.
export default function LoanForm({ title, loan, submitLabel, onSubmit, busy, note, children }) {
  const [amount, setAmount] = useState(loan?.amount ?? 90000);
  const [months, setMonths] = useState(loan?.months ?? 5);
  const [method, setMethod] = useState(loan?.method ?? 'flat');
  const [start, setStart] = useState(loan?.start ?? istDate(Date.now()));
  const input = { amount, months, method, start };
  const q = calculate({ ...loan, ...input });

  return (
    <>
      <section className="card">
        <h1>{title}</h1>
        <p className="amount">{inr(amount)}</p>
        <input type="range" aria-label="Loan amount" min={MIN_AMOUNT} max={MAX_AMOUNT} step="5000" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <p className="range-ends"><span>{inr(MIN_AMOUNT)}</span><span>{inr(MAX_AMOUNT)}</span></p>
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
        {note && start && <p className="muted">{note(input)}</p>}
        <button className="primary add" disabled={!start || busy} onClick={() => onSubmit(input)}>{submitLabel(input)}</button>
        {children}
      </section>
    </>
  );
}
