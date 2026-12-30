import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, ButtonLink, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { marketDate } from "@/lib/mandi";
import { auctionEstimate } from "@/lib/auction";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";
import { ist, rs } from "@/lib/settlement";
import { fmt } from "@/lib/utils";
import { RefreshAuctions } from "../auctions/refresh";
import { TransferButtons } from "../transfers/transfer-buttons";
import { Dispatch } from "./dispatch";

export const metadata = { title: "Cotton inventory" };

const kg = (amount: number) => fmt(amount, 3) + " kg";
const party = { select: { id: true, name: true, city: true } };
const market = { select: { auctionId: true, auction: { select: { arrival: { select: {
  mandi: party, farm: party, lot: { select: { code: true } },
} } } } } };
const tones = { PENDING: "turmeric", ACCEPTED: "teal", REJECTED: "madder", CANCELLED: "neutral" } as const;

export default async function InventoryPage() {
  const { organization: org } = await requireMember();
  if (!["TRADER", "GIN"].includes(org.type)) redirect("/dashboard");
  const { locale, t } = await getT();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  // A processor may own either a direct auction purchase or a lot received from its buyer.
  const stock = await prisma.lot.findMany({
    where: { ownerId: org.id, type: "HARVEST_LOT", OR: [
      { purchase: { isNot: null } }, { parents: { some: { parent: { purchase: { isNot: null } } } } },
    ] },
    select: { id: true, code: true, available: true, quantity: true, createdAt: true, purchase: market,
      parents: { select: { parent: { select: { owner: party, purchase: market } } } },
      transfers: { where: { fromOrgId: org.id }, include: { toOrg: party }, orderBy: { createdAt: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  const licences = await prisma.mandiLicence.findMany({
    where: { mandiId: { in: stock.map(l => (l.purchase ?? l.parents[0].parent.purchase)!.auction.arrival.mandi.id) },
      kind: "PROCESSOR", status: "VERIFIED", validUntil: { gte: new Date(marketDate()) }, applicant: { type: "GIN" } },
    select: { mandiId: true, applicant: party }, orderBy: { applicant: { name: "asc" } },
  });
  const sum = (parts: number[]) => parts.reduce((n, v) => n + Math.round(v * 1000), 0) / 1000;
  const sent = (row: typeof stock[number], status: string) => sum(row.transfers.filter(w => w.status === status).map(w => w.quantity));
  const link = "font-semibold text-indigo hover:underline";
  return <>
    <PageHeader kicker={org.name} title={tr("Cotton inventory", "कपास का स्टॉक")}
      action={<><RefreshAuctions /><ButtonLink href="/transfers">{t("nav.handoffs")}</ButtonLink></>}>
      {tr("Each lot keeps its original farm and mandi. Dispatches reserve cotton until the processor responds.",
        "हर लॉट में मूल खेत और मंडी का विवरण रहता है। इकाई के जवाब तक भेजी गई कपास अलग रखी जाती है।")}
    </PageHeader>
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={tr("Total received", "कुल प्राप्त")} value={fmt(sum(stock.map(l => l.quantity)), 3)} unit="kg" />
        <Stat label={tr("Available", "उपलब्ध")} value={fmt(sum(stock.map(l => l.available)), 3)} unit="kg" accent="#086960" />
        <Stat label={tr("In transit", "रास्ते में")} value={fmt(sum(stock.map(l => sent(l, "PENDING"))), 3)} unit="kg" accent="#bc811d" />
        <Stat label={tr("Delivered", "पहुंचाया गया")} value={fmt(sum(stock.map(l => sent(l, "ACCEPTED"))), 3)} unit="kg" />
      </div>
      {!stock.length && <Empty title={tr("No mandi cotton received yet", "अभी मंडी से कपास नहीं मिली")}
        action={<ButtonLink href="/settlements">{tr("Weighing & payments", "तौल और भुगतान")}</ButtonLink>}>
        {tr("Purchases appear when the farmer confirms payment. Processors can also accept deliveries in Handoffs.",
          "किसान के भुगतान की पुष्टि करते ही खरीद यहाँ दिखेगी। जिनिंग इकाई माल भेजना / लेना में भी माल स्वीकार कर सकती है।")}
      </Empty>}
      {stock.map(lot => {
        const parent = lot.parents[0]?.parent;
        const sale = lot.purchase ?? parent?.purchase;
        if (!sale) return null;
        const { mandi, farm, lot: source } = sale.auction.arrival;
        const processors = licences.filter(l => l.mandiId === mandi.id).map(l => l.applicant);
        const options = processors.filter(p => p.id !== org.id);
        const processHere = org.type === "GIN" && (processors.some(p => p.id === org.id));
        return <Card key={lot.id} id={lot.code} className="scroll-mt-6 divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <Link href={`/lots/${lot.code}`} className={link + " font-mono text-xs"}>{lot.code} ↗</Link>
              <h2 className="mt-1 font-display text-2xl">{farm.name}</h2>
              <p className="mt-1 text-sm text-muted">{mandi.name} · <Link className={link} href={`/lots/${source.code}`}>{source.code}</Link> · {ist(lot.createdAt, locale)}</p>
              {lot.purchase ? <Link href={`/settlements#${sale.auctionId}`} className={link + " text-sm"}>{tr("View purchase bill", "खरीद बिल देखें")}</Link>
                : <p className="text-sm">{tr("From", "प्रेषक")} {parent.owner.name}</p>}
            </div>
            <div className="space-y-1">
              <Badge tone={lot.available ? "teal" : "neutral"}>{tr("Available", "उपलब्ध")} · {kg(lot.available)}</Badge>
              <p className="text-sm">{kg(lot.quantity)} {tr("received", "प्राप्त")} · {kg(sent(lot, "PENDING"))} {tr("in transit", "रास्ते में")}</p>
              {lot.available > 0 && processHere && <ButtonLink href={`/ginning?from=${lot.id}`} variant="outline">{tr("Start ginning", "जिनिंग शुरू करें")}</ButtonLink>}
            </div>
          </div>
          {lot.purchase && lot.available > 0 && <div className="bg-paper/50 p-5">
            {options.length ? <Dispatch lotId={lot.id} available={lot.available} processors={options} />
              : <p className="text-sm">{tr("No other processor has a current processor licence at this mandi.",
                "इस मंडी में किसी अन्य इकाई का प्रसंस्करण लाइसेंस अभी वैध नहीं है।")} <Link href="/mandi" className={link}>{t("nav.mandi")} →</Link></p>}
          </div>}
          {lot.transfers.map(w => {
            const status = w.status as keyof typeof tones;
            return <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
              <div>
                <strong>{w.toOrg.name} · {kg(w.quantity)}</strong>
                {w.resalePaise && <> · {rs(auctionEstimate(w.quantity, w.resalePaise, 0).farmer)}</>}
                <p className="text-xs text-muted">{ist(w.createdAt, locale)} · #{w.id.slice(-8).toUpperCase()}</p>
              </div>
              <div className="flex items-center gap-3"><Badge tone={tones[status]}>{t(`tr.status.${status}`)}</Badge>
                {status === "PENDING" && <TransferButtons id={w.id} direction="out" />}</div>
            </div>;
          })}
        </Card>;
      })}
    </div>
  </>;
}
