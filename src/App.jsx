import { useEffect, useRef, useState } from 'react';
import { DEFAULTS, calculate, inr, addDays, dueDays } from './loan.js';
import * as store from './store.js';

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const niceDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Dummy auto-debit: once 6 PM passes, the day is marked paid. No money moves.
// It runs while the app is open, and catches up on missed days the next time it opens.
function useDemoAutoDebit(user, loans, onError) {
  const [messages, setMessages] = useState([]);
  const [now, setNow] = useState(Date.now());
  const tried = useRef(new Set());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);

  useEffect(() => setMessages([]), [user?.uid]);

  useEffect(() => {
    if (!user || !loans) return;
    for (const loan of loans) {
      const due = dueDays(loan, now);
      const key = `${user.uid}/${loan.id}/${due.at(-1)?.day}`;
      if (!due.length || tried.current.has(key)) continue;
      tried.current.add(key);
      const total = inr(due.reduce((t, s) => t + s.amount, 0));
      const what = due.length === 1 ? `day ${due[0].day}` : `${due.length} days`;
      store.markPaid(user.uid, loan.id, due.map((s) => s.day))
        .then(() => setMessages((m) => [...m, `${total} marked paid for ${what}.`]))
        .catch(() => onError('Could not save the demo auto-debit. Check the Firestore rules.'));
    }
  }, [user?.uid, loans, now]);

  return [messages, () => setMessages([])];
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [page, setPage] = useState('home');
  const [loans, setLoans] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => store.watchUser(setUser), []);
  useEffect(() => {
    setLoans(null);
    if (!user) return;
    return store.watchLoans(user.uid, setLoans, () => setError('Could not load your loans. Check the Firestore rules.'));
  }, [user?.uid]);
  useEffect(() => { if (user && page === 'login') setPage('loans'); }, [user, page]);

  const [debits, dismissDebits] = useDemoAutoDebit(user, loans, setError);

  const go = (p) => { setError(''); setPage(p); window.scrollTo(0, 0); };
  const current = page === 'loans' && !user ? 'login' : page;

  return (
    <>
      <header>
        <button className="brand" onClick={() => go('home')}><img src="/icon.svg" alt="" />NAVEPE</button>
        <nav>
          <button onClick={() => go('loans')}>My loan</button>
          {user ? <button onClick={() => { store.logout(); go('home'); }}>Logout</button> : <button onClick={() => go('login')}>Login</button>}
        </nav>
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {current === 'home' && <Home user={user} go={go} onError={setError} />}
        {current === 'login' && <Login />}
        {current === 'loans' && <Loans loans={loans} go={go} />}
      </main>
      {debits.length > 0 && (
        <div className="notice" role="status">
          <strong>Auto-debit (demo)</strong>
          {debits.map((m, i) => <p key={i}>{m}</p>)}
          <p>This is a dummy message. No money left your bank account.</p>
          <button onClick={dismissDebits}>OK</button>
        </div>
      )}
      <footer>NAVEPE records and calculates loans. It does not lend, disburse or collect money.</footer>
    </>
  );
}

