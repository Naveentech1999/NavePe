import { useState } from 'react';
import { inr } from '../loan.js';
import { niceDate, Entry } from '../ui.jsx';

export default function Passbook({ loan, view }) {
  const [tab, setTab] = useState('paid');
  const [all, setAll] = useState(false);
  const upcoming = view.rows.filter((r) => !r.paid);

  return (
    <section className="card">
      <h1>Passbook</h1>
      <div className="switch">
        <button className={tab === 'paid' ? 'on' : ''} onClick={() => setTab('paid')}>Paid</button>
        <button className={tab === 'upcoming' ? 'on' : ''} onClick={() => setTab('upcoming')}>Upcoming</button>
      </div>
      {tab === 'paid' ? (
        <ul>
          {view.paidRows.slice().reverse().map((r) => (
            <Entry key={r.day} icon="check" tone="good" title={`Day ${r.day} auto-debit`} note={`${niceDate(r.date)}, 6:00 PM, demo`} amount={inr(r.amount)} after={`Bal ${inr(r.balance)}`} />
          ))}
          <Entry icon="passbook" title="Processing fee and GST" note={`${niceDate(loan.start)}, demo`} amount={inr(view.charges)} />
          <Entry icon="passbook" title="Loan added" note={`${niceDate(loan.start)}, demo`} amount={inr(view.amount)} />
        </ul>
      ) : (
        <>
          <ul>
            {(all ? upcoming : upcoming.slice(0, 10)).map((r) => (
              <Entry key={r.day} icon="clock" title={`Day ${r.day}`} note={`${niceDate(r.date)}, 6:00 PM`} amount={inr(r.amount)} />
            ))}
          </ul>
          {upcoming.length > 10 && <p className="links"><button onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${upcoming.length}`}</button></p>}
        </>
      )}
    </section>
  );
}
