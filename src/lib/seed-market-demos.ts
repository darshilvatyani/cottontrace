import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { MARKET_DEMOS } from "./market-demos";
import { PLACES } from "./places";
import { prisma } from "./prisma";

// Add demo accounts atomically without resetting or taking over any existing account.
export async function addMarketDemos(password: string, createdAt = new Date()) {
  const hash = await hashPassword(password);
  const place = PLACES.find(p => p.key === "badnawar")!;
  return prisma.$transaction(async db => {
    const created: string[] = [];
    for (const demo of MARKET_DEMOS) {
      const existing = await db.user.findUnique({ where: { email: demo.email }, include: { organization: true } });
      if (existing) {
        if (existing.organization?.code !== demo.code || existing.organization.mspId !== demo.msp || existing.role !== demo.role) {
          throw new Error(`Demo email already in use: ${demo.email}`);
        }
        continue;
      }
      const id = randomUUID();
      await db.user.create({
        data: {
          id, email: demo.email, emailVerified: true, role: demo.role, createdAt,
          name: demo.role === "MANDI" ? "Demo Mandi Officer" : demo.org,
          organization: { create: {
            name: demo.org, type: demo.type, code: demo.code, mspId: demo.msp, createdAt,
            city: place.city, state: place.state, lat: place.lat, lng: place.lng,
            mandiApprovedAt: demo.type === "MANDI" ? createdAt : null,
          } },
          accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: hash } },
        },
      });
      created.push(demo.email);
    }
    // Fictional fixtures only. Never replace an earlier rate or a licence decision.
    const mandi = await db.organization.findUniqueOrThrow({ where: { code: "DEMO-MANDI" } });
    const mandiId = mandi.id;
    const validUntil = new Date("2030-12-31");
    await db.cashPolicy.upsert({
      where: { mandiId }, update: {},
      create: { mandiId, limitPaise: BigInt(1000000), reference: "DEMO ONLY · उदाहरण" },
    });
    if (mandi.mandiApprovedAt && !await db.auctionRate.count({ where: { mandiId } })) {
      await db.auctionRate.create({ data: {
        mandiId, reference: "DEMO ONLY · उदाहरण", mspPaise: 700000, premiumPaise: 25000, taxBps: 150, validUntil, createdAt,
      } });
    }
    const gin = await db.organization.findFirst({ where: { code: "GIN-A", mspId: "KadiGinMSP", type: "GIN" } });
    if (gin && mandi.mandiApprovedAt && !await db.mandiLicence.count({ where: {
      mandiId, OR: [{ applicantId: gin.id, kind: "PROCESSOR" }, { number: "DEMO-KADI-P" }],
    } })) {
      await db.mandiLicence.create({ data: {
        mandiId, applicantId: gin.id, kind: "PROCESSOR", number: "DEMO-KADI-P",
        status: "VERIFIED", validUntil, reviewedAt: createdAt, createdAt,
      } });
    }
    for (const demo of MARKET_DEMOS.filter(d => d.type === "TRADER")) {
      const applicant = await db.organization.findUniqueOrThrow({ where: { code: demo.code } });
      const key = { mandiId, applicantId: applicant.id, kind: "TRADER" };
      if (mandi.mandiApprovedAt && !await db.mandiLicence.count({ where: { mandiId, OR: [key, { number: demo.code }] } })) {
        await db.mandiLicence.create({ data: {
          ...key, number: demo.code, validUntil, status: "VERIFIED", reviewedAt: createdAt, createdAt,
        } });
      }
    }
    return created;
  });
}
