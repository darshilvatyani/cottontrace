import { redirect } from "next/navigation";
import { Badge, Button, ButtonLink, Card, CardHeader, Input, PageHeader, Stat } from "@/components/ui";
import { actorOf, requireMember } from "@/lib/session";
import { getLocale } from "@/lib/i18n-server";
import { MARKET_ORGS } from "@/lib/domain";
import { prisma } from "@/lib/prisma";
import { isLate, ist, rs } from "@/lib/settlement";
import { saleDetails, settlementScope, type Sale } from "@/lib/settlement-records";
import { RefreshAuctions } from "../auctions/refresh";
import { MarketForm } from "../mandi/market-form";
import { PaymentForm, WeighForm } from "./forms";

export const metadata = { title: "Weighing & payments" };

export default async function SettlementsPage() {
  const user = await requireMember();
  const actor = actorOf(user);
  const admin = actor.role === "ADMIN";
  if (!admin && !MARKET_ORGS.includes(actor.orgType)) redirect("/dashboard");
  const locale = await getLocale();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const stamp = (date: Date) => ist(date, locale);
  const sales = await prisma.auction.findMany({
    where: settlementScope(actor), include: saleDetails, orderBy: { closedAt: "desc" },
  });
  const markets = admin ? await prisma.organization.findMany({
    where: { type: "MANDI", mandiApprovedAt: { not: null } }, include: { cashPolicy: true }, orderBy: { name: "asc" },
  }) : [];
  const now = new Date();
  const unpaid = sales.filter(a => a.settlement && !a.settlement.receivedAt);
  const overdue = unpaid.filter(a => isLate(a.settlement!, now));
  const field = "grid min-w-0 gap-1 text-sm font-semibold";
  const detail = "text-sm leading-relaxed text-muted";
  const statuses: Record<string, string> = {
    REPORTED: tr("Awaiting farmer confirmation", "किसान की पुष्टि लंबित"),
    CONFIRMED: tr("Payment confirmed", "भुगतान की पुष्टि हुई"),
    DISPUTED: tr("Disputed", "आपत्ति दर्ज"),
    WEIGH: tr("Awaiting weighing", "तौल लंबित"),
    DUE: tr("Payment due", "भुगतान बाकी"),
  };
  const methods: Record<string, string> = { BANK: tr("Bank transfer", "बैंक हस्तांतरण"), RTGS: "RTGS", CASH: tr("Cash", "नकद") };

  function saleCard(row: Sale) {
    const { id: auctionId, arrival, settlement: bill, winningBid: bid, rate } = row;
    if (!bid || !rate) return null;
    const buyer = actor.orgId === bid.licence.applicantId;
    const farm = actor.orgId === arrival.farmId;
    const officer = actor.orgId === arrival.mandiId;
    const last = bill?.payments[0];
    const state = bill ? last?.status ?? "DUE" : "WEIGH";
    const late = bill && isLate(bill, now);
    const difference = bill && Number((bill.actualGrams / 1000 - arrival.estimatedKg).toFixed(3));
    const fields = { module: "settlement", auctionId };
    const documentLink = (kind: string, title: string) =>
      <a href={`/api/settlements/${auctionId}/${kind}`} download className="rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold text-indigo hover:border-indigo">↓ {title}</a>;
    return <Card key={auctionId} id={auctionId} className="scroll-mt-6 divide-y divide-line">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div>
          <div className="font-mono text-xs text-muted">{arrival.lot.code} · #{auctionId.slice(-6).toUpperCase()} · {arrival.mandi.name}</div>
          <h2 className="mt-1 font-display text-xl">{arrival.farm.name} → {bid.licence.applicant.name}</h2>
          <p className={detail}>{tr("Estimate", "अनुमान")} {arrival.estimatedKg} kg · {rs(bid.pricePaise)}/{tr("quintal", "क्विंटल")} · {arrival.vehicle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={bill?.receivedAt ? "teal" : state === "DISPUTED" ? "madder" : "turmeric"}>{statuses[state]}</Badge>
          {late && <Badge tone="madder">{bill.receivedAt ? tr("Received late", "देरी से मिला") : tr("Overdue", "समय सीमा पार")}</Badge>}
        </div>
      </div>
      {!bill ? <div className="p-5">{buyer
        ? <WeighForm auctionId={auctionId} estimatedKg={arrival.estimatedKg} price={bid.pricePaise} taxBps={rate.taxBps} />
        : <p className={detail}>{tr("The winning trader enters the actual weight here.", "विजेता व्यापारी यहाँ वास्तविक तौल दर्ज करेंगे।")}</p>}
      </div> : <>
        <div className="space-y-4 p-5">
          <div className="grid gap-4 rounded-xl bg-paper-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <p className={detail}>{tr("Actual weight", "वास्तविक तौल")}</p>
              <strong className="text-lg">{bill.actualGrams / 1000} kg</strong>
              <p className="text-xs">{bill.actualGrams / 100000} {tr("q", "क्विंटल")} · {difference! > 0 ? "+" : ""}{difference} kg {tr("vs estimate", "अंतर")}</p>
            </div>
            <div><p className={detail}>{tr("Farmer receives", "किसान को")}</p><strong className="text-lg text-teal">{rs(bill.farmerPaise)}</strong></div>
            <div><p className={detail}>{tr("Trader tax", "व्यापारी कर")} ({rate.taxBps / 100}%)</p><strong className="text-lg">{rs(bill.taxPaise)}</strong></div>
            <div><p className={detail}>{tr("Purchase total", "कुल खरीद")}</p><strong className="text-lg">{rs(bill.farmerPaise + bill.taxPaise)}</strong></div>
          </div>
          <p className={detail}>{tr("Weighed", "तौल")} {stamp(bill.weighedAt)} · {tr("Due", "समय सीमा")} {stamp(bill.dueAt)}
            {bill.receivedAt && <> · {tr("Received", "प्राप्त")} {stamp(bill.receivedAt)}</>}</p>
          <div className="flex flex-wrap gap-2">
            {bill.stockLot && <ButtonLink variant="outline" href={buyer ? `/inventory#${bill.stockLot.code}` : `/lots/${bill.stockLot.code}`}>
              {buyer ? tr("View stock", "स्टॉक देखें") : tr("Purchased lot", "खरीदा गया लॉट")} · {bill.stockLot.code}
            </ButtonLink>}
            {documentLink("slip", tr("Weighing slip", "तौल पर्ची"))}
            {documentLink("bill", tr("Purchase bill", "खरीद बिल"))}
            {bill.receivedAt && documentLink("receipt", tr("Payment receipt", "भुगतान रसीद"))}
          </div>
          <p className="text-xs text-muted">{tr("Open the downloaded document and choose Print to save a PDF.", "डाउनलोड की गई फ़ाइल खोलकर प्रिंट से PDF सहेजें।")}</p>
        </div>
        {buyer && !bill.receivedAt && state !== "REPORTED" && <div className="space-y-3 p-5">
          <p className={detail}>{tr("Cash limit per purchase", "प्रति खरीद नकद सीमा")} · {rs(bill.cashLimitPaise)} {bill.cashReference}
            {bill.farmerPaise > bill.cashLimitPaise && <> · {tr("Bank transfer required", "बैंक हस्तांतरण ज़रूरी है")}</>}</p>
          <PaymentForm key={last?.id ?? "first"} previous={last?.id ?? ""} auctionId={auctionId} amount={rs(bill.farmerPaise)} cashAllowed={bill.farmerPaise <= bill.cashLimitPaise} />
        </div>}
        {last && <div className="space-y-3 p-5">
          <h3 className="font-semibold">{tr("Payment history", "भुगतान का इतिहास")}</h3>
          {bill.payments.map(p => <div className="break-words text-sm" key={p.id}>
            <strong>{methods[p.method]} · {rs(p.amountPaise)}</strong> {p.reference && <> · {p.reference}</>} · {stamp(p.recordedAt)}
            <p className={detail}>{statuses[p.status]} {p.reviewedAt && stamp(p.reviewedAt)} {p.reason}</p>
          </div>)}
          {farm && state === "REPORTED" && <>
            <MarketForm fields={{ ...fields, op: "confirm", paymentId: last.id }} className="space-y-3">
              <label className={field}>{tr("When did you receive the money? (IST, blank for now)", "राशि कब मिली? (भारतीय समय, अभी के लिए खाली छोड़ें)")}
                <Input type="datetime-local" name="credited" className="max-w-xs" />
              </label>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" required />
                {tr(`I received the full ${rs(bill.farmerPaise)}.`, `मुझे पूरी राशि ${rs(bill.farmerPaise)} मिल गई है।`)}
              </label>
              <p className={detail}>{tr("Confirming transfers ownership of the weighed cotton to the winning buyer.",
                "पुष्टि करने पर तौली गई कपास का स्वामित्व विजेता खरीदार को मिल जाएगा।")}</p>
              <Button>{tr("Confirm receipt", "प्राप्ति की पुष्टि करें")}</Button>
            </MarketForm>
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-madder">{tr("Missing or incorrect payment?", "भुगतान नहीं मिला या गलत है?")}</summary>
              <MarketForm fields={{ ...fields, op: "dispute", paymentId: last.id }} className="mt-3 flex flex-wrap gap-3">
                <Input className="max-w-md" name="reason" required minLength={2} maxLength={200} aria-label={tr("Dispute reason", "आपत्ति का कारण")} placeholder={tr("Explain the issue", "कारण लिखें")} />
                <Button variant="outline">{tr("Dispute payment", "आपत्ति दर्ज करें")}</Button>
              </MarketForm>
            </details>
          </>}
        </div>}
        {late && <div className="space-y-3 p-5">
          <strong className="text-madder">{tr("24-hour payment deadline passed", "भुगतान की 24 घंटे की समय सीमा बीत गई")}</strong>
          {bill.assessedAt && bill.penaltyPaise !== null ? <p>{tr("Penalty assessed", "निर्धारित जुर्माना")} · {rs(bill.penaltyPaise)} · {bill.penaltyReason} · {stamp(bill.assessedAt)}</p>
            : !bill.receivedAt ? <p className={detail}>{tr("Awaiting farmer confirmation of the actual receipt time.", "किसान की ओर से प्राप्ति के समय की पुष्टि लंबित है।")}</p>
              : officer ? <MarketForm fields={{ ...fields, op: "penalty" }} className="grid items-end gap-3 md:grid-cols-3">
                <label className={field}>{tr("Trader penalty (₹, 0 for waiver)", "व्यापारी जुर्माना (₹, माफ़ी के लिए 0)")}<Input name="amount" type="number" min="0" step="0.01" required /></label>
                <label className={field}>{tr("Reason / order reference", "कारण / आदेश का संदर्भ")}<Input name="reason" minLength={2} maxLength={200} required /></label>
                <Button>{tr("Record assessment", "निर्णय दर्ज करें")}</Button>
              </MarketForm> : <p className={detail}>{tr("Awaiting mandi review", "मंडी की समीक्षा लंबित है")}</p>}
        </div>}
      </>}
    </Card>;
  }

  return <>
    <PageHeader kicker={user.organization.name} title={tr("Weighing & payments", "तौल और भुगतान")}
      action={<><RefreshAuctions /><ButtonLink href="/auctions">{tr("Auctions", "नीलामी")}</ButtonLink></>}>
      {tr("Each award is billed at its winning price. Farmers confirm receipt separately. This page records payments and does not move money.",
        "बिल स्वीकृत बोली पर बनता है। किसान अलग से प्राप्ति की पुष्टि करते हैं। यहाँ केवल रिकॉर्ड दर्ज होता है, पैसा नहीं भेजा जाता।")}
    </PageHeader>
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={statuses.WEIGH} value={sales.filter(a => !a.settlement).length} />
        <Stat label={tr("Unconfirmed", "पुष्टि बाकी")} value={unpaid.length} accent="#bc811d" />
        <Stat label={tr("Overdue", "समय सीमा पार")} value={overdue.length} accent="#a33b2a" />
      </div>
      {admin && <Card className="divide-y divide-line">
        <CardHeader title={tr("Cash limits for future bills", "नए बिलों के लिए नकद सीमा")} />
        {markets.map(m => <details key={m.id} className="p-5">
          <summary className="cursor-pointer font-semibold">{m.name} · {rs(m.cashPolicy?.limitPaise ?? 0)} · {m.cashPolicy?.reference ?? tr("Bank only", "केवल बैंक")}</summary>
          <MarketForm fields={{ module: "settlement", op: "policy", mandiId: m.id }} className="mt-4 grid items-end gap-3 sm:grid-cols-3">
            <label className={field}>{tr("Limit per purchase (₹)", "प्रति खरीद सीमा (₹)")}<Input name="limit" type="number" min="0" step="0.01" required /></label>
            <label className={field}>{tr("Policy reference", "नियम का संदर्भ")}<Input name="policyRef" minLength={2} maxLength={200} required /></label>
            <Button>{tr("Set limit", "सीमा तय करें")}</Button>
          </MarketForm>
        </details>)}
      </Card>}
      {!sales.length && <Card className="p-6"><p>{tr("Award a winning bid in Auctions to begin weighing. Only parties to an award and the network admin can see its bill.",
        "तौल शुरू करने के लिए नीलामी में विजेता बोली स्वीकारें। केवल संबंधित पक्ष और नेटवर्क प्रशासक बिल देख सकते हैं।")}</p></Card>}
      {sales.map(saleCard)}
    </div>
  </>;
}
