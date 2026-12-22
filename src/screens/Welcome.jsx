import { Brand } from '../ui.jsx';

// Small daily vendors: a milk seller's can and a vegetable cart. Original drawings, not photos.
function Vendors() {
  return (
    <svg className="vendors" viewBox="0 0 320 150" role="img" aria-label="A milk seller and a vegetable cart, for daily finance that fits daily earners">
      <ellipse cx="78" cy="138" rx="56" ry="7" fill="#00000022" />
      <ellipse cx="238" cy="140" rx="60" ry="7" fill="#00000022" />
      <g className="bob-a">
        <circle cx="78" cy="48" r="18" fill="#ffd9a8" />
        <path d="M58 46a20 20 0 0140-2v-4a20 20 0 00-40 0z" fill="var(--navy-2)" />
        <rect x="56" y="64" width="44" height="46" rx="10" fill="var(--navy-2)" />
        <rect x="46" y="72" width="16" height="40" rx="7" fill="#ffd9a8" />
        <rect x="94" y="72" width="16" height="34" rx="7" fill="#ffd9a8" />
        <g className="can">
          <path d="M38 96h24l-3 34a9 9 0 01-9 8h-0a9 9 0 01-9-8z" fill="#dfe6f1" stroke="var(--navy)" strokeWidth="2" />
          <rect x="36" y="90" width="28" height="8" rx="3" fill="var(--green)" />
        </g>
        <rect x="52" y="108" width="52" height="12" rx="4" fill="#0c1c3511" />
      </g>
      <g className="bob-b" transform="translate(190)">
        <circle cx="48" cy="42" r="17" fill="#c68642" />
        <rect x="27" y="58" width="42" height="44" rx="10" fill="var(--green-ink)" />
        <path d="M10 108h92l-8-34a8 8 0 00-8-6H26a8 8 0 00-8 6z" fill="#8a5a33" />
        <circle cx="24" cy="112" r="9" fill="#3a2a1d" />
        <circle cx="84" cy="112" r="9" fill="#3a2a1d" />
        <circle cx="34" cy="86" r="10" fill="#e0523c" />
        <circle cx="50" cy="82" r="11" fill="#5a9c3f" />
        <circle cx="66" cy="87" r="9" fill="#e0523c" />
        <path d="M45 70l4-14M58 72l5-13" stroke="#5a9c3f" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function Welcome({ onLogin, onSignup }) {
  return (
    <div className="welcome">
      <Brand />
      <h1>Daily finance for your daily business.</h1>
      <div className="sample">
        <Vendors />
        <p className="sample-cap">Pay a little every day, the way you earn every day.</p>
        <p className="sample-pay">{'\u20b950,000 to \u20b91,00,000'} <small>loans, repaid daily</small></p>
      </div>
      <button className="primary" onClick={onSignup}>Create account</button>
      <button className="ghost" onClick={onLogin}>Login</button>
      <p className="fine">NavePe tracks your loan. It does not lend money or debit your bank.</p>
    </div>
  );
}
