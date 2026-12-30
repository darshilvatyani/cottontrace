import { z } from "zod";
import { LOT_TYPES, safeJson } from "../domain";
import { grades, storageOrgs, storageTypes, yieldSummary } from "../ginning";
import { toGrams } from "../settlement";
import { nextLotCode, type Actor } from "./contracts";
import { invoke, require_, type Db } from "./ledger";
import { purchaseMarket, requireProcessor } from "./stock";

const id = z.string().min(1).max(100);
const weight = z.string().trim().transform(v => toGrams(v, "KG")).pipe(z.number().int().positive());
const location = z.string().trim().min(1).max(80);
const draw = z.object({ lotId: id, kg: weight, available: weight });
const measurement = z.number().finite().nonnegative().optional();
const command = z.discriminatedUnion("op", [
  draw.extend({ op: z.literal("gin"), lint: weight, seed: weight, grade: z.enum(grades), location }),
  z.object({ op: z.literal("press"), inputs: z.array(draw).min(1), location,
    staple: measurement, strength: measurement, micronaire: measurement, moisture: z.number().min(0).max(100).optional() }),
  z.object({ op: z.literal("move"), lotId: id, location, previous: z.string().max(100) }),
  draw.extend({ op: z.literal("issue"), destination: location }),
]);

type Draw = z.output<typeof draw>;
type Output = { code: string; type: "LINT" | "COTTONSEED" | "BALE"; quantity: number; attributes: Record<string, unknown> };
type Result = { codes: string[] };

async function loadStock(db: Db, lotId: string, ownerId: string) {
  await db.$queryRaw`SELECT id FROM "Lot" WHERE id = ${lotId} FOR UPDATE`;
  const lot = await db.lot.findUnique({ where: { id: lotId }, include: {
    purchase: purchaseMarket, parents: { select: { parent: { select: { purchase: purchaseMarket } } } },
  } });
  require_(lot && lot.ownerId === ownerId && lot.status === "ACTIVE" && lot.available > 0, "Stock unavailable");
  return lot;
}
type Stock = Awaited<ReturnType<typeof loadStock>>;

function remaining(lot: Stock, input: Draw) {
  const grams = Math.round(lot.available * 1000);
  require_(grams === input.available && grams >= input.kg, "Check available weight");
  return grams - input.kg;
}

async function debit(db: Db, lot: Stock, gramsLeft: number) {
  const pending = !gramsLeft && await db.transfer.count({ where: { lotId: lot.id, status: "PENDING" } });
  await db.lot.update({ where: { id: lot.id }, data: { available: gramsLeft / 1000,
    status: gramsLeft ? "ACTIVE" : pending ? "IN_TRANSIT" : "CONSUMED" } });
}

