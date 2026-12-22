import { useEffect, useState } from 'react';
import { calculate, inr } from '../loan.js';
import * as store from '../store.js';
import { Icon } from '../ui.jsx';
import LoanForm from './LoanForm.jsx';

const STEPS = ['Saving your loan', 'Working out the daily amount', 'Building your collection card', 'Setting the 6 PM update'];

export default function Apply({ user, onError }) {
  const [input, setInput] = useState(null);
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (step < 0) return;
    if (step < STEPS.length) {
      const timer = setTimeout(() => setStep(step + 1), 900);
      return () => clearTimeout(timer);
    }
    const { schedule, ...terms } = calculate(input);
    store.addLoan(user.uid, { ...terms, start: input.start, paidDays: [], createdAt: Date.now() })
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
      <LoanForm title="Add your daily loan" submitLabel={({ amount }) => `Add ${inr(amount)} loan`} onSubmit={(input) => { setInput(input); setStep(0); }}>
        <p className="fine">NavePe tracks this loan. It does not pay out or take money.</p>
      </LoanForm>
      <p className="links"><button onClick={store.logout}>Logout</button></p>
    </>
  );
}
