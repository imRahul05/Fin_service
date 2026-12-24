import { runAiTask, AiRequestError } from "../config/ai.config.js";
import {
  getAiCache,
  setAiCache,
  computeFinancialDataHash,
  computeScenarioHash,
  computeSpendingHash,
  computeBackwardHash,
  computeQuestionHash,
} from "../utils/aiCache.js";

export { AiRequestError };

const sum = (obj) =>
  obj && typeof obj === "object"
    ? Object.values(obj).reduce((total, value) => total + (Number.parseFloat(value) || 0), 0)
    : Number.parseFloat(obj) || 0;

/** Turns a stored finances object into the totals the server expects. */
export function toProfile(finances = {}) {
  return {
    income: sum(finances?.income),
    fixedExpenses: sum(finances?.fixedExpenses),
    variableExpenses: sum(finances?.variableExpenses),
    investments: finances?.investments || {},
    loans: finances?.loans || {},
  };
}

/**
 * Shared cached runner. Results are cached in the browser per user and per
 * input hash, so repeat views do not spend quota. Failures throw
 * AiRequestError with a message that is safe to show. `onText` receives the
 * answer so far while it is being written.
 */
async function cached({ userId = "guest", forceRefresh = false, onText, category, hash, task, input }) {
  if (!forceRefresh) {
    const hit = getAiCache(userId, category, hash);
    if (hit) return hit;
  }
  const { text } = await runAiTask(task, input, { onText });
  if (text) {
    setAiCache(userId, category, hash, text, { category, generatedAt: new Date().toISOString() });
  }
  return text || "";
}

/**
 * Personalised advice for a profile.
 * @param {{income:number, fixedExpenses:number, variableExpenses:number, investments?:object, loans?:object, goals?:string}} financialData
 */
export function getFinancialAdvice(financialData, options = {}) {
  return cached({
    ...options,
    category: "personal_advice",
    hash: computeFinancialDataHash(financialData),
    task: "advice",
    input: {
      income: Number(financialData?.income) || 0,
      fixedExpenses: Number(financialData?.fixedExpenses) || 0,
      variableExpenses: Number(financialData?.variableExpenses) || 0,
      investments: financialData?.investments,
      loans: financialData?.loans,
      goals: financialData?.goals ? String(financialData.goals).slice(0, 1000) : undefined,
    },
  });
}

/** "What if" projection. */
export function simulateScenario(currentData, scenarioParams, options = {}) {
  return cached({
    ...options,
    category: "scenario",
    hash: computeScenarioHash(currentData, scenarioParams),
    task: "scenario",
    input: { current: currentData, scenario: scenarioParams },
  });
}

/** Spending pattern review over a list of transactions (latest 500). */
export function analyzeSpendingBehavior(transactions = [], options = {}) {
  const { timeRange = "" } = options;
  return cached({
    ...options,
    category: "spending",
    hash: computeSpendingHash(transactions, timeRange),
    task: "spending",
    input: { transactions: transactions.slice(0, 500), timeRange: timeRange || undefined },
  });
}

/** Retrospective review of past decisions. */
export function getBackwardAnalysis(historicalDecisions, options = {}) {
  return cached({
    ...options,
    category: "backward_analysis",
    hash: computeBackwardHash(historicalDecisions),
    task: "backward",
    input: { decisions: historicalDecisions },
  });
}

/** Free-form question with the user's profile as context. */
export function askFinancialQuestion(question, finances = {}, options = {}) {
  return cached({
    ...options,
    category: "custom_question",
    hash: computeQuestionHash(question, finances),
    task: "question",
    input: { question: String(question || "").slice(0, 2000), profile: toProfile(finances) },
  });
}

/**
 * Reads a receipt or UPI screenshot. The server checks and normalises the
 * result, so the returned object always has the expected fields.
 */
export async function parseReceiptOrUpiImage(base64Data, mimeType = "image/jpeg") {
  const { receipt } = await runAiTask("receipt", { image: { data: base64Data, mimeType } });
  return receipt;
}

/** Explains an old versus new regime comparison computed in the browser. */
export async function getTaxOptimizationAdvice(_financialData, taxComparison, { onText } = {}) {
  const { text } = await runAiTask("tax", {
    grossIncome: taxComparison.grossIncome,
    recommendedRegime: String(taxComparison.recommendedRegime || "Either"),
    savings: taxComparison.savings,
    oldRegime: {
      totalDeductions: taxComparison.oldRegime.totalDeductions,
      totalTax: taxComparison.oldRegime.totalTax,
      deductions: taxComparison.oldRegime.deductions,
    },
    newRegime: {
      standardDeduction: taxComparison.newRegime.standardDeduction,
      totalTax: taxComparison.newRegime.totalTax,
    },
  }, { onText });
  return text || "";
}
