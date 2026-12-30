import { arrivalKg } from "../settlement";
import type { Db } from "./ledger";

// Call while holding the lot lock. Weighing replaces an estimate, never adds to it.
export async function committedKg(db: Db, lotId: string, scope: "open" | "received" | "listed", except?: string) {
  const rows = await db.mandiArrival.findMany({
    where: {
      lotId, status: scope === "open" ? { in: ["PENDING", "RECEIVED"] } : "RECEIVED",
      ...(scope === "listed" ? { auction: { isNot: null } } : {}),
      ...(except ? { id: { not: except } } : {}),
    },
    select: { estimatedKg: true, auction: { select: { settlement: { select: { actualGrams: true } } } } },
  });
  return rows.reduce((sum, row) => sum + Math.round(arrivalKg(row) * 1000), 0) / 1000;
}
