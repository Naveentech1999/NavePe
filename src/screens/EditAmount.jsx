import { useState } from 'react';
import { calculate, changeAmount, inr, MIN_AMOUNT, MAX_AMOUNT } from '../loan.js';
import * as store from '../store.js';

// Changes only the amount of a loan that has no interest or fee.
export default function EditAmount({ user, loan, onClose }) {
  const [amount, setAmount] = useState(loan.amount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fields = changeAmount(loan, amount);
  const q = calculate({ ...loan, ...fields });

  const save = async () => {
    // Offline writes wait for a connection, so the result could not be shown here.
    if (!navigator.onLine) return setError('You are offline. Connect to the internet and try again.');
    setBusy(true);
    setError('');
    try {
      await store.updateLoan(user.uid, loan.id, fields);
      onClose();
    } catch {
      setError('Could not save the amount. Check that the latest Firestore rules are published.');
      setBusy(false);
    }
  };

  return (
    <>
      <section className="card">
        <h1>Edit loan amount</h1>
        <p className="amount">{inr(amount)}</p>
        <input type="range" aria-label="Loan amount" min={MIN_AMOUNT} max={MAX_AMOUNT} step="5000" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <p className="range-ends"><span>{inr(MIN_AMOUNT)}</span><span>{inr(MAX_AMOUNT)}</span></p>
        <p className="pay">{inr(q.instalment)} <small>every day for {q.days} days</small></p>
        <p className="muted">No interest, fee or GST. The loan date and marked days stay the same.</p>
        <button className="primary add" disabled={busy || amount === loan.amount} onClick={save}>{busy ? 'Saving…' : 'Save amount'}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      <button className="plain" disabled={busy} onClick={onClose}>Cancel</button>
    </>
  );
}
