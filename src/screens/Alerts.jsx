import { useState } from 'react';
import { inr, istDate } from '../loan.js';
import { niceDate, Entry } from '../ui.jsx';
import { notifySupported, notifyPermission, requestNotifyPermission } from '../notify.js';

function DeviceAlerts() {
  const [status, setStatus] = useState(notifyPermission());
  if (!notifySupported) return null;
  if (status === 'granted') return <p className="muted alert-state">Alerts are on for this device.</p>;
  if (status === 'denied') return <p className="muted alert-state">Alerts are blocked for this site. Turn them on from your browser's site settings to get them here.</p>;
  return (
    <button className="plain" onClick={() => requestNotifyPermission().then(setStatus)}>
      Turn on alerts on this device
    </button>
  );
}

export default function Alerts({ loan, view, now }) {
  const { next } = view;
  return (
    <>
      <DeviceAlerts />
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
    </>
  );
}
