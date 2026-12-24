import {
  aggregateFinancials,
  calculateFutureValue,
  calculateSection80CTaxBenefits,
  formatCompactINR,
  formatCurrency,
} from "@/utils/financialUtils";

/**
 * Scenario definitions for the what-if planner. Each one lists its inputs,
 * builds defaults from the user's numbers and turns inputs into a projection
 * (chart series and headline figures). Everything here is plain maths, so
 * results update as the user types; the AI is only asked to explain them.
 */

export const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.round(num(value, min))));
const round = (value, step = 1000) => Math.round(num(value) / step) * step;

/** Full rupees below one crore, compact above (₹3.6Cr) so figures fit on a phone. */
export const money = (value) => (Math.abs(num(value)) >= 1e7 ? formatCompactINR(value) : formatCurrency(value));
const signed = (value) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${money(Math.abs(value))}`;
const yearLabels = (n, startAge) =>
  Array.from({ length: n + 1 }, (_, i) => (startAge != null ? `${startAge + i}` : i === 0 ? "Now" : `Yr ${i}`));

const RETURNS = { fd: 5.5, sip: 12, elss: 14, nps: 10, stocks: 15, gold: 8, realestate: 9 };
const STRATEGY_NAMES = {
  fd: "Fixed deposit",
  sip: "Mutual fund SIP",
  elss: "ELSS fund",
  nps: "NPS",
  stocks: "Direct stocks",
  gold: "Gold",
  realestate: "Real estate",
};
const STRATEGY_OPTIONS = Object.keys(RETURNS).map((key) => ({
  value: key,
  label: `${STRATEGY_NAMES[key]} (${RETURNS[key]}% a year)`,
}));

/** Old-regime slab keys used by calculateSection80CTaxBenefits. */
function slabForYearlyIncome(yearly) {
  if (yearly <= 250000) return "0-2.5L";
  if (yearly <= 500000) return "2.5-5L";
  if (yearly <= 750000) return "5-7.5L";
  if (yearly <= 1000000) return "7.5-10L";
  if (yearly <= 1250000) return "10-12.5L";
  if (yearly <= 1500000) return "12.5-15L";
  return "15L+";
}

/** EMI that also works at 0% interest. */
function emiFor(principal, annualRate, months) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRate / 12 / 100;
  if (r <= 0) return Math.round(principal / months);
  const g = Math.pow(1 + r, months);
  return Math.round((principal * r * g) / (g - 1));
}

const career = {
  id: "career",
  label: "Career change",
  aiType: "career_change",
  description: "Compare your current pay with a new offer over the next few years.",
  fields: [
    { name: "currentSalary", label: "Current monthly salary", kind: "money" },
    { name: "newSalary", label: "New monthly salary", kind: "money" },
    { name: "annualGrowthRate", label: "Yearly raise", kind: "percent", hint: "Applied to both paths" },
    { name: "yearsToSimulate", label: "Years to project", kind: "years" },
  ],
  defaults(finances, totals) {
    const salary = num(finances?.income?.salary) || totals.totalIncome || 50000;
    return { currentSalary: salary, newSalary: round(salary * 1.3), annualGrowthRate: 5, yearsToSimulate: 5 };
  },
  compute(p, { totals, hasFinances }) {
    const years = clamp(p.yearsToSimulate, 1, 30);
    const current = num(p.currentSalary);
    const offer = num(p.newSalary);
    const growth = num(p.annualGrowthRate) / 100;
    const spendNow = hasFinances ? totals.totalExpenses : current * 0.7;
    // Spending tends to follow pay; assume it rises at 90% of the pay ratio.
    const spendNew = spendNow * (offer / (current || 1)) * 0.9;

    const incomeNow = [];
    const incomeNew = [];
    const savedNow = [];
    const savedNew = [];
    let cumNow = 0;
    let cumNew = 0;
    for (let y = 0; y <= years; y += 1) {
      const factor = Math.pow(1 + growth, y);
      incomeNow.push(current * factor * 12);
      incomeNew.push(offer * factor * 12);
      cumNow += (current * factor - spendNow) * 12;
      cumNew += (offer * factor - spendNew) * 12;
      savedNow.push(cumNow);
      savedNew.push(cumNew);
    }
    const labels = yearLabels(years);
    const change = offer - current;

    return {
      stats: [
        {
          label: "Monthly pay change",
          value: signed(change),
          delta: current > 0 ? `${change >= 0 ? "+" : ""}${((change / current) * 100).toFixed(1)}%` : undefined,
          trend: change > 0 ? "up" : change < 0 ? "down" : "flat",
        },
        { label: `Yearly income in year ${years}`, value: money(incomeNew[years]), hint: `${money(incomeNow[years])} if you stay` },
        { label: `Extra saved over ${years} years`, value: signed(savedNew[years] - savedNow[years]), hint: "Cumulative difference" },
        { label: "New monthly savings", value: money(offer - spendNew), hint: `vs ${money(current - spendNow)} now` },
      ],
      charts: [
        {
          key: "income",
          label: "Yearly income",
          labels,
          series: [
            { label: "Current job", data: incomeNow, role: "base" },
            { label: "New job", data: incomeNew, role: "main" },
          ],
        },
        {
          key: "savings",
          label: "Total saved",
          labels,
          series: [
            { label: "Current job", data: savedNow, role: "base" },
            { label: "New job", data: savedNew, role: "main" },
          ],
        },
      ],
      note: "Assumes your spending rises a little slower than your pay and both jobs get the same yearly raise.",
    };
  },
};

const investment = {
  id: "investment",
  label: "Investing",
  aiType: "investment_strategy",
  description: "See how the same monthly amount grows in two different places.",
  fields: [
    { name: "currentStrategy", label: "Where it goes now", kind: "select", options: STRATEGY_OPTIONS },
    { name: "newStrategy", label: "Where it could go", kind: "select", options: STRATEGY_OPTIONS },
    { name: "monthlyAmount", label: "Monthly amount", kind: "money" },
    { name: "yearsToSimulate", label: "Years to project", kind: "years" },
  ],
  defaults(_finances, totals) {
    return {
      currentStrategy: "fd",
      newStrategy: "sip",
      monthlyAmount: Math.max(5000, round(totals.monthlySavings * 0.5)),
      yearsToSimulate: 10,
    };
  },
  compute(p, { totals }) {
    const years = clamp(p.yearsToSimulate, 1, 40);
    const monthly = num(p.monthlyAmount);
    const grow = (rate) => {
      const out = [0];
      for (let y = 1; y <= years; y += 1) out.push(calculateFutureValue(out[y - 1], monthly, rate, 1));
      return out;
    };
    const a = grow(RETURNS[p.currentStrategy] ?? 0);
    const b = grow(RETURNS[p.newStrategy] ?? 0);
    const putIn = monthly * 12 * years;
    const taxSaving =
      p.newStrategy === "elss" || p.newStrategy === "nps"
        ? calculateSection80CTaxBenefits({ [p.newStrategy]: monthly * 12 }, slabForYearlyIncome(totals.totalIncome * 12))
        : 0;
    const nameA = STRATEGY_NAMES[p.currentStrategy] || "Current";
    const nameB = STRATEGY_NAMES[p.newStrategy] || "New";

    return {
      stats: [
        { label: `${nameB} in ${years} years`, value: money(b[years]), hint: `At ${RETURNS[p.newStrategy]}% a year` },
        { label: `${nameA} in ${years} years`, value: money(a[years]), hint: `At ${RETURNS[p.currentStrategy]}% a year` },
        {
          label: "Difference",
          value: signed(b[years] - a[years]),
          trend: b[years] > a[years] ? "up" : b[years] < a[years] ? "down" : "flat",
        },
        taxSaving > 0
          ? { label: "Tax saved a year", value: money(taxSaving), hint: "Old regime, section 80C" }
          : { label: "You put in", value: money(putIn), hint: `${money(monthly)} a month` },
      ],
      charts: [
        {
          key: "value",
          label: "Value over time",
          labels: yearLabels(years),
          series: [
            { label: nameA, data: a, role: "base" },
            { label: nameB, data: b, role: "main" },
            { label: "Amount put in", data: a.map((_, y) => monthly * 12 * y), role: "target" },
          ],
        },
      ],
      note: "Returns are long-run averages, not promises. Equity can fall in any single year.",
    };
  },
};

const purchase = {
  id: "purchase",
  label: "Big purchase",
  aiType: "major_purchase",
  description: "Work out the EMI, the interest and what a loan does to your monthly savings.",
  fields: [
    {
      name: "itemType",
      label: "What are you buying?",
      kind: "select",
      options: [
        { value: "property", label: "A home" },
        { value: "car", label: "A car" },
        { value: "bike", label: "A two-wheeler" },
        { value: "other", label: "Something else" },
      ],
    },
    { name: "itemCost", label: "Price", kind: "money" },
    { name: "downPayment", label: "Down payment", kind: "money" },
    { name: "interestRate", label: "Loan interest rate", kind: "percent" },
    { name: "loanTenureYears", label: "Loan tenure", kind: "years" },
    { name: "monthlyRent", label: "Rent you pay today", kind: "money", hint: "To compare buying with renting", showIf: (p) => p.itemType === "property" },
  ],
  defaults(finances) {
    return {
      itemType: "property",
      itemCost: 5000000,
      downPayment: 1000000,
      loanTenureYears: 20,
      interestRate: 8.5,
      monthlyRent: num(finances?.fixedExpenses?.rent) || 25000,
    };
  },
  validate(p) {
    return num(p.downPayment) > num(p.itemCost) ? { downPayment: "The down payment is more than the price." } : {};
  },
  compute(p, { totals }) {
    const years = clamp(p.loanTenureYears, 1, 30);
    const cost = Math.max(0, num(p.itemCost));
    const down = Math.min(cost, Math.max(0, num(p.downPayment)));
    const rate = Math.max(0, num(p.interestRate));
    const rent = Math.max(0, num(p.monthlyRent));
    const isHome = p.itemType === "property";
    const loan = cost - down;
    const emi = emiFor(loan, rate, years * 12);

    // Month-by-month amortisation, so interest falls as the balance does.
    const buying = [down];
    const renting = [0];
    let balance = loan;
    let interestPaid = 0;
    for (let y = 1; y <= years; y += 1) {
      for (let m = 0; m < 12 && balance > 0; m += 1) {
        const interest = (balance * rate) / 1200;
        interestPaid += interest;
        balance = Math.max(0, balance - (emi - interest));
      }
      buying.push(buying[y - 1] + emi * 12 + cost * 0.01);
      renting.push(renting[y - 1] + rent * 12);
    }

    const savingsNow = totals.monthlySavings;
    const savingsAfter = savingsNow - emi + (isHome ? rent : 0);
    const breakEven = buying.findIndex((v, i) => i > 0 && v <= renting[i]);

    const stats = [
      { label: "Monthly EMI", value: money(emi), hint: `For ${years} years on ${money(loan)}` },
      { label: "Total interest", value: money(interestPaid), hint: loan > 0 ? `${((interestPaid / loan) * 100).toFixed(0)}% of the loan` : "No loan needed" },
      {
        label: "Monthly savings after",
        value: money(savingsAfter),
        hint: `${money(savingsNow)} today`,
        trend: savingsAfter < savingsNow ? "down" : "flat",
        good: true,
        delta: savingsAfter !== savingsNow ? signed(savingsAfter - savingsNow) : undefined,
      },
      isHome
        ? {
            label: `Buying costs ${buying[years] >= renting[years] ? "more" : "less"} over ${years} years`,
            value: money(Math.abs(buying[years] - renting[years])),
            hint: breakEven > 0 ? `Buying costs less from year ${breakEven}` : "Renting costs less in cash terms",
          }
        : { label: "Total you pay", value: money(buying[years]), hint: "Down payment, EMIs and upkeep" },
    ];

    return {
      stats,
      charts: [
        {
          key: "cost",
          label: "Total paid over time",
          labels: yearLabels(years),
          series: isHome
            ? [
                { label: "Renting", data: renting, role: "base" },
                { label: "Buying", data: buying, role: "main" },
              ]
            : [{ label: "Buying", data: buying, role: "main" }],
        },
      ],
      note: isHome
        ? `Counts cash paid only: the home's value is not included. Assumes upkeep of 1% of the price a year and that you stop paying ${money(rent)} rent.`
        : "Assumes upkeep of 1% of the price a year.",
    };
  },
};

