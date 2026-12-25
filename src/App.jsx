import { useEffect, useMemo, useRef, useState } from 'react';
import { inr, dueDays, loanView, isInterestFree } from './loan.js';
import * as store from './store.js';
import { notify } from './notify.js';
import { Brand, Icon } from './ui.jsx';
import Welcome from './screens/Welcome.jsx';
import Login from './screens/Login.jsx';
import Apply from './screens/Apply.jsx';
import Intro from './screens/Intro.jsx';
import Home from './screens/Home.jsx';
import Passbook from './screens/Passbook.jsx';
import Alerts from './screens/Alerts.jsx';
import Account from './screens/Account.jsx';

const TABS = [['home', 'Home'], ['passbook', 'Passbook'], ['alerts', 'Alerts'], ['account', 'Account']];

function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return online;
}

// Once 6 PM passes, that day is marked on the card. It records the schedule only and never debits a bank.
// It runs while the app is open, and catches up on missed days the next time it opens.
// A loan tracking a real payment from someone else (no interest or fee) is never auto-marked: past
// its 6 PM time it only gets a reminder, since whether it was actually paid isn't known.
function useDailyMark(user, loans, now, onError) {
  const [messages, setMessages] = useState([]);
  const tried = useRef(new Set());

  useEffect(() => setMessages([]), [user?.uid]);

  useEffect(() => {
    if (!user || !loans) return;
    for (const loan of loans) {
      const due = dueDays(loan, now);
      if (!due.length) continue;

      if (isInterestFree(loanView(loan))) {
        const key = `${user.uid}/${loan.id}/missed/${due[0].day}`;
        if (tried.current.has(key)) continue;
        tried.current.add(key);
        const text = due.length === 1
          ? `You missed marking day ${due[0].day}. Mark it once it's paid.`
          : `You missed marking ${due.length} days. Mark each once it's paid.`;
        setMessages((m) => [...m, text]);
        notify('NavePe', text);
        continue;
      }

      const key = `${user.uid}/${loan.id}/${due.at(-1)?.day}`;
      if (tried.current.has(key)) continue;
      tried.current.add(key);
      const total = inr(due.reduce((t, s) => t + s.amount, 0));
      const what = due.length === 1 ? `day ${due[0].day}` : `${due.length} days`;
      store.markPaid(user.uid, loan.id, due.map((s) => s.day))
        .then(() => {
          setMessages((m) => [...m, `${total} marked for ${what}.`]);
          notify('NavePe', `${total} marked for ${what}. NavePe does not debit your bank.`);
        })
        .catch(() => onError('Could not save the daily mark. Check the Firestore rules.'));
    }
  }, [user?.uid, loans, now]);

  return [messages, () => setMessages([])];
}

// How many alerts this browser has already shown, for the unread badge.
function useUnread(loanId, count, viewing) {
  const [seen, setSeen] = useState({});
  const key = `navepe-seen-${loanId}`;
  let stored = 0;
  try { stored = Number(localStorage.getItem(key)) || 0; } catch {}
  useEffect(() => {
    if (!viewing || !loanId) return;
    setSeen((s) => ({ ...s, [loanId]: count }));
    try { localStorage.setItem(key, String(count)); } catch {}
  }, [viewing, loanId, count]);
  return Math.max(0, count - (seen[loanId] ?? stored));
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [loans, setLoans] = useState(null);
  const [tab, setTab] = useState('home');
  const [auth, setAuth] = useState(null); // null shows the welcome screen
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);
  const now = useNow();
  const online = useOnline();

  useEffect(() => store.watchUser(setUser), []);
  useEffect(() => {
    setLoans(null);
    setTab('home');
    setAuth(null);
    setError('');
    setStarted(false);
    if (!user) return;
    return store.watchLoans(user.uid, setLoans, () => setError('Could not load your loan. Check that the Firestore rules are published.'));
  }, [user?.uid]);

  const [debits, dismiss] = useDailyMark(user, loans, now, setError);
  const loan = loans ? [...loans].sort((a, b) => b.createdAt - a.createdAt)[0] : undefined;
  const view = useMemo(() => loan && loanView(loan), [loan]);
  const unread = useUnread(loan?.id, view?.paidRows.length ?? 0, tab === 'alerts');
  const open = (t) => { setTab(t); setError(''); window.scrollTo(0, 0); };

  if (user === undefined) return <div className="splash"><img src="/logo.png" alt="NavePe" /></div>;
  if (!user) return auth ? <Login startNew={auth === 'signup'} onBack={() => setAuth(null)} /> : <Welcome onLogin={() => setAuth('login')} onSignup={() => setAuth('signup')} />;

  const screen = { loan, view, now };
  return (
    <div className="app">
      <header>
        <Brand />
        <span className="state"><i className={online ? 'live' : ''} />{online ? 'Live' : 'Offline'}</span>
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {!loans ? (error ? <p className="links"><button onClick={store.logout}>Logout</button></p> : <p className="muted">Loading your loan…</p>)
          : !loan ? (started ? <Apply user={user} onError={setError} /> : <Intro onStart={() => setStarted(true)} />)
          : tab === 'home' ? (
            <Home
              {...screen}
              openPassbook={() => open('passbook')}
              onMarkPaid={(day) => store.markPaid(user.uid, loan.id, [day]).catch(() => setError('Could not mark the day as paid.'))}
            />
          )
          : tab === 'passbook' ? <Passbook {...screen} />
          : tab === 'alerts' ? <Alerts {...screen} />
          : <Account {...screen} user={user} onError={setError} />}
      </main>
      {loan && (
        <nav>
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => open(id)}>
              <Icon name={id} />{label}
              {id === 'alerts' && unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
            </button>
          ))}
        </nav>
      )}
      {debits.length > 0 && (
        <div className="notice" role="status">
          <img src="/logo.png" alt="" />
          <div>
            <strong>6 PM update</strong>
            {debits.map((m, i) => <p key={i}>{m}</p>)}
            <p>NavePe does not debit your bank. Pay your lender as usual.</p>
          </div>
          <button onClick={dismiss}>OK</button>
        </div>
      )}
    </div>
  );
}
