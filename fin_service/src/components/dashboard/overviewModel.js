/**
 * Pure helpers for the Overview page: plain-English labels, the spending
 * breakdown, FinScore presentation and the "next steps" list. Totals always
 * come from aggregateFinancials / calculateFinScore; nothing here re-sums them.
 */
import { formatCurrency } from "@/utils/financialUtils";

const CATEGORY_LABELS = {
  rent: "Rent",
  mortgage: "Home loan EMI",
  utilities: "Bills and utilities",
  insurance: "Insurance",
  subscriptions: "Subscriptions",
  education: "Education",
  groceries: "Groceries",
  dining: "Eating out",
  entertainment: "Entertainment",
  shopping: "Shopping",
  transportation: "Transport",
  transport: "Transport",
  healthcare: "Health",
  travel: "Travel",
  emi: "Loan EMIs",
  other: "Other",
};

/** "credit_card" -> "Credit card"; known keys get a friendlier name. */
export function categoryLabel(key) {
  const k = String(key || "").trim();
  const known = CATEGORY_LABELS[k.toLowerCase()];
  if (known) return known;
  const words = k.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const positiveEntries = (obj) =>
  obj && typeof obj === "object" && !Array.isArray(obj)
    ? Object.entries(obj).filter(([, v]) => Number.isFinite(Number(v)) && Number(v) > 0)
    : [];

/**
 * Spending by category, fixed and variable merged, largest first. The tail
 * beyond `limit` is folded into one "Other (n)" row whose `names` lists what it holds.
 */
export function spendingBreakdown(finances, total, limit = 5) {
  const map = new Map();
  for (const [k, v] of [...positiveEntries(finances?.fixedExpenses), ...positiveEntries(finances?.variableExpenses)]) {
    const label = categoryLabel(k);
    map.set(label, (map.get(label) || 0) + Number(v));
  }
  // Keep "Other" at the end rather than letting it rank among real categories.
  const all = [...map.entries()].sort((a, b) => (a[0] === "Other") - (b[0] === "Other") || b[1] - a[1]);
  let rows = all;
  if (all.length > limit + 1) {
    const rest = all.slice(limit);
    const names = rest.map(([label]) => label).join(", ");
    rows = [...all.slice(0, limit), [`Other (${rest.length})`, rest.reduce((s, [, v]) => s + v, 0), true, names]];
  }
  return rows.map(([label, amount, rest = label === "Other", names = label]) => ({
    label,
    amount,
    rest,
    names,
    pct: total > 0 ? (amount / total) * 100 : 0,
  }));
}

/** Plain band for a 0-1000 score (the stored tier names are marketing words). */
export function scoreBand(score) {
  if (score >= 850) return { label: "Excellent", tone: "pos", summary: "Strong savings, a solid cushion and well-spread investments." };
  if (score >= 720) return { label: "Very good", tone: "pos", summary: "Your foundations are strong, with a few things left to tighten." };
  if (score >= 580) return { label: "Good", tone: "info", summary: "A healthy base, with clear room to save more or cut debt." };
  if (score >= 420) return { label: "Fair", tone: "warn", summary: "An unexpected bill could hurt. Build the cushion and trim debt." };
  return { label: "Needs attention", tone: "neg", summary: "Spending or debt is above safe levels. Start with the steps below." };
}

const fmtPct = (n) => `${Math.round(Number(n) || 0)}%`;
const fmtMonths = (n) => {
  const v = Number(n) || 0;
  return `${v.toFixed(v >= 10 ? 0 : 1).replace(/\.0$/, "")} ${v === 1 ? "month" : "months"}`;
};

/** The four parts of FinScore with their full names and what drives each. */
export function scoreParts(fin) {
  const { subScores = {}, metrics = {} } = fin || {};
  return [
    { key: "savings", label: "Savings rate", score: subScores.savings || 0, max: 300, detail: `You save ${fmtPct(metrics.savingsRate)} of your income` },
    { key: "emergency", label: "Emergency fund", score: subScores.emergency || 0, max: 250, detail: `About ${fmtMonths(metrics.emergencyMonths)} of spending covered` },
    {
      key: "debt",
      label: "Debt repayments",
      score: subScores.debt || 0,
      max: 250,
      detail: metrics.dtiRatio > 0 ? `Estimated EMIs take ${fmtPct(metrics.dtiRatio)} of income` : "No loan repayments",
    },
    {
      key: "diversification",
      label: "Investment mix",
      score: subScores.diversification || 0,
      max: 200,
      detail: `${metrics.assetClassesCount || 0} types of investment over ₹10,000`,
    },
  ];
}

/**
 * Up to four next steps, most urgent first, from real figures only.
 * Each: { id, tone: "warn" | "neg" | "pos", title, detail, to, cta }.
 */
export function nextSteps({ finances, totals, fin, subscriptions }) {
  const m = fin?.metrics || {};
  const steps = [];
  const expenses = totals.totalExpenses;

  if (totals.monthlySavings < 0) {
    steps.push({
      id: "overspend",
      tone: "neg",
      title: `You spend ${formatCurrency(-totals.monthlySavings)} more than you earn`,
      detail: "Look at your largest spending categories first.",
      to: "/finance-input",
      cta: "Review spending",
    });
  }

  const card = Number(finances?.loans?.credit_card) || 0;
  const personal = Number(finances?.loans?.personal) || 0;
  if (card > 0 || personal > 0) {
    steps.push({
      id: "costly-debt",
      tone: "neg",
      title: card > 0 ? `Clear your credit card balance of ${formatCurrency(card)}` : `Prepay your personal loan of ${formatCurrency(personal)}`,
      detail: "It is your most expensive debt, so paying it off is a guaranteed return.",
      to: "/scenarios",
      cta: "Plan it",
    });
  }

  if (expenses > 0 && m.emergencyMonths < 6) {
    const gap = Math.max(0, Math.round(expenses * (6 - m.emergencyMonths)));
    steps.push({
      id: "emergency",
      tone: "warn",
      title: "Build your emergency fund to 6 months",
      detail: `You have about ${fmtMonths(m.emergencyMonths)}. Roughly ${formatCurrency(gap)} more in a liquid fund closes the gap.`,
      to: "/scenarios",
      cta: "Plan it",
    });
  }

  if (totals.totalIncome > 0 && totals.monthlySavings >= 0 && totals.savingsRate < 20) {
    const target = Math.round(totals.totalIncome * 0.2 - totals.monthlySavings);
    steps.push({
      id: "savings-rate",
      tone: "warn",
      title: "Lift your savings rate to 20%",
      detail: `Saving ${formatCurrency(target)} more a month gets you there.`,
      to: "/finance-input",
      cta: "Review spending",
    });
  }

  if ((m.assetClassesCount || 0) < 3 && totals.totalIncome > 0) {
    steps.push({
      id: "mix",
      tone: "warn",
      title: "Spread your investments wider",
      detail: `You hold ${m.assetClassesCount || 0} type${m.assetClassesCount === 1 ? "" : "s"} of investment. Three or more lowers your risk.`,
      to: "/analytics",
      cta: "See your mix",
    });
  }

  if (subscriptions?.monthlyTotal >= 500) {
    steps.push({
      id: "subscriptions",
      tone: "warn",
      title: `Check ${subscriptions.totalCount} recurring subscription${subscriptions.totalCount === 1 ? "" : "s"}`,
      detail: `They cost about ${formatCurrency(subscriptions.monthlyTotal)} a month, ${formatCurrency(subscriptions.annualTotal)} a year.`,
      to: "/analytics",
      cta: "Review",
    });
  }

  if (steps.length === 0) {
    steps.push({
      id: "on-track",
      tone: "pos",
      title: "You're on track",
      detail: "Savings, cushion and debt all look healthy. Test a big goal next.",
      to: "/scenarios",
      cta: "Try a scenario",
    });
  }

  return steps.slice(0, 4);
}

/** Plain-text summary for copying or downloading. */
export function summaryText({ name, monthLabel, totals, fin, band, parts, steps, advice }) {
  const line = (label, value) => `${label.padEnd(26, " ")}${value}`;
  const out = [
    `FinSage summary${name ? ` for ${name}` : ""}`,
    monthLabel,
    "",
    "Key figures (monthly)",
    line("Income", formatCurrency(totals.totalIncome)),
    line("Spending", formatCurrency(totals.totalExpenses)),
    line("Savings", `${formatCurrency(totals.monthlySavings)} (${fmtPct(totals.savingsRate)} of income)`),
    line("Investments", formatCurrency(totals.totalInvestments)),
    line("Loans outstanding", formatCurrency(totals.totalLoans)),
    line("Net worth", formatCurrency(totals.netWorth)),
    line("Debt to yearly income", fmtPct(totals.debtToIncomeRatio)),
    "",
    `FinScore: ${fin.totalScore} of 1000 (${band.label})`,
    ...parts.map((p) => line(`  ${p.label}`, `${p.score} of ${p.max}. ${p.detail}`)),
    "",
    "Next steps",
    ...steps.map((s, i) => `${i + 1}. ${s.title}. ${s.detail}`),
  ];
  if (advice) out.push("", "AI advice (written by AI, check important decisions with an adviser)", "", advice.trim());
  return out.join("\n");
}
