import { prisma } from "@/lib/prisma";
import { LOT_TYPES, lotMassKg, safeJson, type LotType } from "@/lib/domain";

const lotInclude = {
  owner: true,
  creator: true,
  field: true,
} as const;

export type LineageLot = Awaited<ReturnType<typeof loadLots>>[number];
export type LineageEdge = { from: string; to: string; quantity: number };

async function loadLots(ids: string[]) {
  return prisma.lot.findMany({ where: { id: { in: ids } }, include: lotInclude });
}

/** Walk parent/child links to build the material genealogy of a lot. */
export async function getLineage(lotId: string, dir: "up" | "down" | "both" = "both") {
  const ids = new Set<string>([lotId]);
  const edges = new Map<string, LineageEdge>();

  const walk = async (direction: "up" | "down") => {
    let frontier = [lotId];
    while (frontier.length) {
      const links = await prisma.lotLink.findMany({
        where: direction === "up" ? { childId: { in: frontier } } : { parentId: { in: frontier } },
      });
      const next: string[] = [];
      for (const l of links) {
        edges.set(l.id, { from: l.parentId, to: l.childId, quantity: l.quantity });
        const other = direction === "up" ? l.parentId : l.childId;
        if (!ids.has(other)) {
          ids.add(other);
          next.push(other);
        }
      }
      frontier = next;
    }
  };

  if (dir !== "down") await walk("up");
  if (dir !== "up") await walk("down");

  const lots = await loadLots([...ids]);
  lots.sort(
    (a, b) =>
      LOT_TYPES[a.type as LotType].stageIndex - LOT_TYPES[b.type as LotType].stageIndex ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
  return { lots, edges: [...edges.values()] };
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export const GRID_KG_CO2_PER_KWH = 0.71; // India grid emission factor (CEA)
export const ROAD_KG_CO2_PER_TKM = 0.105;

/** Everything a Digital Product Passport needs about a garment's upstream journey. */
export async function getJourney(lotId: string) {
  const { lots, edges } = await getLineage(lotId, "up");
  const ids = lots.map((l) => l.id);
  const byId = new Map(lots.map((l) => [l.id, l]));
  const target = byId.get(lotId)!;

  // Process every child before its parents, even when a blend and a split share a timestamp.
  const parents = new Map<string, LineageEdge[]>();
  const remaining = new Map<string, number>();
  for (const edge of edges) {
    parents.set(edge.to, [...(parents.get(edge.to) ?? []), edge]);
    remaining.set(edge.from, (remaining.get(edge.from) ?? 0) + 1);
  }
  const ordered = lots.filter(l => !remaining.has(l.id));
  const share = new Map<string, number>([[lotId, 1]]);
  for (const child of ordered) {
    for (const edge of parents.get(child.id) ?? []) {
      const parent = byId.get(edge.from)!;
      const amount = (share.get(child.id) ?? 0) * edge.quantity / parent.quantity;
      share.set(parent.id, (share.get(parent.id) ?? 0) + amount);
      const pending = remaining.get(parent.id)! - 1;
      remaining.set(parent.id, pending);
      if (!pending) ordered.push(parent);
    }
  }
  const acyclic = ordered.length === lots.length;
  if (acyclic) lots.splice(0, lots.length, ...ordered.reverse());
  const shareOf = (id: string) => Math.min(1, share.get(id) ?? 0);

  const [events, documents, readings, transfers, purchases] = await Promise.all([
    prisma.traceEvent.findMany({
      where: { lotId: { in: ids } },
      include: { org: true, work: { select: { workerId: true, recordedById: true, worker: { select: { accountId: true } } } } },
      orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
    }),
    prisma.document.findMany({ where: { lotId: { in: ids } }, include: { org: true }, orderBy: { createdAt: "asc" } }),
    prisma.sensorReading.groupBy({
      by: ["lotId", "metric"],
      where: { lotId: { in: ids }, valid: true },
      _sum: { value: true },
    }),
    // A shipment to a sibling purchase is not part of this product.
    prisma.transfer.findMany({
      where: { status: "ACCEPTED", lotId: { in: ids }, resultLotId: { in: ids } },
      select: { id: true, fromOrg: true, toOrg: true, lotId: true, resultLotId: true, respondedAt: true, quantity: true },
      orderBy: { respondedAt: "asc" },
    }),
    prisma.settlement.findMany({
      where: { stockLotId: { in: ids }, receivedAt: { not: null } },
      select: { stockLotId: true, auctionId: true, auction: { select: {
        arrival: { select: { mandi: true, farmId: true, lotId: true } },
        winningBid: { select: { licence: { select: { applicantId: true } } } },
      } } },
    }),
  ]);

  // Organisations touched, in stage order
  const orgs: { id: string; name: string; type: string; city: string; state: string; lat: number; lng: number; certifications: string[] }[] = [];
  const stops = lots.flatMap(l => [l.creator,
    ...purchases.filter(p => p.stockLotId === l.id).map(p => p.auction.arrival.mandi),
    ...transfers.filter(t => t.resultLotId === l.id).flatMap(t => [t.fromOrg, t.toOrg]), l.owner]);
  for (const o of stops) {
    if (!orgs.some(x => x.id === o.id)) orgs.push({ id: o.id, name: o.name, type: o.type,
      city: o.city, state: o.state, lat: o.lat, lng: o.lng, certifications: safeJson<string[]>(o.certifications, []) });
  }

  // Transport legs between organisations (mass allocated to this product)
  const legs: { from: (typeof orgs)[number]; to: (typeof orgs)[number]; km: number; kg: number }[] = [];
  const addLeg = (fromId: string, toId: string, kg: number) => {
    if (fromId === toId) return;
    const from = orgs.find((o) => o.id === fromId)!;
    const to = orgs.find((o) => o.id === toId)!;
    const existing = legs.find((l) => l.from.id === fromId && l.to.id === toId);
    if (existing) existing.kg += kg;
    else legs.push({ from, to, km: haversineKm(from, to) * 1.25, kg }); // 1.25 = road-distance factor
  };
  for (const t of transfers) {
    const result = byId.get(t.resultLotId!)!;
    const kg = lotMassKg(result, t.quantity) * shareOf(result.id);
    const market = purchases.find(p => p.stockLotId === result.id)?.auction.arrival.mandi;
    if (market) addLeg(t.fromOrg.id, market.id, kg);
    addLeg(market?.id ?? t.fromOrg.id, t.toOrg.id, kg);
  }

  // Sustainability indicators
  let waterL = 0;
  let energyKwh = 0;
  for (const r of readings) {
    const v = (r._sum.value ?? 0) * shareOf(r.lotId!);
    if (r.metric === "WATER") waterL += v;
    if (r.metric === "ENERGY") energyKwh += v;
  }
  let organicKg = 0;
  let seedKg = 0;
  for (const l of lots) {
    const a = safeJson<Record<string, unknown>>(l.attributes);
    const f = shareOf(l.id);
    if (parents.get(l.id)?.some(e => byId.get(e.from)?.type === l.type)) continue;
    if (l.type === "DYED_FABRIC") {
      waterL += (Number(a.waterL) || 0) * f;
      energyKwh += (Number(a.energyKwh) || 0) * f;
    }
    if (l.type === "SEED_LOT") {
      seedKg += l.quantity * f;
      if (a.organic === true || a.organic === "true") organicKg += l.quantity * f;
    }
  }
  const transportKm = legs.reduce((s, l) => s + l.km, 0);
  const transportCo2 = legs.reduce((s, l) => s + (l.kg / 1000) * l.km * ROAD_KG_CO2_PER_TKM, 0);
  const energyCo2 = energyKwh * GRID_KG_CO2_PER_KWH;
  const pieces = target.type === "GARMENT_BATCH" ? target.quantity : 1;

  const certifications = events
    .filter((e) => e.type === "CERTIFIED")
    .map((e) => ({ ...safeJson<{ standard: string; note?: string }>(e.data), lot: byId.get(e.lotId)?.code, by: e.org.name, at: e.occurredAt }));

  return {
    target,
    acyclic, transfers, purchases,
    lots,
    edges,
    events,
    documents,
    orgs,
    legs,
    certifications,
    share: Object.fromEntries(share),
    metrics: {
      pieces,
      waterL,
      energyKwh,
      transportKm,
      co2Kg: energyCo2 + transportCo2,
      perPiece: {
        waterL: waterL / pieces,
        energyKwh: energyKwh / pieces,
        co2Kg: (energyCo2 + transportCo2) / pieces,
      },
      organicPct: seedKg ? (organicKg / seedKg) * 100 : 0,
      stages: new Set(lots.map((l) => l.type)).size,
    },
  };
}

export type Journey = Awaited<ReturnType<typeof getJourney>>;
