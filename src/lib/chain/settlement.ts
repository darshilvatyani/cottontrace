import { preparePurchase } from "./stock";
import { z } from "zod";
import { auctionEstimate } from "../auction";
import { DAY_MS, isLate, toGrams } from "../settlement";
import type { Actor } from "./contracts";
import { invoke, require_, sha256 } from "./ledger";
import { committedKg } from "./reservations";

const id = z.string().min(1).max(80);
const reason = z.string().trim().min(2).max(200);
const rupees = z.string().trim().regex(/^\d{1,11}(\.\d{1,2})?$/).transform(value => {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
});
const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("policy"), mandiId: id, limit: rupees, policyRef: reason }),
  z.object({ op: z.literal("weigh"), auctionId: id, weight: z.string().trim(), unit: z.enum(["KG", "Q"]) }),
  z.object({ op: z.literal("report"), auctionId: id, method: z.enum(["CASH", "BANK", "RTGS"]),
    bankRef: z.string().trim().toUpperCase().max(80).default(""), previous: z.string().max(80).default("") }),
  z.object({ op: z.literal("confirm"), auctionId: id, paymentId: id,
    credited: z.union([z.literal(""), z.iso.datetime({ local: true, precision: -1 })]).default("") }),
  z.object({ op: z.literal("dispute"), auctionId: id, paymentId: id, reason }),
  z.object({ op: z.literal("penalty"), auctionId: id, amount: rupees, reason }),
]);