function Home({ user, go, onError }) {
  const [form, setForm] = useState(DEFAULTS);
  const [start, setStart] = useState(today());
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: k === 'method' ? e.target.value : e.target.value === '' ? '' : Number(e.target.value) });
  const valid = form.amount >= 1000 && form.amount <= 10000000 && Number.isInteger(form.months) && form.months >= 1 && form.months <= 60
    && form.rate !== '' && form.rate >= 0 && form.rate <= 100 && form.fee !== '' && form.fee >= 0 && form.fee * 1.18 < form.amount && start;
  const q = valid ? calculate(form) : null;

  async function save() {
    if (!user) return go('login');
    setSaving(true);
    const { schedule, ...terms } = q;
    try {
      await store.addLoan(user.uid, { ...terms, start, paidDays: [], createdAt: Date.now() });
      go('loans');
    } catch {
      onError('Could not save the loan. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="hero">
        <h1>Know your daily payment</h1>
        <p>See interest, fees, GST and the true cost before you take a loan. Then track it day by day.</p>
      </section>
      <section className="card">
        <h2>Loan calculator</h2>
        <div className="grid">
          <label>Loan amount (₹)<input type="number" value={form.amount} onChange={set('amount')} /></label>
          <label>Months<input type="number" value={form.months} onChange={set('months')} /></label>
          <label>Interest % per year<input type="number" value={form.rate} onChange={set('rate')} /></label>
          <label>Processing fee (₹)<input type="number" value={form.fee} onChange={set('fee')} /></label>
          <label>Interest type
            <select value={form.method} onChange={set('method')}>
              <option value="flat">Flat</option>
              <option value="reducing">Reducing balance</option>
            </select>
          </label>
          <label>Loan date<input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        </div>
      </section>
      {!q && <p className="error">Enter an amount of at least ₹1,000, 1 to 60 months, and valid interest and fee.</p>}
      {q && (
        <section className="card">
          <p className="muted">Pay every day for {q.days} days</p>
          <p className="big">{inr(q.instalment)}</p>
          <dl>
            <dt>Loan amount</dt><dd>{inr(q.amount)}</dd>
            <dt>Processing fee</dt><dd>{inr(q.fee)}</dd>
            <dt>GST {q.gst}% on fee</dt><dd>{inr(q.gstAmount)}</dd>
            <dt>Money you receive (fee deducted)</dt><dd>{inr(q.received)}</dd>
            <dt>Interest</dt><dd>{inr(q.interest)}</dd>
            <dt>Total you repay</dt><dd>{inr(q.total)}</dd>
            <dt>Total cost of the loan</dt><dd>{inr(q.costOfLoan)}</dd>
            <dt>True yearly cost (APR)</dt><dd>{q.apr}%</dd>
          </dl>
          <button className="primary" disabled={saving} onClick={save}>{user ? 'Save as my loan' : 'Login to save this loan'}</button>
        </section>
      )}
    </>
  );
}

const MESSAGES = {
  'auth/operation-not-allowed': 'This login method, or SMS to this country, is not switched on in Firebase yet.',
  'auth/configuration-not-found': 'Login is not set up in Firebase Authentication yet.',
  'auth/unauthorized-domain': 'Add this website to the authorized domains in Firebase Authentication.',
  'auth/billing-not-enabled': 'Phone OTP needs the Firebase Blaze plan.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/email-already-in-use': 'This email already has an account. Please login.',
  'auth/invalid-phone-number': 'Enter the number with country code, for example +91 98765 43210.',
  'auth/invalid-verification-code': 'That OTP is not correct.',
  'auth/too-many-requests': 'Too many tries. Please wait and try again.',
};

function Login() {
  const [mode, setMode] = useState('email');
  const [isNew, setNew] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+91');
  const [code, setCode] = useState('');
  const [otp, setOtp] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    setMessage('');
    try { await fn(); } catch (err) { setMessage(MESSAGES[err.code] || `Could not continue (${err.code || 'error'}).`); } finally { setBusy(false); }
  };
  const submit = (e) => {
    e.preventDefault();
    if (mode === 'email') return run(() => (isNew ? store.emailSignup : store.emailLogin)(email, password));
    if (!otp) return run(async () => setOtp(await store.sendOtp(phone.replace(/\s/g, ''), 'recaptcha')));
    return run(() => otp.confirm(code));
  };

  return (
    <section className="card narrow">
      <h2>{isNew && mode === 'email' ? 'Create account' : 'Login'}</h2>
      <div className="tabs">
        <button className={mode === 'email' ? 'on' : ''} onClick={() => setMode('email')}>Email</button>
        <button className={mode === 'phone' ? 'on' : ''} onClick={() => setMode('phone')}>Phone OTP</button>
      </div>
      <form onSubmit={submit}>
        {mode === 'email' ? (
          <>
            <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          </>
        ) : (
          <>
            <label>Mobile number with country code<input type="tel" required value={phone} onChange={(e) => { setPhone(e.target.value); setOtp(null); }} /></label>
            {otp && <label>OTP<input inputMode="numeric" required value={code} onChange={(e) => setCode(e.target.value)} /></label>}
          </>
        )}
        <button className="primary" disabled={busy}>{mode === 'email' ? (isNew ? 'Sign up' : 'Login') : otp ? 'Verify OTP' : 'Send OTP'}</button>
      </form>
      {mode === 'email' && (
        <p className="links">
          <button onClick={() => setNew(!isNew)}>{isNew ? 'I already have an account' : 'Create account'}</button>
          {!isNew && <button onClick={() => email ? run(async () => { await store.resetPassword(email); setMessage('Password reset email sent.'); }) : setMessage('Type your email first.')}>Forgot password</button>}
        </p>
      )}
      {message && <p className="error" role="alert">{message}</p>}
      <div id="recaptcha" />
    </section>
  );
}

function Loans({ loans, go }) {
  if (!loans) return <p className="muted">Loading…</p>;
  if (!loans.length) {
    return (
      <section className="card">
        <h2>No loan saved yet</h2>
        <button className="primary" onClick={() => go('home')}>Calculate and save a loan</button>
      </section>
    );
  }
  return [...loans].sort((a, b) => b.createdAt - a.createdAt).map((l) => <Loan key={l.id} loan={l} />);
}

function Loan({ loan }) {
  const [all, setAll] = useState(false);
  const { schedule } = calculate(loan);
  const paid = new Set(loan.paidDays);
  const paidAmount = schedule.filter((s) => paid.has(s.day)).reduce((t, s) => t + s.amount, 0);
  // Day 1 is due the day after the loan date.
  const rows = schedule.map((s) => ({ ...s, date: addDays(loan.start, s.day) }));
  const next = rows.find((s) => !paid.has(s.day));
  // The last three debits, then what is coming up.
  const first = Math.max(0, (next ? next.day - 1 : rows.length) - 3);
  const shown = all ? rows : rows.slice(first, first + 8);

  return (
    <section className="card">
      <h2>{inr(loan.amount)} loan · {niceDate(loan.start)}</h2>
      <progress max={schedule.length} value={paid.size} />
      <p className="muted">{paid.size} of {schedule.length} days paid (demo)</p>
      <dl>
        <dt>Daily payment</dt><dd>{inr(loan.instalment)}</dd>
        <dt>Auto-debited (demo)</dt><dd>{inr(paidAmount)}</dd>
        <dt>Balance (demo)</dt><dd>{inr(loan.total - paidAmount)}</dd>
        <dt>Next auto-debit</dt><dd>{next ? `${niceDate(next.date)}, 6 PM` : 'Completed'}</dd>
      </dl>
      <p className="muted">Demo auto-debit at 6 PM daily. It takes no money from your bank and does not pay your lender.</p>
      <h3>{all ? 'Full schedule' : 'Daily payments'}</h3>
      <ul>
        {shown.map((s) => (
          <li key={s.day}>
            <span>Day {s.day}<small>{niceDate(s.date)}</small></span>
            <span>{inr(s.amount)}</span>
            <em className={paid.has(s.day) ? 'done' : ''}>{paid.has(s.day) ? 'Paid (demo)' : 'Scheduled'}</em>
          </li>
        ))}
      </ul>
      <p className="links"><button onClick={() => setAll(!all)}>{all ? 'Show fewer days' : 'Show full schedule'}</button></p>
    </section>
  );
}
