# NavePe

Daily finance loan tracker (React, Vite, Firebase, Vercel): apply flow, loan dashboard, daily collection card,
passbook and alerts. It does not lend, disburse or collect money.

## Firebase setup
The app is connected to the `navepe` Firebase project (`src/firebaseConfig.js`). In the Firebase console:
1. Authentication > Sign-in method: enable **Email/Password** and **Phone**.
2. Authentication > Settings > Authorized domains: add your Vercel domain.
3. For real SMS: link a billing account (Blaze plan) and allow your country under Authentication > Settings > SMS region policy.
4. Firestore Database > Create, then paste `firestore.rules` into the Rules tab and publish.

5. To keep the app to yourself: create your own account first, then untick **Enable create (sign-up)** under
   Authentication > Settings > User actions. New users then see a "Sorry" screen.

Never commit or share a service account key.

## 6 PM update
Each day from 6:00 PM (UTC+05:30), the usual loan's instalment is marked on the collection card.
This records the schedule only: no money moves. It runs while the app is open and catches up when next opened.
An interest-free loan (see below) is different: past 6 PM it is never marked on its own — instead you get a
"You missed marking day N" notification, until you mark it yourself once it's actually paid.

## Run locally
    npm install && npm run dev
    npm test

## Calculation
- 30 days per month; first payment is due the day after the loan date.
- Flat: (amount + amount x rate x months / 12) / days.
- Reducing: daily rate = yearly rate / 365.
- Account > Edit loan lets you change a loan's amount, months, interest rate, fee or loan date at any time,
  for any loan. It needs the current `firestore.rules` published.
- Setting the rate and fee to 0 makes a loan interest-free; that also turns on a "Mark as paid" button on
  the Home day card, so a day already paid outside the app can be recorded right away instead of waiting
  for the 6 PM mark. Any other loan keeps the 6 PM mark as the only way a day is recorded.
- Changing the loan date moves every day's due date, including days already marked, so it's best done
  before any day is marked.
- Processing fee plus 18% GST is assumed to be deducted from the loan amount.
