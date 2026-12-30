import assert from "node:assert/strict";
import { test } from "node:test";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { hashPassword } from "better-auth/crypto";

test("upgrade a populated older demo without replacing passwords or clearing records", async t => {
  const db = await PGlite.create();
  const schema = execFileSync("node_modules/.bin/prisma", ["migrate", "diff", "--from-empty", "--to-schema", "prisma/schema.prisma", "--script"], { encoding: "utf8" });
  await db.exec(schema.slice(schema.indexOf("-- CreateSchema")));
  const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 55433, maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:55433/postgres";
  process.env.BETTER_AUTH_SECRET = randomUUID();
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3111";
  const { prisma } = await import("../src/lib/prisma");
  t.after(async () => { await prisma.$disconnect(); await server.stop(); await db.close(); });
  const { ensureGenesis, verifyChain } = await import("../src/lib/chain/ledger");
  const { auth } = await import("../src/lib/auth");
  const upgrade = () => promisify(execFile)("npm", ["run", "db:upgrade-demo-logins"], {
    env: { ...process.env, VERCEL_ENV: "production" },
  });
  await assert.rejects(upgrade(), /Expected the existing CottonTrace demo/);
  assert.equal(await prisma.user.count(), 0);
  const makeOrg = (code: string, type: string, mspId: string) => prisma.organization.create({
    data: { name: code, type, code, mspId, city: "Rajkot", state: "Gujarat", lat: 22, lng: 70 },
  });
  const farm = await makeOrg("FARM-A", "FARM", "ShivamFarmMSP");
  await makeOrg("NET-OPS", "AUDITOR", "ConsortiumMSP");
  await makeOrg("GIN-A", "GIN", "KadiGinMSP");
  const genesis = await ensureGenesis(["ShivamFarmMSP"]);
  const password = "cotton123";
  const hash = await hashPassword(password);
  const id = randomUUID();
  await prisma.user.create({ data: { id, name: "Example", email: "farmer@cottontrace.dev", role: "FARMER",
    organizationId: farm.id, emailVerified: true,
    accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: hash } } } });
  assert.match((await upgrade()).stdout, /Added: 4/);
  assert.match((await upgrade()).stdout, /Added: 0/);
  const roles = { mandi: "MANDI", trader: "TRADER", trader2: "TRADER", worker: "WORKER", farmer: "FARMER" };
  for (const [email, role] of Object.entries(roles)) {
    const result = await auth.api.signInEmail({ body: { email: email + "@cottontrace.dev", password } });
    assert.equal(result.user.role, role);
  }
  assert.equal((await prisma.account.findFirstOrThrow({ where: { userId: id } })).password, hash);
  assert.equal(await prisma.user.count(), 5);
  assert.equal(await prisma.mandiLicence.count({ where: { kind: "TRADER", status: "VERIFIED" } }), 2);
  assert.equal(await prisma.worker.count(), 1);
  assert.equal(await prisma.lot.count(), 1);
  assert.equal((await prisma.block.findUniqueOrThrow({ where: { number: 0 } })).hash, genesis.hash);
  assert.equal((await verifyChain()).ok, true);
  const different = await hashPassword(randomUUID());
  await prisma.account.updateMany({ where: { user: { email: "trader@cottontrace.dev" } }, data: { password: different } });
  await assert.rejects(upgrade(), /conflicts with a demo shortcut/);
  assert.equal(await prisma.account.count({ where: { password: different } }), 1);
});
