// Illustrative figures for the landing page only. Every preview that uses
// them is labelled "Sample data", and they agree with each other.

export const INCOME = 160000;
export const SAVED = 38500;
export const NET_WORTH = 1842300;

/** Total spent in each of the last six months. December is "this month". */
export const MONTHS = [
  ["Jul", 128000],
  ["Aug", 134000],
  ["Sep", 119000],
  ["Oct", 142000],
  ["Nov", 126000],
  ["Dec", 121500],
];

/** Largest spending categories for the last three months; the rest is "Everything else". */
export const CATEGORIES = {
  Oct: [
    ["Shopping", 30500],
    ["Home loan EMI", 28400],
    ["Groceries and dining", 27900],
    ["Family and education", 18000],
    ["Bills and utilities", 11800],
  ],
  Nov: [
    ["Home loan EMI", 28400],
    ["Groceries and dining", 26300],
    ["Shopping", 21800],
    ["Family and education", 18000],
    ["Bills and utilities", 11200],
  ],
  Dec: [
    ["Home loan EMI", 28400],
    ["Groceries and dining", 24800],
    ["Family and education", 18000],
    ["Shopping", 16300],
    ["Bills and utilities", 11600],
  ],
};

export const RECURRING = { count: 4, monthly: 2140 };

/** This month's entries in the Track preview. Positive is money in. */
export const ENTRIES = [
  { label: "Salary", kind: "Income", amount: 160000 },
  { label: "Home loan EMI", kind: "Fixed", amount: -28400 },
  { label: "SIP, index fund", kind: "Investment", amount: -15000 },
  { label: "Groceries", kind: "Variable", amount: -14200 },
  { label: "Electricity bill", kind: "Variable", amount: -3150, scanned: true },
];

export const EMERGENCY_FUND = 546750; // 4.5 months of December's spending

/** Car loan used by the Plan preview and one sample AI answer. */
export const CAR_LOAN = { principal: 800000, rate: 9 };

/** Equal monthly instalment for a loan, rounded to the rupee. */
export function emi(principal, yearlyRate, years) {
  const r = yearlyRate / 12 / 100;
  const n = years * 12;
  const f = (1 + r) ** n;
  return Math.round((principal * r * f) / (f - 1));
}
