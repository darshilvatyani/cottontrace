import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "../prisma";
import { marketDate } from "../mandi";
import { ORG_TYPES, safeJson } from "../domain";
import { tasks, tasksFor, workOrgs } from "../work";
import { type Actor } from "./contracts";
import { canonical, invoke, require_, sha256, type Db } from "./ledger";

const id = z.string().trim().min(1).max(100);
const lots = z.array(id).max(200);
const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("register"), name: z.string().trim().min(1).max(80), job: z.string().trim().min(1).max(60), lots }),
  z.object({ op: z.literal("assign"), workerId: id, lots }),
  z.object({ op: z.literal("active"), workerId: id, active: z.boolean() }),
  z.object({ op: z.literal("invite"), workerId: id }),
  z.object({ op: z.literal("record"), workerId: id.optional(), lotId: id, task: id, day: z.iso.date(),
    method: z.string().trim().max(50).default(""), detail: z.string().trim().max(100).default(""),
    amount: z.string().trim().regex(/^(?:\d{1,8}(?:\.\d{1,3})?)?$/).default(""), unit: z.string().max(10).default(""),
    minutes: z.number().int().positive().max(1440).optional(), note: z.string().trim().max(300).default("") }),
]);

type Result = { id: string; invite?: string };
export function workStock(ownerId: string) {
  return { ownerId, status: "ACTIVE", available: { gt: 0 } };
}

// Older sowing events may describe equipment only. Keep their date, and use
// the earliest structured work entry for the dry/irrigated classification.
export const sowingEvents = {
  where: { type: "SOWING" }, select: { occurredAt: true, data: true }, orderBy: { occurredAt: "asc" as const },
};

export function sowingInfo(attributes: string, events: { occurredAt: Date; data: string | null }[]) {
  const attrs = safeJson(attributes);
  const method = attrs.sowingMethod || events.map(e => safeJson(e.data).sowingType)
    .find(type => type === "Dry-sown" || type === "Irrigated");
  return {
    sowing: String(attrs.sowingDate || (events.length && marketDate(events[0].occurredAt)) || ""),
    method: String(method || ""),
  };
}

async function assignedLots(db: Db, orgId: string, ids: string[]) {
  const count = await db.lot.count({ where: { ...workStock(orgId), id: { in: ids } } });
  require_(count === ids.length, "Choose available lots from this organisation");
  return ids.map(id => ({ id }));
}

