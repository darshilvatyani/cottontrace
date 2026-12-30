import { committedKg } from "./reservations";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { floorPrice, highestEligible } from "../auction";
import { marketDate } from "../mandi";
import type { Actor } from "./contracts";
import { invoke, require_, sha256, type Db } from "./ledger";

const id = z.string().min(1).max(80);
const note = z.string().trim().min(2).max(240);
const hundredths = z.union([z.string(), z.number()]).transform(String)
  .pipe(z.string().regex(/^\d{1,7}(\.\d{1,2})?$/))
  .transform(v => Math.round(Number(v) * 100));
const price = hundredths.pipe(z.number().positive());
const percent = hundredths.pipe(z.number().max(10000));
const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("rates"), mandiId: id, reference: note, msp: price, premium: price, tax: percent, validUntil: z.iso.date() }),
  z.object({ op: z.literal("appoint"), mandiId: id, email: z.string().trim().toLowerCase().pipe(z.email()), group: z.enum(["FARM", "MANDI", "DISTRICT"]) }),
  z.object({ op: z.literal("remove"), mandiId: id, userId: id }),
  z.object({ op: z.literal("list"), arrivalId: id, grade: z.enum(["PREMIUM", "STANDARD", "HOLD"]), moisture: percent,
    rateId: z.string().max(80).optional(), note: z.string().trim().max(240).default("") }),
  z.object({ op: z.literal("bid"), auctionId: id, price }),
  z.object({ op: z.literal("award"), auctionId: id, leaderId: id }),
  z.object({ op: z.enum(["pause", "resume", "withdraw", "comment"]), auctionId: id, note }),
]);

async function lockMarket(db: Db, mandiId: string) {
  // Licence reviews lock this same row. A revocation and an award cannot pass one another.
  await db.$queryRaw`SELECT id FROM "Organization" WHERE id = ${mandiId} FOR UPDATE`;
  const org = await db.organization.findFirst({ where: { id: mandiId, type: "MANDI", mandiApprovedAt: { not: null } } });
  require_(org, "Choose an approved mandi");
}

async function checkStock(db: Db, lotId: string, farmId: string) {
  await db.$queryRaw`SELECT id FROM "Lot" WHERE id = ${lotId} FOR UPDATE`;
  const lot = await db.lot.findFirst({ where: { id: lotId, type: "HARVEST_LOT", ownerId: farmId, status: "ACTIVE" } });
  const received = await committedKg(db, lotId, "received");
  require_(lot && lot.available + 1e-6 >= received, "Not enough available harvest");
}

