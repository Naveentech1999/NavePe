import { useEffect, useState } from 'react';
import { Brand } from '../ui.jsx';

const SLIDES = [
  { src: '/vendors/2-vegetables.webp', alt: 'A vegetable cart seller at his stall' },
  { src: '/vendors/1-milk.webp', alt: 'A milk delivery rider with his scooter' },
  { src: '/vendors/3-tea.webp', alt: 'A tea seller pouring tea at his stand' },
  { src: '/vendors/4-shop.webp', alt: 'A small grocery shop and its owners' },
];

function VendorSlides() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 3000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="slides" role="img" aria-label="Photos of daily earners: a vegetable cart, a milk delivery rider, a tea seller and a grocery shop">
      {SLIDES.map((s, n) => (
        <img key={s.src} src={s.src} alt="" aria-hidden="true" className={n === i ? 'on' : ''} />
      ))}
      <div className="dots">
        {SLIDES.map((s, n) => <i key={s.src} className={n === i ? 'on' : ''} />)}
      </div>
    </div>
  );
}

export default function Welcome({ onLogin, onSignup }) {
  return (
    <div className="welcome">
      <Brand />
      <h1>Daily finance for your daily business.</h1>
      <div className="sample">
        <VendorSlides />
        <p className="sample-cap">Pay a little every day, the way you earn every day.</p>
        <p className="sample-pay">{'\u20b950,000 to \u20b91,90,000'} <small>loans, repaid daily</small></p>
      </div>
      <button className="primary" onClick={onSignup}>Create account</button>
      <button className="ghost" onClick={onLogin}>Login</button>
      <p className="fine">NavePe tracks your loan. It does not lend money or debit your bank.</p>
    </div>
  );
}