export async function ginningCommand(actor: Actor, payload: unknown) {
  const input = command.parse(payload);
  const op = input.op;
  return invoke<Result>({ contract: "GinningContract", fn: op, msp: actor.msp, intent: { op } }, async db => {
    require_(actor.orgType === "GIN" || (op === "move" && storageOrgs.includes(actor.orgType)), "Ginner access required");
    const event = { orgId: actor.orgId, userId: actor.userId ?? null };
    if (input.op === "move" || input.op === "issue") {
      const lot = await loadStock(db, input.lotId, actor.orgId);
      require_(storageTypes.includes(lot.type), "Invalid storage lot");
      const issue = input.op === "issue";
      let left = 0;
      if (issue) {
        require_(lot.type === "COTTONSEED", "Choose cottonseed");
        left = remaining(lot, input);
      } else {
        const last = await db.traceEvent.findFirst({ where: { lotId: lot.id, type: "STORED", orgId: actor.orgId },
          orderBy: [{ occurredAt: "desc" }, { id: "desc" }] });
        require_((last?.id ?? "") === input.previous, "Storage changed");
        require_(!last || safeJson(last.data).location !== input.location, "Choose a different location");
      }
      const data = issue ? { kg: input.kg / 1000, destination: input.destination } : { location: input.location };
      return { args: { code: lot.code, ...data }, lotCode: lot.code, apply: async (txHash, at) => {
        if (issue) await debit(db, lot, left);
        await db.traceEvent.create({ data: {
          ...event, lotId: lot.id, type: issue ? "SEED_OUT" : "STORED", occurredAt: at, txHash,
          title: issue ? `Issued ${input.kg / 1000} kg cottonseed` : "Storage location recorded", data: JSON.stringify(data),
        } });
        return { codes: [lot.code] };
      } };
    }

    const draws = input.op === "gin" ? [input] : input.inputs;
    const ids = new Set(draws.map(d => d.lotId));
    require_(ids.size === draws.length, "Duplicate input lot");
    const sources: { lot: Stock; grams: number; left: number }[] = [];
    for (const d of [...draws].sort((a, b) => a.lotId.localeCompare(b.lotId))) {
      const lot = await loadStock(db, d.lotId, actor.orgId);
      require_(lot.type === (input.op === "gin" ? "HARVEST_LOT" : "LINT"), "Choose the correct material");
      sources.push({ lot, grams: d.kg, left: remaining(lot, d) });
    }
    const first = sources[0].lot;
    const outputs: Output[] = [];
    const grams = sources.reduce((sum, s) => sum + s.grams, 0);
    let wasteKg = 0;
    if (input.op === "gin") {
      const purchase = first.purchase ?? first.parents[0]?.parent.purchase;
      if (purchase) await requireProcessor(db, purchase.auction.arrival.mandiId, actor.orgId);
      const { waste } = yieldSummary(grams, input.lint, input.seed);
      require_(waste >= 0, "Outputs exceed raw cotton");
      require_(100 * input.lint <= 45 * grams, "Lint exceeds 45%");
      wasteKg = waste / 1000;
      const now = new Date();
      const lintCode = await nextLotCode(db, "LINT", now);
      const seedCode = await nextLotCode(db, "COTTONSEED", now);
      outputs.push({ code: lintCode, type: "LINT", quantity: input.lint / 1000,
        attributes: { grade: input.grade, seedCode, inputKg: grams / 1000, seedKg: input.seed / 1000, wasteKg } },
      { code: seedCode, type: "COTTONSEED", quantity: input.seed / 1000,
        attributes: { lintCode, inputKg: grams / 1000 } });
    } else {
      const grade = safeJson(first.attributes).grade;
      require_(grades.some(g => g === grade) && sources.every(s => safeJson(s.lot.attributes).grade === grade), "Use one grade per bale");
      const code = await nextLotCode(db, "BALE", new Date());
      const { staple, moisture, micronaire, strength } = input;
      outputs.push({ code, type: "BALE", quantity: grams / 1000, attributes: {
        grade, baleCount: 1, individual: true, baleCode: code, staple, moisture, micronaire, strength,
      } });
    }
    const inputs = sources.map(s => ({ code: s.lot.code, quantity: s.grams / 1000 }));
    const args = { inputs, outputs, wasteKg, location: input.location };
    return { args, lotCode: outputs[0].code, apply: async (txHash, at) => {
      for (const s of sources) {
        await debit(db, s.lot, s.left);
        await db.traceEvent.create({ data: {
          ...event, lotId: s.lot.id, txHash, occurredAt: at, type: input.op === "gin" ? "GINNED" : "PRESSED",
          title: `${s.grams / 1000} kg → ${outputs.map(o => o.code).join(", ")}`,
          data: JSON.stringify({ inputKg: s.grams / 1000, wasteKg }),
        } });
      }
      for (const o of outputs) {
        const lot = await db.lot.create({ data: {
          code: o.code, type: o.type, name: LOT_TYPES[o.type].label + " · " + o.code,
          quantity: o.quantity, available: o.quantity, unit: "kg", attributes: JSON.stringify(o.attributes),
          season: sources.every(s => s.lot.season === first.season) ? first.season : null,
          creatorId: actor.orgId, ownerId: actor.orgId, createdById: actor.userId, txHash, createdAt: at,
        } });
        // Each edge carries the material that entered this output. Waste stays on the run.
        for (const s of sources) await db.lotLink.create({ data: {
          parentId: s.lot.id, childId: lot.id, quantity: input.op === "gin" ? o.quantity : s.grams / 1000, createdAt: at,
        } });
        await db.traceEvent.createMany({ data: [
          { ...event, lotId: lot.id, txHash, occurredAt: at, type: LOT_TYPES[o.type].verb,
            title: lot.name, data: JSON.stringify({ quantity: o.quantity, ...o.attributes }) },
          { ...event, lotId: lot.id, txHash, occurredAt: at, type: "STORED", title: "Storage location recorded",
            data: JSON.stringify({ location: input.location }) },
        ] });
      }
      return { codes: outputs.map(o => o.code) };
    } };
  });
}
