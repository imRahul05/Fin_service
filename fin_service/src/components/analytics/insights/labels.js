const ACRONYMS = new Set(["fd", "ppf", "epf", "nps", "emi", "sip", "elss", "upi"]);

/** "mutual_funds" -> "Mutual funds", "ppf" -> "PPF". */
export function prettyLabel(key = "") {
  const words = String(key)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w.toLowerCase()));
  if (!words.length) return "Other";
  const [first, ...rest] = words;
  return [first.charAt(0).toUpperCase() + first.slice(1), ...rest].join(" ");
}

/** Share of a whole as a whole-number percentage, safe for zero totals. */
export function share(part, whole) {
  return whole > 0 ? (part / whole) * 100 : 0;
}

export function formatPercent(value, digits = 0) {
  const num = Number(value);
  return `${Number.isFinite(num) ? num.toFixed(digits) : "0"}%`;
}

export function formatShortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
