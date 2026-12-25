export const DEFAULTS = { amount: 90000, months: 5, rate: 39, fee: 2500, gst: 18, method: 'flat' };
export const MIN_AMOUNT = 50000;
export const MAX_AMOUNT = 190000;
export const MONTH_OPTIONS = [3, 4, 5, 6, 10, 12];
export const DAYS_PER_MONTH = 30;

const round2 = (n) => Math.round(n * 100) / 100;

// Daily rate that makes the present value of the instalments equal the cash received.
function solveDailyRate(received, schedule) {
  let lo = 0, hi = 0.1;
  for (let i = 0; i < 100; i++) {
    const r = (lo + hi) / 2;
    const pv = schedule.reduce((s, x) => s + x.amount / Math.pow(1 + r, x.day), 0);
    if (pv > received) lo = r; else hi = r;
  }
  return lo;
}

export function calculate(input) {
  const { amount, months, rate, fee, gst, method } = { ...DEFAULTS, ...input };
  const days = months * DAYS_PER_MONTH;
  const gstAmount = round2((fee * gst) / 100);
  const charges = round2(fee + gstAmount);
  const daily = rate / 100 / 365;
  let instalment;
  if (method === 'flat') {
    instalment = Math.ceil(round2((amount + (amount * rate * months) / 1200) / days));
  } else {
    instalment = Math.ceil(daily === 0 ? amount / days : (amount * daily) / (1 - Math.pow(1 + daily, -days)));
  }
  const flatTotal = round2(amount + (amount * rate * months) / 1200);
  const schedule = [];
  let balance = method === 'flat' ? flatTotal : amount;
  for (let day = 1; day <= days; day++) {
    if (method !== 'flat') balance = round2(balance * (1 + daily));
    const pay = day === days ? balance : Math.min(instalment, balance);
    balance = round2(balance - pay);
    schedule.push({ day, amount: round2(pay) });
  }
  const total = round2(schedule.reduce((s, x) => s + x.amount, 0));
  const received = round2(amount - charges);
  return {
    amount, months, rate, fee, gst, method, days, instalment, gstAmount, charges, received, total,
    interest: round2(total - amount),
    costOfLoan: round2(total - received),
    apr: round2(solveDailyRate(received, schedule) * 365 * 100),
    schedule,
  };
}

export const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);

export function addDays(isoDate, n) {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// The daily mark happens at 6:00 PM India / Sri Lanka time (UTC+05:30).
export const debitTime = (isoDate) => Date.parse(`${isoDate}T18:00:00+05:30`);

export const dueDays = (loan, now) =>
  calculate(loan).schedule.filter((s) => !loan.paidDays.includes(s.day) && debitTime(addDays(loan.start, s.day)) <= now);

// A loan with no interest or fee is one being used to track real payments from someone else,
// so it also gets a manual "mark as paid" action instead of only the automatic 6 PM mark.
export const isInterestFree = (view) => view.rate === 0 && view.fee === 0;

// Terms are valid for both a new loan and an edit to an existing one.
export const validTerms = ({ amount, months, rate, fee }) =>
  amount >= MIN_AMOUNT && amount <= MAX_AMOUNT
  && MONTH_OPTIONS.includes(Number(months))
  && rate !== '' && Number(rate) >= 0 && Number(rate) <= 100
  && fee !== '' && Number(fee) >= 0 && Number(fee) < amount;

// Recomputes a saved loan's terms after an edit. The id and the paid days stay as they are;
// the loan date can move too, which shifts every day's due date including already-marked ones.
export function editLoan(loan, { amount, months, rate, fee, method, start }) {
  const { schedule, ...terms } = calculate({ ...loan, amount, months, rate, fee, method });
  return { ...terms, start: start ?? loan.start };
}

export const istDate = (now) => new Date(now + 5.5 * 3600000).toISOString().slice(0, 10);

export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(s / 86400);
  const time = [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
  return days ? `${days}d ${time}` : time;
}

// Everything the screens show about one saved loan.
export function loanView(loan) {
  const { schedule, ...terms } = calculate(loan);
  const paid = new Set(loan.paidDays);
  let balance = terms.total;
  const rows = schedule.map((s) => {
    const isPaid = paid.has(s.day);
    if (isPaid) balance = round2(balance - s.amount);
    return { ...s, date: addDays(loan.start, s.day), paid: isPaid, balance };
  });
  return {
    ...terms, rows, balance,
    paidAmount: round2(terms.total - balance),
    paidRows: rows.filter((r) => r.paid),
    next: rows.find((r) => !r.paid),
    end: rows[rows.length - 1].date,
  };
}
