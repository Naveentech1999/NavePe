import { useState } from 'react';
import { calculate, editLoan, validTerms, inr, MIN_AMOUNT, MAX_AMOUNT, MONTH_OPTIONS } from '../loan.js';
import * as store from '../store.js';

// Changes any of this loan's own terms: amount, months, interest rate, fee or the loan date.
// The loan id and the days already marked stay as they are.
export default function EditLoan({ user, loan, onClose }) {
  const [amount, setAmount] = useState(loan.amount);
  const [months, setMonths] = useState(loan.months);
  const [rate, setRate] = useState(loan.rate);
  const [fee, setFee] = useState(loan.fee);
  const [method, setMethod] = useState(loan.method);
  const [start, setStart] = useState(loan.start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const terms = { amount, months, rate, fee };
  const ok = validTerms(terms) && !!start;
  const q = calculate({
    amount, months, method, start,
    rate: rate === '' ? 0 : Number(rate),
    fee: fee === '' ? 0 : Number(fee),
  });
  const unchanged = amount === loan.amount && Number(months) === loan.months && Number(rate) === loan.rate
    && Number(fee) === loan.fee && method === loan.method && start === loan.start;

  const save = async () => {
    if (!navigator.onLine) return setError('You are offline. Connect to the internet and try again.');
    setBusy(true);
    setError('');
    try {
      const fields = editLoan(loan, { amount, months: Number(months), rate: Number(rate), fee: Number(fee), method, start });
      await store.updateLoan(user.uid, loan.id, fields);
      onClose();
    } catch {
      setError('Could not save the changes. Check that the latest Firestore rules are published.');
      setBusy(false);
    }
  };

  return (
    <>
      <section className="card">
        <h1>Edit loan</h1>
        <p className="amount">{inr(amount)}</p>
        <input
          type="range" aria-label="Loan amount" min={MIN_AMOUNT} max={MAX_AMOUNT} step="5000"
          value={amount} onChange={(e) => setAmount(Number(e.target.value))}
        />
        <p className="range-ends"><span>{inr(MIN_AMOUNT)}</span><span>{inr(MAX_AMOUNT)}</span></p>
        <div className="months" role="group" aria-label="Months">
          {MONTH_OPTIONS.map((m) => <button key={m} className={m === Number(months) ? 'on' : ''} onClick={() => setMonths(m)}>{m} months</button>)}
        </div>
      </section>
      <section className="card">
        <p className="pay">{inr(q.instalment)} <small>every day for {q.days} days</small></p>
        <div className="grid">
          <label>Interest rate, % a year
            <input type="number" min="0" max="100" step="0.5" value={rate} onChange={(e) => setRate(e.target.value === '' ? '' : Number(e.target.value))} />
          </label>
          <label>Processing fee, ₹
            <input type="number" min="0" step="100" value={fee} onChange={(e) => setFee(e.target.value === '' ? '' : Number(e.target.value))} />
          </label>
          <label>Interest type
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="flat">Flat</option>
              <option value="reducing">Reducing balance</option>
            </select>
          </label>
          <label>Loan date<input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        </div>
        {!validTerms(terms) && <p className="error">Enter a rate from 0 to 100 and a fee less than the loan amount.</p>}
        <dl>
          <dt>GST {q.gst}% on fee</dt><dd>{inr(q.gstAmount)}</dd>
          <dt>Amount in hand</dt><dd>{inr(q.received)}</dd>
          <dt>Total repayment</dt><dd>{inr(q.total)}</dd>
        </dl>
        <p className="muted">Changing the loan date moves every day's due date, including days already marked.</p>
        <button className="primary add" disabled={busy || !ok || unchanged} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      <button className="plain" disabled={busy} onClick={onClose}>Cancel</button>
    </>
  );
}