const fire = {
  id: "fire",
  label: "Early retirement",
  aiType: "fire_plan",
  description: "Find the corpus you need to stop working and when your investments could get you there.",
  fields: [
    { name: "currentAge", label: "Your age", kind: "years", suffix: "years" },
    { name: "retireAge", label: "Age you want to stop working", kind: "years", suffix: "years" },
    { name: "monthlySpend", label: "Monthly spending today", kind: "money" },
    { name: "currentCorpus", label: "Invested so far", kind: "money" },
    { name: "monthlyInvestment", label: "Invested each month", kind: "money" },
    { name: "expectedReturn", label: "Expected return", kind: "percent" },
    { name: "inflation", label: "Inflation", kind: "percent" },
    { name: "withdrawalRate", label: "Yearly withdrawal rate", kind: "percent", hint: "3 to 4% is the usual range" },
  ],
  defaults(_finances, totals) {
    return {
      currentAge: 30,
      retireAge: 45,
      monthlySpend: round(totals.totalExpenses) || 50000,
      currentCorpus: round(totals.totalInvestments, 10000),
      monthlyInvestment: Math.max(0, round(totals.monthlySavings)),
      expectedReturn: 10,
      inflation: 6,
      withdrawalRate: 4,
    };
  },
  validate(p) {
    return num(p.retireAge) <= num(p.currentAge) ? { retireAge: "Pick an age later than your age today." } : {};
  },
  compute(p) {
    const age = clamp(p.currentAge, 16, 80);
    const years = clamp(num(p.retireAge) - age, 1, 50);
    const rate = num(p.expectedReturn);
    const inflation = num(p.inflation) / 100;
    const swr = Math.max(0.5, num(p.withdrawalRate)) / 100;
    const yearlySpend = num(p.monthlySpend) * 12;
    const monthly = num(p.monthlyInvestment);
    const targetAt = (y) => (yearlySpend * Math.pow(1 + inflation, y)) / swr;

    let value = num(p.currentCorpus);
    const corpus = [value];
    const target = [targetAt(0)];
    let freeAt = value >= target[0] ? 0 : -1;
    // Grow year by year; keep going past the target age (up to 60 years) to find when it is reached.
    for (let y = 1; y <= 60; y += 1) {
      value = calculateFutureValue(value, monthly, rate, 1);
      if (y <= years) {
        corpus.push(value);
        target.push(targetAt(y));
      }
      if (freeAt < 0 && value >= targetAt(y)) freeAt = y;
      if (y >= years && freeAt >= 0) break;
    }

    const goal = targetAt(years);
    const projected = corpus[years];
    // Monthly amount that reaches the goal by the chosen age (same maths as calculateFutureValue).
    const r = rate / 1200;
    const n = years * 12;
    const g = Math.pow(1 + r, n);
    const needed = r > 0 ? (goal - corpus[0] * g) / (((g - 1) / r) * (1 + r)) : (goal - corpus[0]) / n;

    return {
      stats: [
        { label: `Corpus needed at ${age + years}`, value: money(goal), hint: `Spending ${money((yearlySpend * Math.pow(1 + inflation, years)) / 12)} a month by then` },
        {
          label: `Projected at ${age + years}`,
          value: money(projected),
          delta: projected >= goal ? "On track" : `${money(goal - projected)} short`,
          trend: projected >= goal ? "up" : "down",
        },
        {
          label: "Financially free at",
          value: freeAt >= 0 ? `Age ${age + freeAt}` : "Not in 60 years",
          hint: freeAt >= 0 ? (freeAt <= years ? "At or before your target" : `${freeAt - years} years after your target`) : "Invest more or spend less",
        },
        { label: "Monthly investment needed", value: money(Math.max(0, needed)), hint: `You invest ${money(monthly)} now` },
      ],
      charts: [
        {
          key: "corpus",
          label: "Corpus by age",
          labels: yearLabels(years, age),
          series: [
            { label: "Your projected corpus", data: corpus, role: "main" },
            { label: "Corpus needed", data: target, role: "target" },
          ],
        },
      ],
      note: "Spending grows with inflation; the corpus needed is a year's spending divided by the withdrawal rate. Contributions stay flat.",
    };
  },
};

export const SCENARIOS = [career, investment, purchase, fire];
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));

export function defaultsFor(finances) {
  const totals = aggregateFinancials(finances);
  return Object.fromEntries(SCENARIOS.map((s) => [s.id, s.defaults(finances, totals)]));
}

/** The profile the AI sees, matching what the server expects. */
export function currentDataFor(finances) {
  return {
    income: finances?.income || {},
    fixedExpenses: finances?.fixedExpenses || {},
    variableExpenses: finances?.variableExpenses || {},
    investments: finances?.investments || {},
    loans: finances?.loans || {},
  };
}
