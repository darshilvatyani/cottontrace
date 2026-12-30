import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set — add a Postgres database (e.g. Neon) and pull its env vars.");
  // The local PGlite server (npm run db:local) runs queries one at a time and hangs up on
  // anything past --max-connections. pg's default pool of 10 per client, times the several
  // clients Next.js dev creates, overflows it — so keep the local pool small.
  const local = /@(127\.0\.0\.1|localhost):(?:54329|55432)\//.test(connectionString);
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, ...(local && { max: 2 }) }) });
}

export const prisma = globalForPrisma.prisma ?? createClient();

globalForPrisma.prisma = prisma;
