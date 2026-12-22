import { calculate, inr, DEFAULTS } from '../loan.js';
import { Brand } from '../ui.jsx';

export default function Welcome({ onLogin, onSignup }) {
  const q = calculate(DEFAULTS);
  return (
    <div className="welcome">
      <Brand />
      <h1>Pay a little every day. Watch the loan close.</h1>
      <div className="sample">
        <p>{inr(q.amount)} loan</p>
        <p className="sample-pay">{inr(q.instalment)} <small>a day for {q.days} days</small></p>
        <div className="days filling" aria-hidden="true">
          {Array.from({ length: q.days }, (_, i) => <i key={i} style={i < 60 ? { animationDelay: `${i * 45}ms` } : undefined} className={i < 60 ? 'fill' : ''} />)}
        </div>
      </div>
      <button className="primary" onClick={onSignup}>Create account</button>
      <button className="ghost" onClick={onLogin}>Login</button>
      <p className="fine">NavePe tracks your loan. It does not lend money or debit your bank.</p>
    </div>
  );
}
