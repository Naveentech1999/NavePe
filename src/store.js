import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, RecaptchaVerifier, signInWithPhoneNumber, signOut,
} from 'firebase/auth';
import { getFirestore, collection, addDoc, updateDoc, doc, onSnapshot, arrayUnion, arrayRemove } from 'firebase/firestore';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
export const isLive = Object.values(config).every(Boolean);

const app = isLive ? initializeApp(config) : null;
const auth = app && getAuth(app);
const db = app && getFirestore(app);

// Demo mode (no Firebase keys): one local user, data kept in this browser only.
const KEY = 'navepe-demo';
let memory = { user: false, loans: [] };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch { return memory; } };
const listeners = new Set();
const write = (s) => { memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} listeners.forEach((f) => f()); };
const watchDemo = (f) => { listeners.add(f); f(); return () => listeners.delete(f); };

export const watchUser = (cb) =>
  isLive ? onAuthStateChanged(auth, cb) : watchDemo(() => cb(read().user ? { uid: 'demo', email: 'Demo user' } : null));

export const demoLogin = () => write({ ...read(), user: true });
export const emailLogin = (e, p) => signInWithEmailAndPassword(auth, e, p);
export const emailSignup = (e, p) => createUserWithEmailAndPassword(auth, e, p);
export const resetPassword = (e) => sendPasswordResetEmail(auth, e);
export const logout = () => (isLive ? signOut(auth) : write({ ...read(), user: false }));

let verifier;
export async function sendOtp(phone, elementId) {
  verifier ??= new RecaptchaVerifier(auth, elementId, { size: 'invisible' });
  try {
    return await signInWithPhoneNumber(auth, phone, verifier);
  } catch (err) {
    verifier.clear();
    verifier = undefined;
    document.getElementById(elementId).innerHTML = '';
    throw err;
  }
}

const loansRef = (uid) => collection(db, 'users', uid, 'loans');

export const watchLoans = (uid, cb, onError) =>
  isLive
    ? onSnapshot(loansRef(uid), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
    : watchDemo(() => cb(read().loans));

export const addLoan = (uid, loan) =>
  isLive ? addDoc(loansRef(uid), loan) : write({ ...read(), loans: [...read().loans, { id: String(Date.now()), ...loan }] });

export function setPaid(uid, loanId, day, paid) {
  if (isLive) return updateDoc(doc(db, 'users', uid, 'loans', loanId), { paidDays: paid ? arrayUnion(day) : arrayRemove(day) });
  const s = read();
  write({ ...s, loans: s.loans.map((l) => (l.id !== loanId ? l : {
    ...l, paidDays: paid ? [...new Set([...l.paidDays, day])] : l.paidDays.filter((d) => d !== day),
  })) });
}