export async function workCommand(actor: Actor, payload: unknown) {
  const input = command.parse(payload);
  const { orgId, userId } = actor;
  const worker = actor.role === "WORKER";
  const recordId = randomUUID();
  // Only the work type, lot and a commitment are shared. Names and private notes stay in the work register.
  const args = { recordId, digest: sha256(canonical({ recordId, userId, input })) };
  return invoke<Result>({ contract: "WorkContract", fn: input.op, msp: actor.msp, intent: args }, async db => {
    require_(userId && workOrgs.includes(actor.orgType) && (worker || actor.role === ORG_TYPES[actor.orgType].role), "Work access required");
    const member = await db.user.findFirst({ where: { id: userId, organizationId: orgId, role: actor.role } });
    require_(member && (!worker || input.op === "record"), "Supervisor access required");

    if (input.op === "register") {
      const connect = await assignedLots(db, orgId, input.lots);
      return { args, apply: async () => {
        await db.worker.create({ data: { id: recordId, orgId, supervisorId: userId, name: input.name, job: input.job, lots: { connect } } });
        return { id: recordId };
      } };
    }
    const workerId = input.workerId;
    if (worker || workerId) {
      require_(workerId, "Choose your worker profile");
      await db.$queryRaw`SELECT id FROM "Worker" WHERE id = ${workerId} FOR UPDATE`;
      const person = await db.worker.findFirst({ where: { id: workerId, orgId, ...(worker ? { accountId: userId } : { supervisorId: userId }) } });
      require_(person, "Worker unavailable");
      if (input.op === "active") {
        return { args, apply: async () => {
          await db.worker.update({ where: { id: workerId }, data: { active: input.active, inviteHash: null, inviteUntil: null } });
          return { id: workerId };
        } };
      }
      require_(person.active, "Worker is inactive");
      if (input.op === "invite") {
        require_(!person.accountId, "Worker already linked");
        const invite = randomBytes(12).toString("hex").toUpperCase();
        return { args, apply: async (_, at) => {
          await db.worker.update({ where: { id: workerId }, data: {
            inviteHash: sha256(invite), inviteUntil: new Date(+at + 48 * 3600000),
          } });
          return { id: workerId, invite };
        } };
      }
      if (input.op === "assign") {
        const set = await assignedLots(db, orgId, input.lots);
        return { args, apply: async () => {
          await db.worker.update({ where: { id: workerId }, data: { lots: { set } } });
          return { id: workerId };
        } };
      }
    }
    require_(input.op === "record", "Choose a worker");
    await db.$queryRaw`SELECT id FROM "Lot" WHERE id = ${input.lotId} FOR UPDATE`;
    const lot = await db.lot.findFirst({ where: { ...workStock(orgId), id: input.lotId,
      ...(worker ? { assignedWorkers: { some: { id: workerId, accountId: userId } } } : {}) } });
    require_(lot, "Choose an assigned, available lot");
    require_(tasksFor(actor.orgType, lot.type).includes(input.task), "Invalid task for this lot");
    const task = tasks[input.task];
    require_(input.day <= marketDate(), "Work date cannot be in the future");
    require_(task.options ? Object.hasOwn(task.options, input.method) : !input.method, "Choose a valid method");
    require_(task.detail ? !!input.detail : !input.detail, "Enter the activity details");
    if (task.units) {
      require_(input.amount && (input.unit === "%" || Number(input.amount) > 0) && task.units.includes(input.unit), "Enter a positive amount and valid unit");
      if (input.unit === "%") require_(Number(input.amount) <= 100, "Percentage cannot exceed 100");
    } else require_(!input.amount && !input.unit, "Unexpected amount");
    if (lot.type === "SEED_LOT") {
      const events = await db.traceEvent.findMany({ ...sowingEvents, where: { ...sowingEvents.where, lotId: lot.id } });
      const { sowing: date, method } = sowingInfo(lot.attributes, events);
      if (input.task === "SOWING") {
        require_(!date || input.day === date, "Use the recorded sowing date");
        if (!date) {
          const earlier = await db.traceEvent.findFirst({ where: { lotId: lot.id, work: { isNot: null },
            type: { notIn: ["FIELD_PREP", "PLOUGHING"] }, occurredAt: { lt: new Date(input.day + "T00:00:00+05:30") } } });
          require_(!earlier, "Sowing cannot follow recorded crop work");
        }
        require_(!method || input.method === method, "Use the recorded sowing type");
      } else if (date && !["FIELD_PREP", "PLOUGHING"].includes(input.task)) {
        require_(input.day >= date, "Activity cannot precede sowing");
      }
    }
    const data = { ...(input.method && (input.task === "SOWING" ? { sowingType: input.method } : { method: input.method })),
      ...(input.amount && { amount: Number(input.amount), unit: input.unit }) };
    return { args: { ...args, lot: lot.code, task: input.task, day: input.day, data }, lotCode: lot.code, apply: async (txHash, at) => {
      await db.traceEvent.create({ data: {
        lotId: lot.id, orgId, type: input.task, title: task.en, data: JSON.stringify(data),
        occurredAt: new Date(input.day + "T00:00:00+05:30"), txHash,
        work: { create: { id: recordId, workerId: workerId ?? null, recordedById: userId, minutes: input.minutes,
          detail: input.detail || null, note: input.note || null, createdAt: at } },
      } });
      return { id: recordId };
    } };
  });
}

export async function claimWorker(userId: string, value: string) {
  const hash = sha256(z.string().trim().toUpperCase().length(24).parse(value));
  await prisma.$transaction(async db => {
    const person = await db.worker.findUnique({ where: { inviteHash: hash } });
    require_(person, "Invalid or expired invitation");
    const claimed = await db.worker.updateMany({ where: { id: person.id, inviteHash: hash, active: true,
      accountId: null, inviteUntil: { gt: new Date() } }, data: { accountId: userId, inviteHash: null, inviteUntil: null } });
    require_(claimed.count === 1, "Invalid or expired invitation");
    const joined = await db.user.updateMany({ where: { id: userId, organizationId: null, role: "PENDING" },
      data: { role: "WORKER", organizationId: person.orgId } });
    require_(joined.count === 1, "Use a new account for a worker invitation");
  });
}
