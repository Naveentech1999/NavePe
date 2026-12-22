# NAVEPE

Daily-repayment loan calculator and tracker (React, Vite, Firebase, Vercel).
It records and calculates loans. It does not lend, disburse or collect money.

## Connect Firebase
1. console.firebase.google.com > create a project > add a **Web app**.
2. Authentication > Sign-in method: enable **Email/Password** and **Phone**.
   Real SMS needs the Blaze (pay as you go) plan; test numbers are free.
3. Authentication > Settings > Authorized domains: add your Vercel domain.
4. Firestore Database > Create, then paste `firestore.rules` into the Rules tab and publish.
5. In Vercel > Settings > Environment Variables add the four values in `.env.example`, then redeploy.

Never commit or share a service account key.

## Run locally
    npm install && npm run dev
    npm test

## Calculation
- 30 days per month; first payment is due the day after the loan date.
- Flat: (amount + amount x rate x months / 12) / days.
- Reducing: daily rate = yearly rate / 365.
- Processing fee plus 18% GST is assumed to be deducted from the loan amount.
