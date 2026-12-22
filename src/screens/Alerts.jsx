import { inr, istDate } from '../loan.js';
import { niceDate, Entry } from '../ui.jsx';

export default function Alerts({ loan, view, now }) {
  const { next } = view;
  return (
    <section className="card">
      <h1>Alerts</h1>
      <ul>
        {next && next.date === istDate(now) && (
          <Entry icon="clock" tone="soon" title={`${inr(next.amount)} due today at 6:00 PM`} note={`Day ${next.day}`} />
        )}
        {view.paidRows.slice(-30).reverse().map((r) => (
          <Entry key={r.day} icon="check" tone="good" title={`${inr(r.amount)} instalment marked`} note={`Day ${r.day}, ${niceDate(r.date)}, 6:00 PM`} />
        ))}
        <Entry icon="passbook" title={`Loan of ${inr(view.amount)} added`} note={`Started ${niceDate(loan.start)}`} />
      </ul>
    </section>
  );
}
