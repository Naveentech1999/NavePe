import { useState } from 'react';
import * as store from '../store.js';
import { Brand } from '../ui.jsx';

const MESSAGES = {
  'auth/operation-not-allowed': 'This login method, or SMS to this country, is not switched on in Firebase yet.',
  'auth/configuration-not-found': 'Login is not set up in Firebase Authentication yet.',
  'auth/unauthorized-domain': 'Add this website to the authorized domains in Firebase Authentication.',
  'auth/billing-not-enabled': 'Phone OTP needs the Firebase Blaze plan.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/email-already-in-use': 'This email already has an account. Please login.',
  'auth/invalid-phone-number': 'Enter a valid 10-digit mobile number.',
  'auth/invalid-verification-code': 'That OTP is not correct.',
  'auth/too-many-requests': 'Too many tries. Please wait and try again.',
};

export default function Login({ startNew, onBack }) {
  const [mode, setMode] = useState('email');
  const [isNew, setNew] = useState(startNew);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [otp, setOtp] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    setMessage('');
    try {
      await fn();
    } catch (err) {
      // Firebase returns this for a new account once sign-up is switched off in the console.
      if (err.code === 'auth/admin-restricted-operation') setClosed(true);
      else setMessage(MESSAGES[err.code] || `Could not continue (${err.code || 'error'}).`);
    } finally {
      setBusy(false);
    }
  };
  const submit = (e) => {
    e.preventDefault();
    if (mode === 'email') return run(() => (isNew ? store.emailSignup : store.emailLogin)(email, password));
    if (!otp) return run(async () => setOtp(await store.sendOtp('+91' + phone, 'recaptcha')));
    return run(() => otp.confirm(code));
  };

  if (closed) {
    return (
      <div className="auth">
        <div className="auth-top"><Brand /></div>
        <section className="card sorry" role="status">
          <p className="face" aria-hidden="true">😔</p>
          <h1>Sorry, new users can't get a loan here</h1>
          <p>NavePe does not give loans.</p>
          <p>Better luck next time.</p>
          <button className="primary" onClick={onBack}>Back</button>
        </section>
      </div>
    );
  }

  return (
    <div className="auth">
      <div className="auth-top">
        <button className="back" onClick={onBack}>Back</button>
        <Brand />
      </div>
      <section className="card">
        <h1>{isNew && mode === 'email' ? 'Create account' : 'Login'}</h1>
        <div className="switch">
          <button className={mode === 'email' ? 'on' : ''} onClick={() => setMode('email')}>Email</button>
          <button className={mode === 'phone' ? 'on' : ''} onClick={() => setMode('phone')}>Phone OTP</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'email' ? (
            <>
              <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label>Password<input type="password" autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            </>
          ) : (
            <>
              <label>
                Mobile number
                <div className="phone-field">
                  <span>+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    required
                    maxLength={10}
                    pattern="[0-9]{10}"
                    value={phone}
                    onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setOtp(null); }}
                  />
                </div>
              </label>
              {otp && <label>OTP<input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} /></label>}
            </>
          )}
          <button className="primary" disabled={busy}>{mode === 'email' ? (isNew ? 'Create account' : 'Login') : otp ? 'Verify OTP' : 'Send OTP'}</button>
        </form>
        {mode === 'email' && (
          <p className="links">
            <button onClick={() => setNew(!isNew)}>{isNew ? 'I already have an account' : 'Create account'}</button>
            {!isNew && <button onClick={() => (email ? run(async () => { await store.resetPassword(email); setMessage('Password reset email sent.'); }) : setMessage('Type your email first.'))}>Forgot password</button>}
          </p>
        )}
        {message && <p className="error" role="alert">{message}</p>}
        <div id="recaptcha" />
      </section>
    </div>
  );
}