export async function settlementCommand(actor: Actor, payload: unknown) {
  const input = command.parse(payload);
  const recordId = input.op === "policy" ? input.mandiId : input.auctionId;
  // Keep payment references, disputes and receipt details off the shared ledger.
  const digest = sha256(JSON.stringify(input, (_, v) => typeof v === "bigint" ? String(v) : v));
  const args = { recordId, userId: actor.userId, digest };
  return invoke<void>({ contract: "SettlementContract", fn: input.op, msp: actor.msp, intent: args }, async db => {
    if (input.op === "policy") {
      require_(actor.role === "ADMIN", "Only admins can set cash limits");
      const market = await db.organization.findFirst({ where: { id: input.mandiId, type: "MANDI", mandiApprovedAt: { not: null } } });
      require_(market, "Choose an approved mandi");
      const data = { limitPaise: input.limit, reference: input.policyRef };
      return { args, apply: async () => {
        await db.cashPolicy.upsert({ where: { mandiId: market.id }, create: { mandiId: market.id, ...data }, update: data });
      } };
    }

    const { auctionId } = input;
    await db.$queryRaw`SELECT id FROM "Auction" WHERE id = ${auctionId} FOR UPDATE`;
    const row = await db.auction.findUnique({
      where: { id: auctionId },
      include: {
        rate: true, arrival: true, winningBid: { include: { licence: true } },
        settlement: { include: { payments: { orderBy: { recordedAt: "desc" }, take: 1 } } },
      },
    });
    require_(row?.status === "AWARDED" && row.winningBid && row.rate && (row.arrival.status === "RECEIVED" || (row.arrival.status === "CLOSED" && row.settlement?.stockLotId)), "No active award for this settlement");
    const { arrival, winningBid, rate, settlement } = row;
    const buyer = actor.orgId === winningBid.licence.applicantId && ["TRADER", "GIN"].includes(actor.orgType);
    const seller = actor.orgId === arrival.farmId && actor.orgType === "FARM";
    const officer = actor.orgId === arrival.mandiId && actor.orgType === "MANDI";
    if (input.op === "weigh") {
      require_(buyer, "Only the winning trader can record the weight");
      require_(!settlement, "This award has already been weighed");
      const grams = toGrams(input.weight, input.unit);
      require_(grams, "Enter a positive weight accurate to one gram");
      await db.$queryRaw`SELECT id FROM "Lot" WHERE id = ${arrival.lotId} FOR UPDATE`;
      const lot = await db.lot.findUnique({ where: { id: arrival.lotId } });
      const reserved = await committedKg(db, arrival.lotId, "open", arrival.id);
      require_(lot?.ownerId === arrival.farmId && lot.status === "ACTIVE" && grams <= Math.round((lot.available - reserved) * 1000),
        "Actual weight exceeds harvest remaining after other arrivals");
      const totals = auctionEstimate(grams / 1000, winningBid.pricePaise, rate.taxBps);
      require_(totals.farmer > 0, "Purchase must be at least one paisa");
      const policy = await db.cashPolicy.findUnique({ where: { mandiId: arrival.mandiId } });
      return { args, apply: async (weighHash, at) => {
        await db.settlement.create({ data: {
          auctionId, actualGrams: grams, farmerPaise: BigInt(totals.farmer), taxPaise: BigInt(totals.tax),
          cashLimitPaise: policy?.limitPaise ?? BigInt(0), cashReference: policy?.reference,
          weighedAt: at, dueAt: new Date(at.getTime() + DAY_MS), weighHash,
        } });
      } };
    }

    require_(settlement, "Weigh the harvest first");
    if (input.op === "penalty") {
      require_(officer, "Only this mandi can review a late payment");
      require_(settlement.receivedAt && isLate(settlement) && !settlement.assessedAt, "Only unreviewed late receipts can be assessed");
      return { args, apply: async (_, at) => {
        await db.settlement.update({ where: { auctionId }, data: { penaltyPaise: input.amount, penaltyReason: input.reason, assessedAt: at } });
      } };
    }

    require_(!settlement.receivedAt, "Payment is already confirmed");
    const last = settlement.payments[0];
    if (input.op === "report") {
      require_(buyer, "Only the winning trader can report payment");
      require_((last?.id ?? "") === input.previous && (!last || last.status === "DISPUTED"), "Payment record changed. Refresh and check the latest entry");
      const cash = input.method === "CASH";
      if (cash) require_(settlement.farmerPaise <= settlement.cashLimitPaise, "Cash exceeds the purchase limit. Use a bank transfer");
      else require_(/^[A-Z0-9][A-Z0-9/_.-]{2,79}$/.test(input.bankRef), "Enter a valid transfer reference");
      const bankKey = cash ? null : sha256(actor.orgId + ":" + input.bankRef);
      if (bankKey) require_(!await db.paymentEntry.findUnique({ where: { bankKey } }), "This transfer reference has already been recorded");
      return { args, apply: async (txHash, at) => {
        await db.paymentEntry.create({ data: {
          auctionId, method: input.method, amountPaise: settlement.farmerPaise, recordedAt: at,
          reference: cash ? null : input.bankRef, bankKey, txHash,
        } });
      } };
    }

    require_(seller, "Only the selling farmer can confirm or dispute payment");
    require_(last?.id === input.paymentId && last.status === "REPORTED", "Payment record changed. Refresh and check the latest entry");
    const purchase = input.op === "confirm" ? await preparePurchase(db, auctionId) : null;
    return { args: { ...args, ...purchase?.args }, lotCode: purchase?.lotCode, apply: async (reviewHash, at) => {
      if (input.op === "confirm") {
        // The farmer may confirm later than the actual credit. Inputs are IST, minute precision.
        let receivedAt = at;
        if (input.credited) {
          const time = new Date(input.credited + ":00+05:30").getTime();
          require_(time <= at.getTime() && time + 60000 > settlement.weighedAt.getTime(), "Receipt time must be between weighing and now");
          receivedAt = new Date(Math.max(time, settlement.weighedAt.getTime()));
        }
        await db.settlement.update({ where: { auctionId }, data: { receivedAt } });
        await purchase!.apply(reviewHash, at);
      }
      await db.paymentEntry.update({ where: { id: last.id }, data: {
        status: input.op === "confirm" ? "CONFIRMED" : "DISPUTED",
        reason: input.op === "dispute" ? input.reason : null, reviewedAt: at, reviewHash,
      } });
    } };
  });
}
