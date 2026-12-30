import type { Prisma } from "@/generated/prisma/client";
import type { Actor } from "./chain/contracts";

// Share one access boundary between the dashboard and the downloadable documents.
export function settlementScope(actor: Actor): Prisma.AuctionWhereInput {
  const orgId = actor.orgId;
  const scopes: Prisma.AuctionWhereInput[] = [];
  if (actor.orgType === "FARM") scopes.push({ arrival: { farmId: orgId } });
  if (actor.orgType === "MANDI") scopes.push({ arrival: { mandiId: orgId } });
  if (["TRADER", "GIN"].includes(actor.orgType)) scopes.push({ winningBid: { licence: { applicantId: orgId } } });
  return { status: "AWARDED", winningBidId: { not: null }, ...(actor.role === "ADMIN" ? {} : { OR: scopes }) };
}

const party = { select: { name: true, code: true } };
export const saleDetails = {
  rate: true,
  arrival: { include: { lot: party, farm: party, mandi: party } },
  winningBid: { include: { licence: { select: { applicantId: true, applicant: party } } } },
  settlement: { include: { stockLot: { select: { code: true } }, payments: { orderBy: { recordedAt: "desc" } } } },
} satisfies Prisma.AuctionInclude;

export type Sale = Prisma.AuctionGetPayload<{ include: typeof saleDetails }>;
