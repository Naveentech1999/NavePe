import { inr, MIN_AMOUNT, MAX_AMOUNT } from '../loan.js';
import * as store from '../store.js';

// Shown after login to an account with no loan yet.
export default function Intro({ onStart }) {
  return (
    <section className="card intro">
      <img src="/logo.png" alt="" />
      <h1>Track your daily finance loan</h1>
      <p className="range">{inr(MIN_AMOUNT)} to {inr(MAX_AMOUNT)}</p>
      <p>Fill in the loan you have taken.</p>
      <button className="primary" onClick={onStart}>Add my loan details</button>
      <p className="links"><button onClick={store.logout}>Logout</button></p>
    </section>
  );
}
