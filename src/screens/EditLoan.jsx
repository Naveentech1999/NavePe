import { useState } from 'react';
import { editLoan } from '../loan.js';
import * as store from '../store.js';
import LoanForm from './LoanForm.jsx';

export default function EditLoan({ user, loan, now, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (input) => {
    // Offline writes wait for a connection, so the result could not be shown here.
    if (!navigator.onLine) return setError('You are offline. Connect to the internet and try again.');
    setBusy(true);
    setError('');
    try {
      await store.updateLoan(user.uid, loan.id, editLoan(loan, input, Date.now()));
      onClose();
    } catch {
      setError('Could not save the changes. Check that the latest Firestore rules are published.');
      setBusy(false);
    }
  };

  const note = (input) => {
    const { paidDays, days } = editLoan(loan, input, now);
    return `After saving, ${paidDays.length} of ${days} days will be marked, based on the loan date.`;
  };

  return (
    <>
      <LoanForm title="Edit loan" loan={loan} note={note} busy={busy} submitLabel={() => (busy ? 'Saving…' : 'Save changes')} onSubmit={save}>
        {error && <p className="error" role="alert">{error}</p>}
      </LoanForm>
      <button className="plain" disabled={busy} onClick={onClose}>Cancel</button>
    </>
  );
}
