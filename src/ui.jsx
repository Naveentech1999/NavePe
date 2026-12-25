export const niceDate = (iso, year = true) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC' });

export const loanNo = (id) => 'NP-' + id.slice(-6).toUpperCase();

export const Brand = () => (
  <span className="brand"><img src="/logo.png" alt="" /><span>Nave<b>Pe</b></span></span>
);

const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  passbook: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
  alerts: 'M6 17v-6a6 6 0 0112 0v6l2 1.5H4zM10 21.5h4',
  account: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-4 4-5.5 7.5-5.5s6.500 1.500 7.5 5.500',
  check: 'M5 13l4 4L19 7',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.500 2',
};

export const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

// Shaped like the Home dashboard it stands in for, so the real content doesn't jump into place.
export const DashboardSkeleton = () => (
  <>
    <div className="skeleton skel-hero" aria-hidden="true" />
    <div className="skeleton skel-stats" aria-hidden="true" />
    <div className="skeleton skel-card" aria-hidden="true" />
    <p className="muted" role="status">Loading your loan…</p>
  </>
);

export const Entry = ({ icon, tone = '', title, note, amount, after }) => (
  <li className="entry">
    <span className={`dot ${tone}`}><Icon name={icon} /></span>
    <span className="what">{title}<small>{note}</small></span>
    {amount && <span className="sum">{amount}{after && <small>{after}</small>}</span>}
  </li>
);
