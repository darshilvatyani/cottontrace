// Explicit maintenance command for an existing CottonTrace demo. Never call the reset seed.
import { verifyPassword } from "better-auth/crypto";
import { MARKET_DEMOS } from "../src/lib/market-demos";
import { prisma } from "../src/lib/prisma";
import { addMarketDemos } from "../src/lib/seed-market-demos";
import { addWorkDemo } from "../src/lib/seed-work";

async function main() {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    console.log("Skipping demo login upgrade outside the production deployment.");
    return;
  }
  const password = "cotton123";
  // Require the existing demo farm, its working demo sign-in and the seeded consortium.
  const farmer = await prisma.user.findFirst({
    where: { email: "farmer@cottontrace.dev", role: "FARMER", emailVerified: true,
      organization: { code: "FARM-A", mspId: "ShivamFarmMSP", type: "FARM" } },
    select: { accounts: { where: { providerId: "credential" }, select: { password: true } } },
  });
  const consortium = await prisma.organization.findFirst({
    where: { code: "NET-OPS", mspId: "ConsortiumMSP", type: "AUDITOR" }, select: { id: true },
  });
  const hash = farmer?.accounts[0]?.password;
  if (!consortium || !hash || !await verifyPassword({ password, hash })) {
    throw new Error("Expected the existing CottonTrace demo. No accounts were changed.");
  }

  const expected = [...MARKET_DEMOS, { email: "worker@cottontrace.dev", role: "WORKER",
    code: "FARM-A", msp: "ShivamFarmMSP", type: "FARM" }];
  async function missingAccounts() {
    const accounts = await prisma.user.findMany({
      where: { email: { in: expected.map(d => d.email), mode: "insensitive" } },
      select: { email: true, role: true, organization: { select: { code: true, mspId: true, type: true } },
        accounts: { where: { providerId: "credential" }, select: { password: true } } },
    });
    for (const account of accounts) {
      const demo = expected.find(d => d.email === account.email);
      const hash = account.accounts[0]?.password;
      if (!demo || account.role !== demo.role || account.organization?.code !== demo.code ||
          account.organization.mspId !== demo.msp || account.organization.type !== demo.type ||
          !hash || !await verifyPassword({ hash, password })) {
        throw new Error("An existing account conflicts with a demo shortcut. No password was overwritten.");
      }
    }
    return expected.filter(d => !accounts.some(a => a.email === d.email));
  }
  const missing = await missingAccounts();
  if (missing.some(d => d.role !== "WORKER")) await addMarketDemos(password);
  if (missing.some(d => d.role === "WORKER")) await addWorkDemo(password);
  if ((await missingAccounts()).length) throw new Error("Demo login upgrade incomplete.");
  console.log("Demo logins verified: Mandi Officer, Malwa trader, Dhar trader, Worker. Added:", missing.length);
}

main().catch(error => {
  console.error(error instanceof Error && error.constructor === Error ? error.message : "Demo login upgrade failed. Check the database connection and schema.");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
