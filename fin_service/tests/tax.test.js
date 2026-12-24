import { describe, expect, it } from "vitest";
import { calculateNewRegimeTax } from "../src/utils/taxCalculator.js";

describe("new regime tax (FY 2025-26)", () => {
  it("is zero up to ₹12.75 lakh salary (₹12 lakh taxable)", () => {
    expect(calculateNewRegimeTax(1_275_000).totalTax).toBe(0);
  });
  it("applies marginal relief just above the rebate limit", () => {
    // ₹10,000 over the limit: tax capped at ₹10,000 plus 4% cess.
    expect(calculateNewRegimeTax(1_285_000).totalTax).toBe(10_400);
  });
  it("matches the slabs at ₹20 lakh salary", () => {
    // Taxable 19.25L: 20k + 40k + 60k + 65k = 1.85L, plus cess = 1,92,400.
    expect(calculateNewRegimeTax(2_000_000).totalTax).toBe(192_400);
  });
  it("handles bad input", () => {
    expect(calculateNewRegimeTax("abc").grossIncome).toBe(0);
  });
});
