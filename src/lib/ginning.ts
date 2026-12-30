import { DAY_MS } from "./settlement";

export const grades = ["A", "B", "C", "D"] as const;
export const storageTypes = ["LINT", "COTTONSEED", "BALE"];
export const storageOrgs = ["GIN", "TRADER", "SPINNING_MILL"];

export function stockAge(since: Date, now: Date) {
  return Math.max(0, Math.floor((+now - +since) / DAY_MS));
}

export function yieldSummary(raw: number, lint: number, seed: number) {
  const lintPct = raw ? 100 * lint / raw : 0;
  const seedPct = raw ? 100 * seed / raw : 0;
  return { lintPct, seedPct, waste: raw - lint - seed,
    unusual: lintPct < 30 || lintPct > 35 || seedPct < 60 || seedPct > 70 };
}

export function typicalBale(grams: number) {
  return grams >= 150000 && grams <= 175000;
}
