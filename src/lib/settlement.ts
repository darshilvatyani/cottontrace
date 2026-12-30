export const DAY_MS = 24 * 60 * 60 * 1000;

// Reject finer-than-gram input instead of silently rounding it.
export function toGrams(value: string, unit: "KG" | "Q") {
  const decimals = unit === "Q" ? 5 : 3;
  if (!/^\d{1,7}(\.\d{1,5})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  if (fraction.length > decimals) return null;
  const grams = Number(whole + fraction.padEnd(decimals, "0"));
  return grams > 0 && grams <= 2147483647 ? grams : null;
}

export function arrivalKg(row: { estimatedKg: number; auction?: { settlement: { actualGrams: number } | null } | null }) {
  const grams = row.auction?.settlement?.actualGrams;
  return grams == null ? row.estimatedKg : grams / 1000;
}

export function isLate(row: { receivedAt: Date | null; dueAt: Date }, now = new Date()) {
  return (row.receivedAt ?? now).getTime() > row.dueAt.getTime();
}

export function rs(paise: bigint | number) {
  return (Number(paise) / 100).toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });
}

export function ist(at: Date, locale: string) {
  return at.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium",
  }) + " IST";
}
