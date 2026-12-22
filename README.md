# NavePe

Daily finance loan demo (React, Vite, Firebase, Vercel): apply flow, loan dashboard with a live countdown,
daily collection card, passbook and alerts. It does not lend, disburse or collect money.

## Firebase setup
The app is connected to the `navepe` Firebase project (`src/firebaseConfig.js`). In the Firebase console:
1. Authentication > Sign-in method: enable **Email/Password** and **Phone**.
2. Authentication > Settings > Authorized domains: add your Vercel domain.
3. For real SMS: link a billing account (Blaze plan) and allow your country under Authentication > Settings > SMS region policy.
4. Firestore Database > Create, then paste `firestore.rules` into the Rules tab and publish.

Never commit or share a service account key.

## Demo auto-debit
Each day from 6:00 PM (UTC+05:30) the day's instalment is marked paid and a dummy message is shown.
No money moves and no lender is paid. It runs while the app is open and catches up when next opened.

## Run locally
    npm install && npm run dev
    npm test

## Calculation
- 30 days per month; first payment is due the day after the loan date.
- Flat: (amount + amount x rate x months / 12) / days.
- Reducing: daily rate = yearly rate / 365.
- Processing fee plus 18% GST is assumed to be deducted from the loan amount.
