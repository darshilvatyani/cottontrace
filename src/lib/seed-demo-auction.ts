import { prisma } from "./prisma";
import { auctionCommand } from "./chain/auction";
import { mandiCommand } from "./chain/mandi";
import { createLot, type Actor } from "./chain/contracts";
import { marketDate } from "./mandi";

// Keep demonstration stock separate. Never relist a withdrawn or awarded example.
export async function addDemoAuction(example: "open" | "weigh" = "open") {
  const farm = await prisma.organization.findUnique({ where: { code: "FARM-A" } });
  const market = await prisma.organization.findUnique({ where: { code: "DEMO-MANDI" } });
  if (farm?.mspId !== "ShivamFarmMSP" || market?.mspId !== "DemoBadnawarMandiMSP" || !market.mandiApprovedAt) return;
  const mandiId = market.id;
  const rate = await prisma.auctionRate.findFirst({ where: { mandiId }, orderBy: { createdAt: "desc" } });
  if (!rate?.reference.startsWith("DEMO ONLY") || rate.validUntil < new Date(marketDate())) return;
  const farmer: Actor = { orgId: farm.id, msp: farm.mspId, role: "FARMER", orgType: "FARM" };
  const officer: Actor = { orgId: mandiId, msp: market.mspId, role: "MANDI", orgType: "MANDI" };
  const forWeighing = example === "weigh";
  const demoBuyer = forWeighing ? await prisma.organization.findFirst({ where: {
    code: "DEMO-TRADE", mspId: "DemoMalwaTraderMSP",
    applications: { some: { mandiId, status: "VERIFIED", kind: "TRADER", validUntil: { gte: new Date(marketDate()) } } },
  } }) : null;
  if (forWeighing && (!demoBuyer || rate.reference !== "DEMO ONLY · उदाहरण" || rate.mspPaise + rate.premiumPaise > 750000)) return;
  const name = forWeighing ? "Demo · Badnawar weighing" : "Demo · Badnawar auction cotton";
  const stock = { creatorId: farm.id, name };
  // Split deliveries inherit both the farm and the name. Only the original harvest has seed inputs.
  let harvest = await prisma.lot.findFirst({ where: {
    ...stock, type: "HARVEST_LOT", parents: { some: { parent: { type: "SEED_LOT" } } },
  } });
  if (!harvest) {
    const seed = await prisma.lot.findFirst({ where: { ...stock, type: "SEED_LOT" } }) ??
      (await createLot(farmer, { type: "SEED_LOT", name, quantity: 1, attributes: { variety: "Demo cotton" }, inputs: [] })).result;
    harvest = (await createLot(farmer, {
      type: "HARVEST_LOT", name, quantity: 200, inputs: [{ lotId: seed.id, quantity: 1 }],
      attributes: { harvestDate: marketDate(), moisture: 8.5 },
    })).result;
  }
  const key = { lotId: harvest.id, mandiId, vehicle: forWeighing ? "Demo cart · 02" : "Demo cart · 01" };
  const findVisit = () => prisma.mandiArrival.findFirst({ where: key, include: { auction: true } });
  let visit = await findVisit();
  if (!visit) {
    if (harvest.ownerId !== farm.id || harvest.status !== "ACTIVE" || harvest.available < 100) return;
    await mandiCommand(farmer, { op: "arrive", ...key, estimatedKg: 100 });
    visit = await findVisit();
  }
  if (!visit || visit.auction || !["PENDING", "RECEIVED"].includes(visit.status)) return;
  if (visit.status === "PENDING") await mandiCommand(officer, { op: "updateArrival", id: visit.id, status: "RECEIVED" });
  await auctionCommand(officer, {
    op: "list", arrivalId: visit.id, grade: "PREMIUM", rateId: rate.id, moisture: "8.5", note: "Demo cotton · उदाहरण",
  });
  if (demoBuyer) {
    const trader: Actor = { orgId: demoBuyer.id, msp: demoBuyer.mspId, role: "TRADER", orgType: "TRADER" };
    const auction = await prisma.auction.findUniqueOrThrow({ where: { arrivalId: visit.id } });
    await auctionCommand(trader, { op: "bid", auctionId: auction.id, price: "7500" });
    const bid = await prisma.auctionBid.findFirstOrThrow({ where: { auctionId: auction.id, licence: { applicantId: trader.orgId } } });
    await auctionCommand(officer, { op: "award", auctionId: auction.id, leaderId: bid.id });
  }
  return harvest.code;
}
