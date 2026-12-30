import { committedKg } from "./reservations";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { licenceState, marketDate } from "../mandi";
import type { Actor } from "./contracts";
import { invoke, require_, sha256 } from "./ledger";

const id = z.string().min(1).max(80);
const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("approveMandi"), mandiId: id }),
  z.object({
    op: z.literal("apply"), mandiId: id, kind: z.enum(["TRADER", "PROCESSOR"]),
    number: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9./_-]{1,49}$/, "Enter a valid licence number"),
    validUntil: z.iso.date(),
  }),
  z.object({ op: z.literal("review"), id, decision: z.enum(["VERIFIED", "REJECTED", "REVOKED"]), reason: z.string().trim().max(200).default("") }),
  z.object({ op: z.literal("arrive"), mandiId: id, lotId: id, estimatedKg: z.coerce.number().positive().multipleOf(0.001), vehicle: z.string().trim().min(2).max(100) }),
  z.object({ op: z.literal("updateArrival"), id, status: z.enum(["RECEIVED", "CANCELLED", "CLOSED"]) }),
]);

export async function mandiCommand(actor: Actor, payload: unknown) {
  const input = command.parse(payload);
  const orgId = actor.orgId;
  const recordId = "id" in input ? input.id : input.op === "approveMandi" ? input.mandiId : randomUUID();
  // Only a digest goes on the shared ledger. Licence and vehicle details stay private.
  const args = { recordId, userId: actor.userId, digest: sha256(JSON.stringify(input)) };
  return invoke<void>({ contract: "MandiContract", fn: input.op, msp: actor.msp, intent: args }, async (db) => {
    const today = marketDate();
    if (input.op === "approveMandi") {
      require_(actor.role === "ADMIN", "Only a network administrator can approve a mandi");
      return { args, apply: async (_, at) => {
        const updated = await db.organization.updateMany({
          where: { id: input.mandiId, type: "MANDI", mandiApprovedAt: null },
          data: { mandiApprovedAt: at },
        });
        require_(updated.count === 1, "This mandi is not awaiting approval");
      } };
    }

    if (input.op === "apply" || input.op === "arrive") {
      const market = await db.organization.findFirst({ where: { id: input.mandiId, type: "MANDI", mandiApprovedAt: { not: null } } });
      require_(market, "Choose an approved mandi");
    }

    if (input.op === "apply" || input.op === "review") {
      // Serialize competing applications and decisions for this market.
      const mandiId = input.op === "apply" ? input.mandiId : orgId;
      await db.$queryRaw`SELECT id FROM "Organization" WHERE id = ${mandiId} FOR UPDATE`;
      const current = { mandiId, validUntil: { gte: new Date(today) } };
      if (input.op === "apply") {
        require_(actor.orgType === "GIN" || (actor.orgType === "TRADER" && input.kind === "TRADER"), "This licence type is not available to your organisation");
        require_(input.validUntil >= today, "The licence has expired");
        const existing = await db.mandiLicence.findFirst({ where: {
          ...current, kind: input.kind, applicantId: orgId, status: { in: ["PENDING", "VERIFIED"] },
        } });
        require_(!existing, "You already have a pending or verified licence of this type here");
        return { args, apply: async () => {
          await db.mandiLicence.create({ data: {
            id: recordId, mandiId, applicantId: orgId, kind: input.kind,
            number: input.number, validUntil: new Date(input.validUntil),
          } });
        } };
      }
      require_(actor.orgType === "MANDI", "Only the issuing mandi can review licences");
      const row = await db.mandiLicence.findFirst({ where: { id: input.id, mandiId, mandi: { mandiApprovedAt: { not: null } } } });
      const expected = input.decision === "REVOKED" ? "VERIFIED" : "PENDING";
      require_(row && licenceState(row, today) === expected, "This licence cannot be reviewed");
      if (input.decision === "VERIFIED") {
        const duplicate = await db.mandiLicence.findFirst({ where: { ...current, number: row.number, status: "VERIFIED" } });
        require_(!duplicate, "This licence number is already verified at this mandi");
      } else {
        require_(input.reason, "Give a reason for this decision");
      }
      return { args: { ...args, decision: input.decision }, apply: async (_, at) => {
        await db.mandiLicence.update({ where: { id: row.id }, data: {
          status: input.decision, reviewedAt: at, reason: input.decision === "VERIFIED" ? null : input.reason,
        } });
      } };
    }

    const arrival = input.op === "updateArrival" ? await db.mandiArrival.findUnique({ where: { id: input.id } }) : null;
    const lotId = input.op === "arrive" ? input.lotId : arrival?.lotId;
    require_(lotId, "Unknown arrival");
    if (input.op === "arrive" || input.status === "RECEIVED") {
      const farmId = arrival?.farmId ?? orgId;
      await db.$queryRaw`SELECT id FROM "Lot" WHERE id = ${lotId} FOR UPDATE`;
      const lot = await db.lot.findFirst({ where: { id: lotId, ownerId: farmId, type: "HARVEST_LOT", status: "ACTIVE" } });
      require_(lot && lot.available > 0, "Harvest is no longer available");
      const total = await committedKg(db, lotId, "open") + (input.op === "arrive" ? input.estimatedKg : 0);
      require_(total <= lot.available + 1e-6, "Open arrivals exceed the available harvest weight");
    }
    if (input.op === "arrive") {
      require_(actor.orgType === "FARM", "Only farms can register arrivals");
      return { args, apply: async () => {
        await db.mandiArrival.create({ data: {
          id: recordId, farmId: orgId, lotId, mandiId: input.mandiId, vehicle: input.vehicle, estimatedKg: input.estimatedKg,
        } });
      } };
    }
    if (input.status === "CLOSED") {
      await db.$queryRaw`SELECT id FROM "MandiArrival" WHERE id = ${input.id} FOR UPDATE`;
      require_(!await db.auction.findUnique({ where: { arrivalId: input.id } }), "This arrival is linked to an auction");
    }
    const cancel = input.status === "CANCELLED";
    require_(arrival && (cancel ? actor.orgType === "FARM" && arrival.farmId === orgId
      : actor.orgType === "MANDI" && arrival.mandiId === orgId), "You cannot update this arrival");
    return { args: { ...args, status: input.status }, apply: async (_, at) => {
      const updated = await db.mandiArrival.updateMany({
        where: { id: input.id, status: input.status === "CLOSED" ? "RECEIVED" : "PENDING" },
        data: { status: input.status, ...(input.status === "RECEIVED" ? { receivedAt: at } : { closedAt: at }) },
      });
      require_(updated.count === 1, "This arrival has already changed");
    } };
  });
}
