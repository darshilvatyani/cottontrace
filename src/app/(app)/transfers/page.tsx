import { rs } from "@/lib/settlement";
import { auctionEstimate } from "@/lib/auction";
import { RefreshAuctions } from "../auctions/refresh";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";
import { LOT_TYPES, type LotType } from "@/lib/domain";
import { Badge, Card, Empty, Hash, Kicker, PageHeader } from "@/components/ui";
import { LotIcon, OrgIcon } from "@/components/stage-icon";
import { dateFmt, fmt, timeAgo } from "@/lib/utils";
import { getT } from "@/lib/i18n-server";
import type { TFunc } from "@/lib/i18n";
import { TransferButtons } from "./transfer-buttons";

export const metadata = { title: "Handoffs" };

const TONE = { PENDING: "turmeric", ACCEPTED: "leaf", REJECTED: "madder", CANCELLED: "neutral" } as const;

export default async function TransfersPage() {
  const user = await requireMember();
  const { t } = await getT();
  const orgId = user.organization.id;
  const include = { lot: true, fromOrg: true, toOrg: true, createdBy: true } as const;
  const [incoming, outgoing, history] = await Promise.all([
    prisma.transfer.findMany({ where: { toOrgId: orgId, status: "PENDING" }, include, orderBy: { createdAt: "desc" } }),
    prisma.transfer.findMany({ where: { fromOrgId: orgId, status: "PENDING" }, include, orderBy: { createdAt: "desc" } }),
    prisma.transfer.findMany({
      where: { OR: [{ fromOrgId: orgId }, { toOrgId: orgId }], status: { not: "PENDING" } },
      include,
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  const received = await prisma.lot.findMany({ where: { id: { in: history.flatMap(h => h.resultLotId ? [h.resultLotId] : []) } },
    select: { id: true, code: true } });
  const codes = new Map(received.map(l => [l.id, l.code]));

  return (
    <div className="space-y-10">
      <PageHeader action={<RefreshAuctions />} kicker="TransferContract" title={<>{t("tr.titlePre")} <em className="italic text-indigo">{t("tr.titleEm")}</em> {t("tr.titlePost")}</>}>
        {t("tr.intro")}
      </PageHeader>

      <section>
        <div className="mb-4 flex items-baseline gap-3">
          <h2 className="font-display text-2xl">{t("tr.waiting")}</h2>
          <span className="font-mono text-sm text-muted">{incoming.length}</span>
        </div>
        {incoming.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {incoming.map((w) => (
              <Waybill key={w.id} w={w} t={t} direction="in" />
            ))}
          </div>
        ) : (
          <Empty title={t("tr.emptyTitle")}>{t("tr.emptyBody")}</Empty>
        )}
      </section>

      {outgoing.length > 0 && (
        <section>
          <div className="mb-4 flex items-baseline gap-3">
            <h2 className="font-display text-2xl">{t("tr.inTransit")}</h2>
            <span className="font-mono text-sm text-muted">{outgoing.length}</span>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {outgoing.map((w) => (
              <Waybill key={w.id} w={w} t={t} direction="out" />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 font-display text-2xl">{t("tr.history")}</h2>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wider text-muted">
                  <th className="px-5 py-3">{t("tr.colLot")}</th>
                  <th className="px-3 py-3">{t("tr.colRoute")}</th>
                  <th className="px-3 py-3 text-right">{t("tr.colQty")}</th>
                  <th className="px-3 py-3">{t("tr.colStatus")}</th>
                  <th className="px-3 py-3">{t("tr.colDate")}</th>
                  <th className="px-5 py-3">Tx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-paper/50">
                    <td className="px-5 py-3">
                      <Link href={`/lots/${codes.get(h.resultLotId ?? "") ?? h.lot.code}`} className="flex items-center gap-2 font-mono text-xs font-bold hover:text-indigo">
                        <LotIcon type={h.lot.type} size={16} style={{ color: LOT_TYPES[h.lot.type as LotType].color }} /> {codes.get(h.resultLotId ?? "") ?? h.lot.code}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{h.fromOrg.name} <span className="text-muted">→</span> {h.toOrg.name}</td>
                    <td className="px-3 py-3 text-right font-mono">{fmt(h.quantity, 3)} {h.lot.unit}
                      {h.resalePaise && <div className="text-xs text-muted">{rs(auctionEstimate(h.quantity, h.resalePaise, 0).farmer)}</div>}</td>
                    <td className="px-3 py-3"><Badge tone={TONE[h.status as keyof typeof TONE]}>{t(`tr.status.${h.status as keyof typeof TONE}`)}</Badge></td>
                    <td className="px-3 py-3 text-muted">{dateFmt(h.createdAt)}</td>
                    <td className="px-5 py-3"><Hash value={h.txHash} n={6} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!history.length && <p className="px-5 py-8 text-center text-sm text-muted">{t("tr.noHistory")}</p>}
        </Card>
      </section>
    </div>
  );
}

type T = Awaited<ReturnType<typeof prisma.transfer.findMany<{ include: { lot: true; fromOrg: true; toOrg: true; createdBy: true } }>>>[number];

function Waybill({ w, t, direction }: { w: T; t: TFunc; direction: "in" | "out" }) {
  const def = LOT_TYPES[w.lot.type as LotType];
  const whole = Math.abs(w.quantity - w.lot.quantity) < 1e-6;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-card">
      <div className="flex items-center justify-between border-b border-dashed border-line bg-paper/60 px-5 py-2.5">
        <Kicker>{t("tr.waybill")} · {w.id.slice(-8).toUpperCase()}</Kicker>
        <span className="font-mono text-[10px] text-muted">{timeAgo(w.createdAt)}</span>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl" style={{ background: `${def.color}1a`, color: def.color }}>
            <LotIcon type={w.lot.type} size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <Link href={`/lots/${w.lot.code}`} className="font-mono text-sm font-bold hover:text-indigo">{w.lot.code}</Link>
            <div className="truncate text-sm text-ink-2">{w.lot.name}</div>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl leading-none">{fmt(w.quantity, 3)}</div>
            <div className="text-xs text-muted">{w.lot.unit} · {whole ? t("tr.whole") : t("tr.partial")}</div>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3 text-sm">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <OrgIcon type={w.fromOrg.type} size={16} className="shrink-0 text-muted" />
            <span className="truncate">{w.fromOrg.name}</span>
          </div>
          <svg width="60" height="12" className="shrink-0 text-madder"><path d="M0 6 H54 M48 1 L55 6 L48 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" className="thread-flow" /></svg>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
            <span className="truncate">{w.toOrg.name}</span>
            <OrgIcon type={w.toOrg.type} size={16} className="shrink-0 text-muted" />
          </div>
        </div>
        {w.resalePaise && <div className="mt-3 flex flex-wrap justify-between gap-2 rounded-lg bg-paper-2 px-3 py-2 text-sm">
          <span>{rs(w.resalePaise)} / 100 kg</span>
          <strong>{rs(auctionEstimate(w.quantity, w.resalePaise, 0).farmer)}</strong>
        </div>}
        {w.note && <div className="mt-3 rounded-lg bg-paper-2 px-3 py-2 text-xs text-ink-2">“{w.note}”</div>}
        <div className="mt-5 flex items-center justify-between gap-3">
          <Hash value={w.txHash} />
          <TransferButtons id={w.id} direction={direction} />
        </div>
      </div>
    </div>
  );
}
