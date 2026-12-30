import type { Passport } from "@/generated/prisma/client";
import { passportDigest } from "./chain/contracts";
import { canonical, verifyChain } from "./chain/ledger";
import { LOT_TYPES, safeJson, type LotType } from "./domain";
import { marketDate } from "./mandi";
import { PLACES } from "./places";
import { prisma } from "./prisma";
import type { Journey } from "./trace";
import { tasks } from "./work";

const indianStates = new Set<string>(PLACES.map(p => p.state));
export function originOf(states: string[], complete: boolean) {
  if (!complete || !states.length) return "unknown";
  const normalized = states.map(s => s.trim() === "MP" ? "Madhya Pradesh" : s.trim());
  if (normalized.every(s => s === "Madhya Pradesh")) return "mp";
  return normalized.every(s => indianStates.has(s)) ? "india" : "unknown";
}

type Input = { code: string; quantity: number };
type RecordArgs = {
  code?: string; type?: string; quantity?: number; owner?: string; attributes?: unknown;
  inputs?: Input[]; outputs?: RecordArgs[]; from?: string; to?: string; transfer?: string;
  lot?: string; source?: string; mandi?: string; recordId?: string; task?: string; day?: string;
  passport?: string; product?: string; brand?: string; digest?: string; data?: unknown;
};
const byCode = (a: Input, b: Input) => a.code.localeCompare(b.code);
type Activity = Journey["events"][number];

function person(event: Activity) {
  if (!event.work) return event.userId;
  return event.work.workerId ? event.work.worker?.accountId ?? "profile:" + event.work.workerId : event.work.recordedById;
}

