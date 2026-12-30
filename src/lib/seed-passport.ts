import { randomUUID } from "node:crypto";
import { prisma } from "./prisma";
import { PLACES } from "./places";
import { ORG_TYPES, type OrgType, type LotType } from "./domain";
import { marketDate } from "./mandi";
import { type Actor, createLot, publishPassport, transferLot, respondTransfer } from "./chain/contracts";
import { auctionCommand } from "./chain/auction";
import { mandiCommand } from "./chain/mandi";
import { settlementCommand } from "./chain/settlement";
import { ginningCommand } from "./chain/ginning";
import { workCommand } from "./chain/work";

// Fictional partners keep this completed example out of the practice accounts' auctions and balances.
export async function addPassportDemo() {
  const publicId = "MP-COTTON-001";
  if (await prisma.passport.findUnique({ where: { publicId } })) return;
  if (await prisma.organization.findFirst({ where: { code: { startsWith: "P7-" } } })) return;
  const daysAgo = (days: number) => new Date(Date.now() - days * 86400000);
  async function partner(type: OrgType, name: string, town = "indore"): Promise<Actor> {
    const place = PLACES.find(p => p.key === town)!;
    const org = await prisma.organization.create({ data: {
      name: "Demo · " + name, type, code: "P7-" + type, mspId: "DemoMP" + type + "MSP",
      city: place.city, state: place.state, lat: place.lat, lng: place.lng,
      mandiApprovedAt: type === "MANDI" ? new Date() : null,
    } });
    return { orgId: org.id, role: ORG_TYPES[type].role, msp: org.mspId, orgType: type };
  }
  const farmer = await partner("FARM", "Malwa Farm", "badnawar");
  const mandi = await partner("MANDI", "Cotton Market", "badnawar");
  const trader = await partner("TRADER", "Narmada Trading", "badnawar");
  const gin = await partner("GIN", "Malwa Ginning");
  const spin = await partner("SPINNING_MILL", "Indore Spinners");
  const weave = await partner("WEAVING_UNIT", "Central Knits");
  const dye = await partner("DYEING_UNIT", "Indore Colours");
  const factory = await partner("GARMENT_FACTORY", "Malwa Apparel");
  const existing = await prisma.organization.findFirst({ where: { code: "BRAND-A", mspId: "KapasBrandMSP", type: "BRAND" } });
  const brand: Actor = existing ? { orgId: existing.id, msp: existing.mspId, orgType: "BRAND", role: "BRAND" } : await partner("BRAND", "Cotton Studio");
  const mandiId = mandi.orgId;
  const validUntil = daysAgo(-365);
  const rate = await prisma.auctionRate.create({ data: { mandiId, mspPaise: 700000, premiumPaise: 25000,
    taxBps: 150, validUntil, reference: "DEMO ONLY · MP passport" } });
  for (const [applicantId, kind] of [[gin.orgId, "PROCESSOR"], [trader.orgId, "TRADER"]]) {
    await prisma.mandiLicence.create({ data: { mandiId, applicantId, kind, number: "P7-" + kind,
      status: "VERIFIED", validUntil, reviewedAt: new Date() } });
  }
  const account = async (actor: Actor, passportName: string | null) => {
    const id = randomUUID();
    await prisma.user.create({ data: { id, name: "Fictional " + actor.role, role: actor.role, organizationId: actor.orgId,
      email: id + "@example.invalid", passportName } });
    return { ...actor, userId: id };
  };
  const farm = await account(farmer, "Asha");
  const seed = (await createLot(farm, { type: "SEED_LOT", name: "Demo · MP cotton", quantity: 5, inputs: [],
    attributes: { variety: "Bt cotton" } }, { at: daysAgo(142) })).result;
  const profile = (await workCommand(farm, { op: "register", name: "Private picker", job: "Picking", lots: [seed.id] })).result;
  const record = (days: number, task: string, data = {}) => workCommand(farm, {
    op: "record", task, lotId: seed.id, day: marketDate(daysAgo(days)), ...data,
  });
  await record(141, "PLOUGHING", { method: "Tractor" });
  await record(140, "SOWING", { method: "Dry-sown" });
  await record(133, "GERMINATION", { amount: "93", unit: "%" });
  await record(112, "WEEDING", { method: "Manual" });
  await record(50, "FLOWERING");
  await record(12, "BOLL_OPENING");
  await record(2, "PICKING", { workerId: profile.id, method: "Hand-picked", amount: "500", unit: "kg", note: "Private field note" });
  const lot = async (actor: Actor, type: LotType, input: { id: string; quantity: number }, quantity: number, attributes: Record<string, unknown>) =>
    (await createLot(actor, { name: "Demo · MP cotton", type, quantity, attributes, inputs: [{ lotId: input.id, quantity: input.quantity }] })).result;
  async function ship(from: Actor, to: Actor, input: { id: string; quantity: number }, resalePaise?: number) {
    const transfer = (await transferLot(from, { lotId: input.id, toOrgId: to.orgId, quantity: input.quantity, resalePaise })).result;
    const result = (await respondTransfer(to, { transferId: transfer.id, action: "ACCEPT" })).result;
    return { id: result.lotId, quantity: input.quantity };
  }
  const harvest = await lot(farm, "HARVEST_LOT", seed, 500, { harvestDate: marketDate(daysAgo(2)), picking: "Hand-picked" });
  await mandiCommand(farm, { op: "arrive", lotId: harvest.id, mandiId, estimatedKg: 500, vehicle: "Demo cart P7" });
  const arrival = await prisma.mandiArrival.findFirstOrThrow({ where: { lotId: harvest.id } });
  await mandiCommand(mandi, { op: "updateArrival", id: arrival.id, status: "RECEIVED" });
  await auctionCommand(mandi, { op: "list", arrivalId: arrival.id, rateId: rate.id, grade: "STANDARD", moisture: "8" });
  const { id: auctionId } = await prisma.auction.findUniqueOrThrow({ where: { arrivalId: arrival.id } });
  await auctionCommand(trader, { op: "bid", auctionId, price: "7500" });
  const bid = await prisma.auctionBid.findFirstOrThrow({ where: { auctionId } });
  await auctionCommand(mandi, { op: "award", auctionId, leaderId: bid.id });
  await settlementCommand(trader, { op: "weigh", auctionId, unit: "KG", weight: "500" });
  await settlementCommand(trader, { op: "report", auctionId, method: "RTGS", bankRef: "P7-DEMO-ONLY" });
  const payment = await prisma.paymentEntry.findFirstOrThrow({ where: { auctionId } });
  await settlementCommand(farm, { op: "confirm", auctionId, paymentId: payment.id });
  const purchase = await prisma.settlement.findUniqueOrThrow({ where: { auctionId } });
  const delivery = await ship(trader, gin, { id: purchase.stockLotId!, quantity: 500 }, 800000);
  const ginner = await account(gin, "Dev");
  await workCommand(ginner, { op: "record", day: marketDate(), lotId: delivery.id, task: "GIN_WORK" });
  const output = async (payload: unknown) => {
    const { codes } = (await ginningCommand(ginner, payload)).result;
    return prisma.lot.findUniqueOrThrow({ where: { code: codes[0] } });
  };
  const lint = await output({ op: "gin", lotId: delivery.id, available: "500", kg: "500", lint: "165", seed: "325", grade: "A", location: "Demo store" });
  const bale = await output({ op: "press", inputs: [{ lotId: lint.id, kg: "165", available: "165" }], location: "Demo store", staple: 29 });
  const fibre = await lot(spin, "FIBRE_LOT", await ship(gin, spin, bale), 150, { mixing: "Cotton" });
  const yarn = await lot(spin, "YARN_LOT", fibre, 138, { count: "Ne 30s", method: "Ring" });
  const cloth = await lot(weave, "FABRIC_ROLL", await ship(spin, weave, yarn), 130, { construction: "Single Jersey", gsm: 180 });
  const dyed = await lot(dye, "DYED_FABRIC", await ship(weave, dye, cloth), 125, { shade: "Marigold" });
  const garment = await lot(factory, "GARMENT_BATCH", await ship(dye, factory, dyed), 500, { style: "Crew neck", weightPerPiece: 0.2 });
  const pieces = await ship(factory, brand, garment);
  return (await publishPassport(brand, { lotId: pieces.id, productName: "Malwa Cotton Tee", colorHex: "#b44a29", colorName: "Marigold",
    style: "Crew neck", sizes: "S, M, L", description: "Fictional demonstration · उदाहरण के लिए काल्पनिक रिकॉर्ड",
    care: ["Wash cold · ठंडे पानी में धोएँ"], endOfLife: "Reuse or recycle · पुनः उपयोग या पुनर्चक्रण करें" }, { publicId })).result;
}
