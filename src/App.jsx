import { useEffect, useState } from 'react';
import { DEFAULTS, calculate, inr, addDays } from './loan.js';
import * as store from './store.js';

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const niceDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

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
        {current === 'loans' && <Loans user={user} loans={loans} go={go} onError={setError} />}
      </main>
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

function Loans({ user, loans, go, onError }) {
  if (!loans) return <p className="muted">Loading…</p>;
  if (!loans.length) {
    return (
      <section className="card">
        <h2>No loan saved yet</h2>
        <button className="primary" onClick={() => go('home')}>Calculate and save a loan</button>
      </section>
    );
  }
  return [...loans].sort((a, b) => b.createdAt - a.createdAt).map((l) => <Loan key={l.id} user={user} loan={l} onError={onError} />);
}

function Loan({ user, loan, onError }) {
  const [all, setAll] = useState(false);
  const { schedule } = calculate(loan);
  const paid = new Set(loan.paidDays);
  const paidAmount = schedule.filter((s) => paid.has(s.day)).reduce((t, s) => t + s.amount, 0);
  const now = today();
  // Day 1 is due the day after the loan date.
  const rows = schedule.map((s) => ({ ...s, date: addDays(loan.start, s.day) }));
  const overdue = rows.filter((s) => s.date < now && !paid.has(s.day));
  const unpaid = rows.filter((s) => !paid.has(s.day));
  const shown = all ? rows : unpaid.slice(0, 7);
  const toggle = async (day, value) => {
    try { await store.setPaid(user.uid, loan.id, day, value); } catch { onError('Could not update the payment.'); }
  };

  return (
    <section className="card">
      <h2>{inr(loan.amount)} loan · {niceDate(loan.start)}</h2>
      <progress max={schedule.length} value={paid.size} />
      <p className="muted">{paid.size} of {schedule.length} days paid</p>
      <dl>
        <dt>Daily payment</dt><dd>{inr(loan.instalment)}</dd>
        <dt>Paid so far</dt><dd>{inr(paidAmount)}</dd>
        <dt>Balance to pay</dt><dd>{inr(loan.total - paidAmount)}</dd>
        <dt>Overdue</dt><dd className={overdue.length ? 'bad' : ''}>{overdue.length} days · {inr(overdue.reduce((t, s) => t + s.amount, 0))}</dd>
      </dl>
      <h3>{all ? 'Full schedule' : 'Next payments'}</h3>
      <ul>
        {shown.map((s) => (
          <li key={s.day}>
            <span>Day {s.day}<small>{niceDate(s.date)}</small></span>
            <span>{inr(s.amount)}</span>
            <button className={paid.has(s.day) ? 'done' : ''} onClick={() => toggle(s.day, !paid.has(s.day))}>
              {paid.has(s.day) ? 'Paid ✓' : 'Mark paid'}
            </button>
          </li>
        ))}
      </ul>
      <p className="links"><button onClick={() => setAll(!all)}>{all ? 'Show next payments only' : 'Show full schedule'}</button></p>
    </section>
  );
}