// Keep transaction payloads, identity keys, notes, pay and other private details on the server.
export async function passportStory(p: Passport, j: Journey) {
  const { lots, edges, transfers, purchases } = j;
  const ids = [p.txHash, ...lots.map(l => l.txHash), ...j.events.map(e => e.txHash)].filter((x): x is string => !!x);
  const [chain, rows] = await Promise.all([
    verifyChain(),
    prisma.ledgerTx.findMany({ where: { id: { in: [...new Set(ids)] }, status: "VALID", blockNumber: { not: null } } }),
  ]);
  const ledger = new Map(rows.map(t => [t.id, { ...t, args: safeJson<RecordArgs>(t.args) }]));
  const lookup = (hash: string | null) => ledger.get(hash ?? "");
  const publication = lookup(p.txHash);
  const args = publication?.args;
  const issued = publication?.contract === "PassportContract" && args?.passport === p.publicId &&
    args.product === p.productName && args.lot === j.target.code && args.brand === publication.submitterMsp &&
    p.lotId === j.target.id && j.target.type === "GARMENT_BATCH" &&
    (!args.digest || args.digest === passportDigest({ ...p, care: safeJson<string[]>(p.care, []) }));
  const byId = new Map(lots.map(l => [l.id, l]));
  const checked = lots.map(l => {
    const tx = lookup(l.txHash);
    if (!tx) return false;
    const a = tx.args;
    const record = tx.contract === "GinningContract" ? a.outputs?.find(o => o.code === l.code) : a;
    if (!record || record.code !== l.code || record.type !== l.type || record.quantity !== l.quantity) return false;
    const incoming = edges.filter(e => e.to === l.id);
    const parents = incoming.map(e => byId.get(e.from)!);
    const split = parents.length === 1 && parents[0].type === l.type;
    if (split) {
      if ((a.source ?? a.lot) !== parents[0].code || incoming[0].quantity !== l.quantity ||
          parents[0].attributes !== l.attributes || parents[0].creatorId !== l.creatorId) return false;
    } else {
      if (!["LotContract", "GinningContract"].includes(tx.contract) || tx.submitterMsp !== l.creator.mspId ||
          canonical(record.attributes) !== canonical(safeJson(l.attributes)) || !Array.isArray(a.inputs)) return false;
      const expected = a.inputs.map(i => ({ code: i.code, quantity: l.type === "LINT" ? l.quantity : i.quantity }));
      const actual = incoming.map(e => ({ code: byId.get(e.from)!.code, quantity: e.quantity }));
      if (canonical(expected.sort(byCode)) !== canonical(actual.sort(byCode))) return false;
      const allowed = LOT_TYPES[l.type as LotType].inputs;
      if (allowed.length && !parents.length) return false;
      if (!parents.every(parent => parent.ownerId === l.creatorId &&
          (allowed.includes(parent.type as LotType) || (l.type === "BALE" && parent.type === "HARVEST_LOT")))) return false;
    }
    let holder = split ? parents[0].ownerId : l.creatorId;
    const receipts = transfers.filter(t => t.resultLotId === l.id);
    if (split && !receipts.some(t => t.lotId === parents[0].id)) return false;
    for (const t of receipts) {
      const source = byId.get(t.lotId)!;
      const sale = purchases.find(s => s.stockLotId === l.id && t.lotId !== l.id);
      const receipt = j.events.find(e => e.lotId === l.id && e.type === "TRANSFER_RECEIVED" && e.orgId === t.toOrg.id &&
        (sale ? e.txHash === l.txHash : lookup(e.txHash)?.args.transfer === t.id));
      const signed = lookup(receipt?.txHash ?? null)?.args;
      if (!signed || holder !== t.fromOrg.id || signed.from !== t.fromOrg.mspId || signed.to !== t.toOrg.mspId ||
          signed.quantity !== t.quantity || (signed.source ?? signed.lot) !== source.code) return false;
      if (sale) {
        const { arrival, winningBid } = sale.auction;
        if (signed.recordId !== sale.auctionId || signed.mandi !== arrival.mandi.mspId || arrival.lotId !== t.lotId ||
            arrival.farmId !== t.fromOrg.id || winningBid?.licence.applicantId !== t.toOrg.id) return false;
      } else if (signed.mandi) return false;
      holder = t.toOrg.id;
    }
    return holder === l.ownerId;
  });

  const activities = j.events.filter(e => Object.hasOwn(tasks, e.type) || ["STORED", "QUALITY_TEST"].includes(e.type));
  const profiles = await prisma.user.findMany({
    where: { id: { in: activities.map(person).filter((id): id is string => !!id) }, passportName: { not: null } },
    select: { id: true, passportName: true },
  });
  const names = new Map(profiles.map(u => [u.id, u.passportName]));
  const people = new Map<string, number>();
  let workMatches = true;
  const steps = lots.map((l, index) => {
    const inputs = edges.filter(e => e.to === l.id).map(e => byId.get(e.from)!);
    const transfersIn = transfers.filter(t => t.resultLotId === l.id);
    const sale = purchases.find(s => s.stockLotId === l.id);
    const attrs = safeJson(l.attributes);
    const split = inputs.some(i => i.type === l.type);
    const entries = activities.filter(e => e.lotId === l.id).map(e => {
      const data = safeJson(e.data);
      const signed = lookup(e.txHash);
      const day = marketDate(e.occurredAt);
      if (e.work && (signed?.contract !== "WorkContract" || signed.submitterMsp !== e.org.mspId ||
          signed.args.task !== e.type || signed.args.day !== day || signed.args.lot !== l.code ||
          canonical(signed.args.data) !== canonical(data))) workMatches = false;
      const who = person(e);
      if (who && !people.has(who)) people.set(who, people.size + 1);
      const method = String(data.sowingType ?? data.method ?? "");
      const options = tasks[e.type]?.options;
      return { type: e.type, day, org: e.org.name, worker: !!e.work?.workerId,
        number: who ? people.get(who) : null, name: who ? names.get(who) : null,
        method: options && Object.hasOwn(options, method) ? method : "" };
    });
    return {
      code: l.code, type: l.type, date: marketDate(l.createdAt), split, checked: checked[index],
      org: l.creator.name, city: l.creator.city, state: l.creator.state,
      inputs: inputs.map(i => i.code), entries,
      details: split ? [] : (fields[l.type] ?? []).flatMap(key => {
        const value = attrs[key];
        return (typeof value === "string" || typeof value === "number") && value !== "" ? [{ key, value: String(value) }] : [];
      }),
      sale: sale ? { name: sale.auction.arrival.mandi.name, city: sale.auction.arrival.mandi.city } : null,
      handoffs: transfersIn.map(t => ({ from: t.fromOrg.name, to: t.toOrg.name, type: t.toOrg.type,
        city: t.toOrg.city, state: t.toOrg.state, day: t.respondedAt && marketDate(t.respondedAt) })),
    };
  });
  const valid = !!issued && j.acyclic && chain.ok && workMatches && checked.every(Boolean) && lots.some(l => l.type === "SEED_LOT");
  const production = lots.filter((_, i) => !steps[i].split);
  return { steps, valid, verified: checked.filter(Boolean).length, blocks: chain.blocks,
    block: publication?.blockNumber, fullDigest: !!args?.digest, contributors: people.size,
    origin: originOf(production.map(l => l.creator.state), valid),
    states: [...new Set(production.map(l => l.creator.state))],
    farms: [...new Set(production.filter(l => l.type === "SEED_LOT").map(l => l.creator.city))] };
}

const fields: Record<string, string[]> = {
  SEED_LOT: ["variety", "sowingMethod", "sowingDate"], HARVEST_LOT: ["harvestDate", "picking"],
  LINT: ["grade"], BALE: ["grade", "staple", "strength", "micronaire"],
  FIBRE_LOT: ["mixing"], YARN_LOT: ["count", "method", "tpi"], FABRIC_ROLL: ["construction", "gsm", "width"],
  DYED_FABRIC: ["dyeClass", "shade", "fastness"], GARMENT_BATCH: ["style", "stitching", "qcPass"],
};

export type PassportStory = Awaited<ReturnType<typeof passportStory>>;
