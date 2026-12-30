import type { Lot } from "@/generated/prisma/client";
import { marketDate } from "../mandi";
import { invoke, require_, type Db } from "./ledger";
import { committedKg } from "./reservations";

// Caller holds the source lot lock through commit. A child always keeps its farm identity.
export async function splitCodeFor(db: Db, lot: Lot) {
  let n = (await db.lotLink.count({ where: { parentId: lot.id } })) + 1;
  while (await db.lot.findUnique({ where: { code: `${lot.code}-S${n}` } })) n++;
  return `${lot.code}-S${n}`;
}

export async function splitLot(db: Db, lot: Lot, code: string, ownerId: string, quantity: number, txHash: string, at: Date) {
  const child = await db.lot.create({ data: {
    code, ownerId, quantity, available: quantity, txHash, createdAt: at,
    type: lot.type, name: lot.name, unit: lot.unit, attributes: lot.attributes,
    season: lot.season, fieldId: lot.fieldId, certified: lot.certified,
    creatorId: lot.creatorId, createdById: lot.createdById,
  } });
  await db.lotLink.create({ data: { parentId: lot.id, childId: child.id, quantity, createdAt: at } });
  await db.traceEvent.create({ data: {
    lotId: lot.id, type: "SPLIT", title: `Split ${quantity} ${lot.unit} into ${code}`,
    data: JSON.stringify({ child: code }), orgId: lot.ownerId, txHash, occurredAt: at,
  } });
  return child;
}

export const purchaseMarket = { select: { auction: { select: { arrival: { select: { mandiId: true } } } } } } as const;

export async function requireProcessor(db: Db, mandiId: string, applicantId: string) {
  // Licence decisions also lock the issuing mandi.
  await db.$queryRaw`SELECT id FROM "Organization" WHERE id = ${mandiId} FOR UPDATE`;
  const licence = await db.mandiLicence.findFirst({ where: {
    mandiId, applicantId, kind: "PROCESSOR", status: "VERIFIED", validUntil: { gte: new Date(marketDate()) },
    applicant: { type: "GIN" }, mandi: { mandiApprovedAt: { not: null } },
  } });
  require_(licence, "A current processor licence from this mandi is required");
}

// Caller has locked the auction. One separate lot per award keeps split purchases traceable,
// even when the farmer sells the whole harvest or the same trader wins several times.
export async function preparePurchase(db: Db, auctionId: string) {
  const sale = await db.auction.findUniqueOrThrow({ where: { id: auctionId }, include: {
    arrival: { include: { farm: true, mandi: true } }, settlement: true,
    winningBid: { include: { licence: { include: { applicant: true } } } },
  } });
  const { arrival, settlement, winningBid } = sale;
  require_(sale.status === "AWARDED" && winningBid && settlement && !settlement.stockLotId &&
    arrival.status === "RECEIVED", "Purchase is not awaiting stock transfer");
  const buyer = winningBid.licence.applicant;
  await db.$queryRaw`SELECT id FROM "Lot" WHERE id = ${arrival.lotId} FOR UPDATE`;
  const source = await db.lot.findUniqueOrThrow({ where: { id: arrival.lotId } });
  const remaining = Math.round(source.available * 1000) - settlement.actualGrams;
  const otherSales = await committedKg(db, source.id, "listed", arrival.id);
  require_(source.ownerId === arrival.farmId && source.type === "HARVEST_LOT" && source.status === "ACTIVE" &&
    remaining >= Math.round(otherSales * 1000), "Insufficient farm stock for this purchase");
  const code = await splitCodeFor(db, source);
  const quantity = settlement.actualGrams / 1000;
  const args = { code, type: source.type, quantity, source: source.code, from: arrival.farm.mspId,
    to: buyer.mspId, mandi: arrival.mandi.mspId, recordId: auctionId };
  return { args, lotCode: code, apply: async (txHash: string, at: Date) => {
    const stock = await splitLot(db, source, code, buyer.id, quantity, txHash, at);
    await db.lot.update({ where: { id: source.id }, data: { available: remaining / 1000, status: remaining ? "ACTIVE" : "CONSUMED" } });
    await db.mandiArrival.update({ where: { id: arrival.id }, data: { status: "CLOSED", closedAt: at } });
    await db.settlement.update({ where: { auctionId }, data: { stockLotId: stock.id } });
    await db.transfer.create({ data: {
      lotId: source.id, resultLotId: stock.id, fromOrgId: arrival.farmId, toOrgId: buyer.id,
      quantity, status: "ACCEPTED", txHash, createdAt: at, respondedAt: at,
    } });
    await db.traceEvent.create({ data: {
      lotId: stock.id, type: "TRANSFER_RECEIVED", orgId: buyer.id, txHash, occurredAt: at,
      title: `${buyer.name} bought ${quantity} kg from ${arrival.farm.name} at ${arrival.mandi.name}`,
      data: JSON.stringify({ source: source.code, mandi: arrival.mandi.name, quantity }),
    } });
  } };
}

// Upgrade earlier confirmations without replaying payment, changing the credit time or
// impersonating the farmer. Never exposed as a web action.
export async function postEarlierPurchase(auctionId: string) {
  return invoke({ contract: "InventoryContract", fn: "postEarlierPurchase", msp: "CottonTraceMigration",
    intent: { auctionId } }, async db => {
    await db.$queryRaw`SELECT id FROM "Auction" WHERE id = ${auctionId} FOR UPDATE`;
    const payment = await db.paymentEntry.findFirst({ where: { auctionId, status: "CONFIRMED",
      settlement: { receivedAt: { not: null }, stockLotId: null } } });
    require_(payment, "No confirmed payment awaiting stock transfer");
    return preparePurchase(db, auctionId);
  });
}
