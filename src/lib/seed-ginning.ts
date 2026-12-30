import { createLot, transferLot, respondTransfer, type Actor } from "./chain/contracts";
import { prisma } from "./prisma";
import { marketDate } from "./mandi";

// Independent fictional stock. Never consume or replay a user's shipment.
export async function addGinningDemo() {
  const farm = await prisma.organization.findUnique({ where: { code: "FARM-A" } });
  const gin = await prisma.organization.findUnique({ where: { code: "GIN-A" } });
  if (farm?.mspId !== "ShivamFarmMSP" || gin?.mspId !== "KadiGinMSP") return;
  const name = "Demo · Ginning practice";
  if (await prisma.lot.findFirst({ where: { creatorId: farm.id, name } })) return;
  const farmer: Actor = { orgId: farm.id, orgType: "FARM", role: "FARMER", msp: farm.mspId };
  const ginner: Actor = { orgId: gin.id, orgType: "GIN", role: "GINNER", msp: gin.mspId };
  const seed = (await createLot(farmer, { type: "SEED_LOT", name, quantity: 5, attributes: { variety: "Demo cotton" }, inputs: [] })).result;
  const harvest = (await createLot(farmer, { type: "HARVEST_LOT", name, quantity: 1000,
    attributes: { harvestDate: marketDate() }, inputs: [{ lotId: seed.id, quantity: 5 }] })).result;
  const ship = (await transferLot(farmer, { lotId: harvest.id, toOrgId: gin.id, quantity: 1000 })).result;
  await respondTransfer(ginner, { transferId: ship.id, action: "ACCEPT" });
  return harvest.code;
}