export async function auctionCommand(actor: Actor, payload: unknown) {
  const input = command.parse(payload);
  const recordId = "auctionId" in input ? input.auctionId : "arrivalId" in input ? input.arrivalId : input.mandiId;
  const args = { recordId, userId: actor.userId, digest: sha256(JSON.stringify(input)) };
  const admin = actor.role === "ADMIN";
  return invoke<void>({ contract: "AuctionContract", fn: input.op, msp: actor.msp, intent: args }, async db => {
    if ("mandiId" in input) {
      require_(admin, "Only admins can change auction settings");
      const mandiId = input.mandiId;
      await lockMarket(db, mandiId);
      if (input.op === "rates") {
        require_(input.msp + input.premium <= 999999999, "Combined rate exceeds the bid limit");
        require_(input.validUntil >= marketDate(), "Choose a current or future expiry date");
        return { args, apply: async () => {
          await db.auctionRate.create({ data: {
            mandiId, reference: input.reference, mspPaise: input.msp, premiumPaise: input.premium,
            taxBps: input.tax, validUntil: new Date(input.validUntil),
          } });
        } };
      }
      if (input.op === "remove") {
        return { args, apply: async () => {
          await db.committeeSeat.deleteMany({ where: { mandiId, userId: input.userId } });
        } };
      }
      const member = await db.user.findUnique({ where: { email: input.email } });
      const expected = { MANDI: "MANDI", FARM: "FARMER", DISTRICT: "AUDITOR" }[input.group];
      require_(member?.organizationId && member.role === expected && (expected !== "MANDI" || member.organizationId === mandiId),
        "Select a member of this mandi, a farmer or a district auditor");
      return { args, apply: async () => {
        const key = { mandiId, userId: member.id };
        await db.committeeSeat.upsert({ where: { mandiId_userId: key }, create: { ...key, group: input.group }, update: { group: input.group } });
      } };
    }

    if (input.op === "list") {
      require_(actor.orgType === "MANDI", "Only the receiving mandi can do this");
      await lockMarket(db, actor.orgId);
      await db.$queryRaw`SELECT id FROM "MandiArrival" WHERE id = ${input.arrivalId} FOR UPDATE`;
      const row = await db.mandiArrival.findUnique({ where: { id: input.arrivalId }, include: { auction: true } });
      require_(row?.mandiId === actor.orgId, "Only the receiving mandi can do this");
      require_(row.status === "RECEIVED", "Arrival must be checked in");
      require_(!row.auction || row.auction.status === "HOLD", "This arrival is already listed");
      await checkStock(db, row.lotId, row.farmId);
      const hold = input.grade === "HOLD";
      if (hold) require_(input.note.length >= 2, "Explain the quality hold");
      const rate = await db.auctionRate.findFirst({ where: { mandiId: actor.orgId }, orderBy: { createdAt: "desc" } });
      if (!hold) require_(rate && input.rateId === rate.id && rate.validUntil >= new Date(marketDate()), "Ask the admin for a current rate and refresh");
      const data = {
        rateId: hold ? null : rate!.id, grade: input.grade, moistureBps: input.moisture,
        status: hold ? "HOLD" : "OPEN",
        notes: { create: { action: input.grade, author: actor.msp, text: input.note } },
      };
      return { args, apply: async () => {
        if (row.auction) await db.auction.update({ where: { id: row.auction.id }, data });
        else await db.auction.create({ data: { arrivalId: row.id, ...data } });
      } };
    }

    const { auctionId } = input;
    const ref = await db.auction.findUnique({ where: { id: auctionId }, select: { arrival: { select: { mandiId: true } } } });
    require_(ref, "Auction unavailable");
    const { mandiId } = ref.arrival;
    await lockMarket(db, mandiId);
    const auction = await db.auction.findUniqueOrThrow({
      where: { id: auctionId }, include: { arrival: true, rate: true, bids: { include: { licence: true } } },
    });
    const { arrival, rate, status } = auction;
    const officer = actor.orgType === "MANDI" && actor.orgId === mandiId;
    const seller = actor.orgType === "FARM" && actor.orgId === arrival.farmId;
    require_(arrival.status === "RECEIVED" && !auction.closedAt, "Auction already closed");
    if (input.op === "bid" || input.op === "award") {
      const today = marketDate();
      require_(status === "OPEN" && rate, "Bidding is not open");
      require_(rate.validUntil >= new Date(today), "Rate expired. Withdraw and register a new arrival");
      const best = highestEligible(auction.bids, today);
      const floor = floorPrice(rate, auction.grade);
      if (input.op === "bid") {
        const licence = await db.mandiLicence.findFirst({ where: {
          mandiId, applicantId: actor.orgId, kind: "TRADER", status: "VERIFIED", validUntil: { gte: new Date(today) },
        } });
        require_(licence && ["TRADER", "GIN"].includes(actor.orgType), "A verified trader licence for this mandi is required");
        require_(input.price >= floor, "Bid is below MSP or the quality floor");
        require_(!best || input.price > best.pricePaise, "Beat the highest eligible bid");
        const bidId = randomUUID();
        return { args: { ...args, bidId }, apply: async () => {
          await db.auctionBid.create({ data: { id: bidId, auctionId, licenceId: licence.id, pricePaise: input.price } });
        } };
      }
      require_(officer, "Only the receiving mandi can do this");
      require_(best && best.id === input.leaderId && best.pricePaise >= floor, "The leading bid changed. Refresh before awarding");
      await checkStock(db, arrival.lotId, arrival.farmId);
      return { args: { ...args, bidId: best.id }, apply: async (_, at) => {
        await db.auction.update({ where: { id: auctionId }, data: { status: "AWARDED", winningBidId: best.id, closedAt: at } });
      } };
    }
    const seat = actor.userId ? await db.committeeSeat.findUnique({
      where: { mandiId_userId: { mandiId, userId: actor.userId } }, include: { user: { select: { name: true } } },
    }) : null;
    if (input.op === "withdraw") {
      require_(seller || officer, "Only the seller or mandi can withdraw this listing");
    } else {
      require_(admin || seat, "Committee access required");
      if (input.op !== "comment") require_(status === (input.op === "pause" ? "OPEN" : "PAUSED"), "Auction status has changed");
    }
    const next = { pause: "PAUSED", resume: "OPEN", withdraw: "UNSOLD", comment: status }[input.op];
    return { args, apply: async (_, at) => {
      await db.auction.update({ where: { id: auctionId }, data: {
        status: next, closedAt: next === "UNSOLD" ? at : null,
        notes: { create: { action: input.op, author: seat ? seat.user.name + " · " + seat.group : actor.msp, text: input.note } },
      } });
      if (next === "UNSOLD") await db.mandiArrival.update({ where: { id: arrival.id }, data: { status: "CLOSED", closedAt: at } });
    } };
  });
}
