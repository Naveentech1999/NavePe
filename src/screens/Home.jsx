import { useState } from 'react';
import { inr, istDate, debitTime, isInterestFree } from '../loan.js';
import { niceDate, loanNo, Entry } from '../ui.jsx';

export default function Home({ loan, view, now, openPassbook, onMarkPaid }) {
  const today = istDate(now);
  const { next } = view;
  const paidToday = view.rows.some((r) => r.date === today && r.paid);
  const missed = isInterestFree(view) && next && debitTime(next.date) - now <= 0;
  const recent = view.paidRows.slice(-3).reverse();

  return (
    <>
      <section className="hero">
        <p className="row"><span>Balance by schedule</span><span>{loanNo(loan.id)}</span></p>
        <p className="balance">{inr(view.balance)}</p>
        <progress max={view.days} value={view.paidRows.length} />
        <p className="row"><span>{view.paidRows.length} of {view.days} days marked</span><span>Total {inr(view.total)}</span></p>
        <div className="next">
          {next ? (
            <p>
              {inr(next.amount)} due
              <small>{next.date === today ? 'Today' : niceDate(next.date)} at 6:00 PM</small>
            </p>
          ) : <p>All {view.days} days are marked</p>}
        </div>
        {paidToday && <p className="today-done">Today's instalment is marked</p>}
        {missed && <p className="missed">You missed marking {next.date === today ? "today's" : `day ${next.day}'s`} instalment. Mark it below when it's paid.</p>}
      </section>

      <dl className="stats">
        <div><dt>Every day</dt><dd>{inr(view.instalment)}</dd></div>
        <div><dt>Days left</dt><dd>{view.days - view.paidRows.length}</dd></div>
        <div><dt>Closes on</dt><dd>{niceDate(view.end)}</dd></div>
      </dl>

      <DayCard view={view} today={today} onMarkPaid={isInterestFree(view) ? onMarkPaid : undefined} />

      <section className="card">
        <div className="row"><h2>Recent days</h2><button className="link" onClick={openPassbook}>View passbook</button></div>
        {recent.length ? (
          <ul>
            {recent.map((r) => <Entry key={r.day} icon="check" tone="good" title={`Day ${r.day} instalment`} note={`${niceDate(r.date)}, 6:00 PM`} amount={inr(r.amount)} />)}
          </ul>
        ) : <p className="muted">Your first instalment is due on {niceDate(next.date)} at 6:00 PM.</p>}
      </section>
    </>
  );
}

// Like the paper card a daily collector ticks: one box for every day of the loan.
function DayCard({ view, today, onMarkPaid }) {
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);
  const row = view.rows[picked - 1] || view.next || view.rows[view.rows.length - 1];
  const mark = () => {
    setBusy(true);
    Promise.resolve(onMarkPaid(row.day)).finally(() => setBusy(false));
  };
  return (
    <section className="card">
      <h2>Daily collection card</h2>
      <div className="days">
        {view.rows.map((r) => (
          <button
            key={r.day}
            className={`${r.paid ? 'paid' : ''} ${r.date === today ? 'today' : ''} ${r.day === row.day ? 'picked' : ''}`}
            aria-label={`Day ${r.day}, ${niceDate(r.date)}, ${r.paid ? 'marked' : 'not marked yet'}`}
            onClick={() => setPicked(r.day)}
          >{r.day}</button>
        ))}
      </div>
      <p className="muted">Day {row.day}, {niceDate(row.date)}: {inr(row.amount)} {row.paid ? 'marked' : 'due at 6:00 PM'}</p>
      {!row.paid && onMarkPaid && (
        <button className="plain mark" disabled={busy} onClick={mark}>Mark day {row.day} as paid</button>
      )}
    </section>
  );
}
