# NavePe

Daily finance loan tracker (React, Vite, Firebase, Vercel): apply flow, loan dashboard with a live countdown,
daily collection card, passbook and alerts. It does not lend, disburse or collect money.

## Firebase setup
The app is connected to the `navepe` Firebase project (`src/firebaseConfig.js`). In the Firebase console:
1. Authentication > Sign-in method: enable **Email/Password** and **Phone**.
2. Authentication > Settings > Authorized domains: add your Vercel domain.
3. For real SMS: link a billing account (Blaze plan) and allow your country under Authentication > Settings > SMS region policy.
4. Firestore Database > Create, then paste `firestore.rules` into the Rules tab and publish.
   Publish again whenever that file changes: **Edit loan** fails with the older rules.

5. To keep the app to yourself: create your own account first, then untick **Enable create (sign-up)** under
   Authentication > Settings > User actions. New users then see a "Sorry" screen.

Never commit or share a service account key.

## 6 PM update
Each day from 6:00 PM (UTC+05:30) that day's instalment is marked on the collection card.
This records the schedule only: no money moves. It runs while the app is open and catches up when next opened.

## Editing a loan
Account > Edit loan changes the amount, months, interest type and loan date. The marked days are worked out again
from the new loan date.

## Run locally
    npm install && npm run dev
    npm test

## Calculation
- 30 days per month; first payment is due the day after the loan date.
- Flat: (amount + amount x rate x months / 12) / days.
- Reducing: daily rate = yearly rate / 365.
- A loan of exactly 1,60,000 for 5 months has no interest, fee or GST: amount / 150 days.
- Processing fee plus 18% GST is assumed to be deducted from the loan amount.
