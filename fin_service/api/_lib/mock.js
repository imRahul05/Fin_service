/**
 * Canned answers for local development (AI_MOCK=true). They let the whole UI
 * be exercised without a Gemini key. Never used when VERCEL_ENV=production.
 */
const advice = `## Financial Summary
You save **₹84,000 a month (44%)**, well above the 20% guide. Your emergency fund covers about **4.8 months** of spending.

## Key Insights
- Fixed costs are **₹68,000**, mostly rent and the home loan EMI.
- Investments of **₹32.7 lakh** lean 70% to equity, which suits a 15+ year horizon.
- Three streaming subscriptions overlap and cost **₹1,450 a month** together.

## Risks
- Only one income source; a job gap would draw down savings quickly.
- Health cover of ₹5 lakh is low for a family in a metro.

## Recommendations
1. Grow the emergency fund to **6 months (₹6.4 lakh)** in a liquid fund.
2. Raise health cover with a ₹20 lakh super top-up (about ₹4,000 a year).
3. Move ₹25,000 a month of surplus into a Nifty 50 index SIP.

## Action Plan
- **This month:** cancel two overlapping subscriptions and set up the SIP.
- **This quarter:** buy the top-up policy and finish the emergency fund.
- **Before 31 Jan:** submit 80C and 80D proofs to your employer.`;

const scenario = `## Projection
| | Year 1 | Year 5 | Year 10 |
|---|---|---|---|
| Savings | ₹10.1L | ₹58.4L | ₹1.42Cr |
| Net worth | ₹42.8L | ₹1.06Cr | ₹2.31Cr |
| Debt-to-income | 24% | 12% | 0% |

## Pros
- Net worth roughly doubles every 5 years at a 10% blended return.

## Cons
- Lower liquidity for the first two years.

> Keep 6 months of expenses liquid before increasing equity exposure.`;

const generic = `## Answer
Based on your profile, you can afford this while keeping **₹84,000 a month** of savings.

- Keep the emergency fund at 6 months first.
- Prefer the new tax regime unless your deductions exceed **₹3.75 lakh**.

> This is general guidance, not regulated financial advice.`;

const receipt = JSON.stringify({
  merchant: "Blinkit",
  amount: 1248,
  category: "Groceries",
  date: "2026-12-21",
  paymentMode: "UPI",
  description: "Weekly groceries",
  confidence: "High",
});

const BY_TASK = { advice, scenario, spending: generic, backward: generic, question: generic, tax: generic, receipt };

export async function mockResponse(task) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return BY_TASK[task] ?? generic;
}
