import { prisma } from "./prisma";
import { sowingEvents, sowingInfo, workStock } from "./chain/work";
import type { Actor } from "./chain/contracts";
import type { Person, WorkLot } from "./work";

export async function workRecords(actor: Actor) {
  const { userId, orgId } = actor;
  if (!userId) throw new Error("Sign in to view the work register");
  const personal = actor.role === "WORKER";
  const people = await prisma.worker.findMany({
    where: { orgId, ...(personal ? { accountId: userId } : { supervisorId: userId }) },
    select: { id: true, name: true, job: true, active: true, accountId: true, lots: { select: { id: true } } },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
  const profiles: Person[] = people.map(p => ({ id: p.id, name: p.name, job: p.job, active: p.active,
    linked: !!p.accountId, assigned: p.lots.map(l => l.id) }));
  const raw = await prisma.lot.findMany({
    where: { ...workStock(orgId), ...(personal ? { assignedWorkers: { some: { accountId: userId, active: true, orgId } } } : {}) },
    select: { id: true, code: true, type: true, name: true, field: { select: { name: true } }, attributes: true,
      events: sowingEvents },
    orderBy: { createdAt: "desc" },
  });
  const lots: WorkLot[] = raw.map(l => ({
    id: l.id, name: l.name, type: l.type, code: l.code, field: l.field?.name ?? "",
    ...sowingInfo(l.attributes, l.events),
  }));
  const entries = await prisma.workEntry.findMany({
    where: { event: { orgId }, OR: [
      { workerId: { in: people.map(p => p.id) } },
      ...(personal ? [] : [{ workerId: null, recordedById: userId }]),
    ] },
    include: { event: { include: { lot: { select: { code: true, name: true } } } }, worker: { select: { name: true, accountId: true } } },
    orderBy: [{ event: { occurredAt: "desc" } }, { createdAt: "desc" }],
  });
  return { profiles, lots, entries };
}
