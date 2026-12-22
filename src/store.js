import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, RecaptchaVerifier, signInWithPhoneNumber, signOut,
} from 'firebase/auth';
import { getFirestore, collection, addDoc, updateDoc, doc, onSnapshot, arrayUnion, deleteDoc } from 'firebase/firestore';
import config from './firebaseConfig.js';

const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);

export const watchUser = (cb) => onAuthStateChanged(auth, cb);
export const emailLogin = (e, p) => signInWithEmailAndPassword(auth, e, p);
export const emailSignup = (e, p) => createUserWithEmailAndPassword(auth, e, p);
export const resetPassword = (e) => sendPasswordResetEmail(auth, e);
export const logout = () => signOut(auth);

async function requestOtp(phone, elementId, skipCheck) {
  // Read when the verifier is created. Firebase accepts skipped checks only for its own test numbers.
  auth.settings.appVerificationDisabledForTesting = skipCheck;
  // A reCAPTCHA works once, so each try gets its own element.
  const slot = document.getElementById(elementId).appendChild(document.createElement('div'));
  const verifier = new RecaptchaVerifier(auth, slot, { size: 'invisible' });
  try {
    return await signInWithPhoneNumber(auth, phone, verifier);
  } finally {
    verifier.clear();
    slot.remove();
    auth.settings.appVerificationDisabledForTesting = false;
  }
}

// Test numbers saved in the Firebase console log in without a reCAPTCHA.
// Firebase refuses the first try for every real number, which then gets the normal check.
export async function sendOtp(phone, elementId) {
  try {
    return await requestOtp(phone, elementId, true);
  } catch {
    return requestOtp(phone, elementId, false);
  }
}

const loansRef = (uid) => collection(db, 'users', uid, 'loans');

export const watchLoans = (uid, cb, onError) =>
  onSnapshot(loansRef(uid), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);

export const addLoan = (uid, loan) => addDoc(loansRef(uid), loan);

export const markPaid = (uid, loanId, days) =>
  updateDoc(doc(db, 'users', uid, 'loans', loanId), { paidDays: arrayUnion(...days) });

export const updateLoan = (uid, loanId, fields) => updateDoc(doc(db, 'users', uid, 'loans', loanId), fields);

export const removeLoan = (uid, loanId) => deleteDoc(doc(db, 'users', uid, 'loans', loanId));
