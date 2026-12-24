import { Wallet, Home, ShoppingBag, LineChart, Landmark } from "lucide-react";

/**
 * The five parts of the finances form. `key` is the property in the saved
 * finances object; field `name`s are the saved keys, so do not rename them.
 * Income and spending are monthly. Investments and loans are balances.
 */
export const SECTIONS = [
  {
    id: "income",
    key: "income",
    label: "Income",
    icon: Wallet,
    title: "Monthly income",
    description: "What reaches your bank account in a typical month.",
    totalLabel: "Total monthly income",
    fields: [
      { name: "salary", label: "Salary", hint: "Monthly take-home salary, after tax and PF." },
      { name: "business", label: "Business or freelance", hint: "Average monthly profit from your own work." },
      { name: "rental", label: "Rent received", hint: "Rent from property you let out." },
      { name: "investments", label: "Interest and dividends", hint: "Monthly average from savings and investments." },
      { name: "other", label: "Other income", hint: "Pension, allowances or anything else regular." },
    ],
  },
  {
    id: "fixed",
    key: "fixedExpenses",
    label: "Fixed costs",
    icon: Home,
    title: "Fixed costs",
    description: "Bills that are roughly the same every month.",
    totalLabel: "Total fixed costs",
    fields: [
      { name: "rent", label: "Rent", hint: "What you pay for the home you live in." },
      { name: "mortgage", label: "Home loan EMI", hint: "Monthly instalment on a home loan." },
      { name: "utilities", label: "Utilities", hint: "Electricity, water, gas, internet and phone." },
      { name: "insurance", label: "Insurance premiums", hint: "Health, life and vehicle cover, per month." },
      { name: "subscriptions", label: "Subscriptions", hint: "Streaming, apps, gym and memberships." },
      { name: "education", label: "School and tuition fees", hint: "Monthly share of school or course fees." },
      { name: "other", label: "Other fixed costs", hint: "Domestic help, society charges and so on." },
    ],
  },
  {
    id: "spending",
    key: "variableExpenses",
    label: "Spending",
    icon: ShoppingBag,
    title: "Everyday spending",
    description: "Costs that change month to month. A rough average is fine.",
    totalLabel: "Total spending",
    fields: [
      { name: "groceries", label: "Groceries", hint: "Food and household supplies." },
      { name: "dining", label: "Eating out and delivery", hint: "Restaurants, Swiggy, Zomato and cafés." },
      { name: "entertainment", label: "Entertainment", hint: "Movies, events and hobbies." },
      { name: "shopping", label: "Shopping", hint: "Clothes, gadgets and things for the home." },
      { name: "transportation", label: "Getting around", hint: "Fuel, cabs, metro and parking." },
      { name: "healthcare", label: "Health", hint: "Doctor visits and medicines not covered by insurance." },
      { name: "travel", label: "Travel", hint: "Trips and holidays, averaged per month." },
      { name: "other", label: "Other spending", hint: "Gifts, donations and the rest." },
    ],
  },
  {
    id: "investments",
    key: "investments",
    label: "Investments",
    icon: LineChart,
    title: "Investments",
    description: "The current value of what you own today, not monthly contributions.",
    totalLabel: "Total invested",
    fields: [
      { name: "equity", label: "Stocks", hint: "Shares you hold directly." },
      { name: "mutual_funds", label: "Mutual funds", hint: "Current value of all funds and SIPs." },
      { name: "fd", label: "Fixed deposits", hint: "FDs and recurring deposits." },
      { name: "ppf", label: "PPF", hint: "Public Provident Fund balance." },
      { name: "epf", label: "EPF", hint: "Employee Provident Fund balance." },
      { name: "nps", label: "NPS", hint: "National Pension System balance." },
      { name: "gold", label: "Gold and silver", hint: "Jewellery, coins, ETFs and bonds." },
      { name: "real_estate", label: "Property", hint: "Market value of property other than your home." },
      { name: "crypto", label: "Crypto", hint: "Current value of crypto holdings." },
      { name: "other", label: "Other investments", hint: "Bonds, P2P, ESOPs and the rest." },
    ],
  },
  {
    id: "loans",
    key: "loans",
    label: "Loans",
    icon: Landmark,
    title: "Loans",
    description: "How much you still owe on each loan today, not the EMI.",
    totalLabel: "Total owed",
    fields: [
      { name: "home", label: "Home loan", hint: "Outstanding principal." },
      { name: "car", label: "Car or bike loan", hint: "Outstanding principal." },
      { name: "education", label: "Education loan", hint: "Outstanding principal." },
      { name: "personal", label: "Personal loan", hint: "Outstanding principal." },
      { name: "credit_card", label: "Credit card dues", hint: "Unpaid balance across all cards." },
      { name: "other", label: "Other loans", hint: "Gold loans, family loans and the rest." },
    ],
  },
];

/** A form value with every field present and every value a finite number >= 0. */
export function normaliseFinances(finances) {
  const out = {};
  for (const section of SECTIONS) {
    const source = (finances && finances[section.key]) || {};
    const values = {};
    for (const field of section.fields) {
      const num = Number(source[field.name]);
      values[field.name] = Number.isFinite(num) && num > 0 ? num : 0;
    }
    // Keep any extra keys older data may hold, so saving never drops them.
    for (const [name, value] of Object.entries(source)) {
      if (!(name in values)) {
        const num = Number(value);
        values[name] = Number.isFinite(num) ? num : 0;
      }
    }
    out[section.key] = values;
  }
  return out;
}

/** Where a scanned receipt's category lands in the monthly figures, if anywhere. */
export const RECEIPT_CATEGORY_TARGET = {
  Groceries: { key: "variableExpenses", name: "groceries", label: "Groceries" },
  Dining: { key: "variableExpenses", name: "dining", label: "Eating out and delivery" },
  Entertainment: { key: "variableExpenses", name: "entertainment", label: "Entertainment" },
  Shopping: { key: "variableExpenses", name: "shopping", label: "Shopping" },
  Transportation: { key: "variableExpenses", name: "transportation", label: "Getting around" },
  Healthcare: { key: "variableExpenses", name: "healthcare", label: "Health" },
  Subscriptions: { key: "fixedExpenses", name: "subscriptions", label: "Subscriptions" },
  Utilities: { key: "fixedExpenses", name: "utilities", label: "Utilities" },
  Other: { key: "variableExpenses", name: "other", label: "Other spending" },
};

export const RECEIPT_CATEGORIES = [
  "Groceries",
  "Dining",
  "Subscriptions",
  "Utilities",
  "Transportation",
  "Healthcare",
  "Shopping",
  "Entertainment",
  "Fixed Expenses",
  "Other",
];

export const PAYMENT_MODES = ["UPI", "Credit Card", "Debit Card", "Net Banking", "Cash", "Auto Debit"];
