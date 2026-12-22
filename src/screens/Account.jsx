import { useState } from 'react';
import { canEditAmount, inr } from '../loan.js';
import * as store from '../store.js';
import { niceDate, loanNo } from '../ui.jsx';
import EditAmount from './EditAmount.jsx';

export default function Account({ user, loan, view }) {
  const [editing, setEditing] = useState(false);
  const show = (on) => { setEditing(on); window.scrollTo(0, 0); };
  if (editing) return <EditAmount user={user} loan={loan} onClose={() => show(false)} />;

  return (
    <>
      <section className="card">
        <h1>Account</h1>
        <p className="who">{user.email || user.phoneNumber}</p>
      </section>
      <section className="card">
        <h2>Loan {loanNo(loan.id)}</h2>
        <dl>
          <dt>Loan amount</dt><dd>{inr(view.amount)}</dd>
          <dt>Processing fee</dt><dd>{inr(view.fee)}</dd>
          <dt>GST {view.gst}% on fee</dt><dd>{inr(view.gstAmount)}</dd>
          <dt>Amount in hand</dt><dd>{inr(view.received)}</dd>
          <dt>Interest, {view.rate}% {view.method === 'flat' ? 'flat' : 'reducing'}</dt><dd>{inr(view.interest)}</dd>
          <dt>Total repayment</dt><dd>{inr(view.total)}</dd>
          <dt>True yearly cost (APR)</dt><dd>{view.apr}%</dd>
          <dt>Loan date</dt><dd>{niceDate(loan.start)}</dd>
          <dt>Last payment</dt><dd>{niceDate(view.end)}</dd>
        </dl>
      </section>
      {canEditAmount(view) && <button className="plain" onClick={() => show(true)}>Edit loan amount</button>}
      <button className="plain" onClick={store.logout}>Logout</button>
      <p className="fine">NavePe tracks your loan. It does not lend money or debit your bank.</p>
    </>
  );
}
