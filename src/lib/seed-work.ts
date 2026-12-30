import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { createLot } from "./chain/contracts";
import { prisma } from "./prisma";

export async function addWorkDemo(password: string) {
  const email = "worker@cottontrace.dev";
  const farm = await prisma.organization.findUnique({ where: { code: "FARM-A" } });
  if (farm?.mspId !== "ShivamFarmMSP" || farm.type !== "FARM") return;
  const farmer = await prisma.user.findFirst({ where: {
    email: "farmer@cottontrace.dev", role: "FARMER", organizationId: farm.id,
  } });
  if (!farmer || await prisma.user.findUnique({ where: { email } })) return;
  const id = randomUUID();
  const name = "Demo Worker";
  const hash = await hashPassword(password);
  const lot = (await createLot({ orgId: farm.id, orgType: "FARM", role: "FARMER", userId: farmer.id, msp: farm.mspId },
    { type: "SEED_LOT", name: "Demo · Field practice", quantity: 5, attributes: { variety: "Demo cotton" }, inputs: [] })).result;
  await prisma.user.create({ data: {
    id, name, email, emailVerified: true, role: "WORKER", organizationId: farm.id,
    accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: hash } },
    workerProfile: { create: { orgId: farm.id, supervisorId: farmer.id, name, job: "Field work", lots: { connect: { id: lot.id } } } },
  } });
  return lot.code;
}
