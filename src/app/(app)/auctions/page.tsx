import { redirect } from "next/navigation";
import { Badge, Button, ButtonLink, Card, CardHeader, Input, PageHeader, Stat } from "@/components/ui";
import { getLocale } from "@/lib/i18n-server";
import { requireMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MARKET_ORGS } from "@/lib/domain";
import { auctionEstimate, floorPrice, highestEligible } from "@/lib/auction";
import { licenceState, marketDate } from "@/lib/mandi";
import { MarketForm } from "../mandi/market-form";
import { Assessment, Decision, label, money, moduleFields, RateInfo, Settings } from "./forms";
import { RefreshAuctions } from "./refresh";

export const metadata = { title: "Cotton auctions" };

export default async function AuctionsPage() {
  const user = await requireMember();
  const org = user.organization;
  const admin = user.role === "ADMIN";
  const officer = org.type === "MANDI" && !!org.mandiApprovedAt;
  const farm = org.type === "FARM";
  const buyer = ["GIN", "TRADER"].includes(org.type);
  if (!admin && !MARKET_ORGS.includes(org.type) && user.role !== "AUDITOR") redirect("/dashboard");
  const locale = await getLocale();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const stamp = (date: Date) => date.toLocaleString(tr("en-IN", "hi-IN"), { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const today = marketDate();
  const seats = await prisma.committeeSeat.findMany({ where: { userId: user.id }, select: { mandiId: true } });
  const watches = seats.map(s => s.mandiId);
  const licences = buyer ? await prisma.mandiLicence.findMany({
    where: { applicantId: org.id, status: "VERIFIED", kind: "TRADER", validUntil: { gte: new Date(today) } },
    select: { mandiId: true },
  }) : [];
  const markets = licences.map(l => l.mandiId);
  const currentRate = officer ? await prisma.auctionRate.findFirst({
    where: { mandiId: org.id }, orderBy: { createdAt: "desc" },
  }) : null;
  const party = { select: { name: true, code: true } };
  const waiting = officer ? await prisma.mandiArrival.findMany({
    where: { mandiId: org.id, status: "RECEIVED", auction: null },
    include: { farm: party, lot: party }, orderBy: { receivedAt: "asc" },
  }) : [];
  const auctions = await prisma.auction.findMany({
    where: admin ? {} : { OR: [
      { arrival: { mandiId: { in: officer ? [...watches, org.id] : watches } } },
      ...(farm ? [{ arrival: { farmId: org.id } }] : []),
      ...(buyer ? [
        { arrival: { mandiId: { in: markets } }, status: { in: ["OPEN", "PAUSED"] } },
        { bids: { some: { licence: { applicantId: org.id } } } },
      ] : []),
    ] },
    include: {
      arrival: { include: { farm: party, lot: party, mandi: party } },
      settlement: { select: { actualGrams: true, receivedAt: true } },
      rate: true, notes: { orderBy: { createdAt: "asc" } },
      bids: { orderBy: { pricePaise: "desc" }, include: { licence: {
        select: { kind: true, applicantId: true, applicant: party, status: true, validUntil: true },
      } } },
    },
    orderBy: { createdAt: "desc" },
  });

  const names: Record<string, string> = {
    OPEN: tr("Open", "बोली खुली"), PAUSED: tr("Paused", "स्थगित"), HOLD: tr("Quality hold", "गुणवत्ता जाँच"),
    AWARDED: tr("Awarded", "बोली स्वीकृत"), UNSOLD: tr("Unsold", "बिक्री नहीं हुई"),
    STANDARD: tr("Standard", "सामान्य"), PREMIUM: tr("Premium", "उत्तम"),
    pause: tr("Paused", "स्थगित"), resume: tr("Resumed", "फिर शुरू"), comment: tr("Committee note", "समिति की टिप्पणी"),
    withdraw: tr("Withdrawn", "वापस ली गई"),
  };
  const unit = tr("/q", "/क्विंटल");
  const current = auctions.filter(a => !a.closedAt);
  const history = auctions.filter(a => a.closedAt);
  const noteStyle = "text-sm leading-relaxed text-muted";

  function auctionCard(a: (typeof auctions)[number]) {
    const { arrival, rate, bids, status } = a;
    const manage = officer && arrival.mandiId === org.id;
    const seller = farm && org.id === arrival.farmId;
    const monitor = admin || watches.includes(arrival.mandiId);
    const expired = !!rate && rate.validUntil < new Date(today);
    const live = status === "OPEN" && !expired;
    const best = a.closedAt ? bids.find(b => b.id === a.winningBidId) : highestEligible(bids, today);
    const floor = rate && floorPrice(rate, a.grade);
    const min = Math.max(floor ?? 0, best ? best.pricePaise + 1 : 0);
    const canSettle = status === "AWARDED" && (seller || manage || admin || best?.licence.applicantId === org.id);
    const weighed = canSettle && a.settlement;
    const kg = weighed ? weighed.actualGrams / 1000 : arrival.estimatedKg;
    const amounts = rate && best ? auctionEstimate(kg, best.pricePaise, rate.taxBps) : null;
    const myBid = (b: (typeof bids)[number]) => b.licence.applicantId === org.id;
    const bidder = (b: (typeof bids)[number]) => myBid(b) ? tr("Your bid", "आपकी बोली") : b.licence.applicant.name;
    const decision = (op: string, text: string) => <Decision auctionId={a.id} op={op} text={text} tr={tr} />;
    return <Card key={a.id} id={a.id} className="scroll-mt-8 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-paper-2/50 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={live ? "teal" : a.closedAt ? "indigo" : "turmeric"}>{expired && !a.closedAt ? tr("Rate expired", "दर समाप्त") : names[status]}</Badge>
            <span className="font-mono text-xs">{arrival.lot.code} · #{a.id.slice(-6).toUpperCase()}</span>
          </div>
          <h3 className="mt-2 font-display text-xl">{arrival.mandi.name} · {kg} kg</h3>
          <p className={noteStyle}>{arrival.farm.name} · {names[a.grade]} · {tr("Moisture", "नमी")} {a.moistureBps / 100}%</p>
          <p className={noteStyle}>{tr("Listed", "दर्ज")} {stamp(a.createdAt)}{a.closedAt && <> · {tr("Closed", "समाप्त")} {stamp(a.closedAt)}</>}</p>
        </div>
        {floor && <div>
          <p className={noteStyle}>{best ? (a.winningBidId ? tr("Winning bid", "विजेता बोली") : tr("Highest eligible bid", "सबसे ऊँची मान्य बोली")) : tr("Opening floor", "न्यूनतम बोली")}</p>
          <div className="font-display text-3xl text-indigo">{money(best?.pricePaise ?? floor)}<span className="text-base">{unit}</span></div>
          {best && <p className="text-sm font-semibold">{bidder(best)}</p>}
        </div>}
      </div>
      <div className="space-y-4 p-5">
        {rate && <RateInfo rate={rate} tr={tr} />}
        {expired && !a.closedAt && <p className="text-sm text-madder">{tr("Rate expired. Withdraw this listing and register a fresh arrival.", "दर समाप्त हो गई। नीलामी वापस लेकर नई आवक दर्ज करें।")}</p>}
        {status === "HOLD" && manage && <Assessment arrivalId={arrival.id} rate={currentRate ?? undefined} moisture={a.moistureBps / 100} tr={tr} />}
        {amounts && <div className="rounded-xl bg-teal-soft p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {[[tr("Farmer receives", "किसान को"), amounts.farmer], [tr("Tax paid by trader", "व्यापारी का कर"), amounts.tax], [tr("Trader total", "व्यापारी का कुल भुगतान"), amounts.total]].map(([title, value]) =>
              <div key={title}><div className="text-xs text-ink-2">{title}</div><strong className="text-lg">{money(Number(value))}</strong></div>)}
          </div>
          <p className="mt-2 text-xs text-ink-2">{weighed ? tr("Calculated from actual weight.", "वास्तविक तौल के अनुसार गणना।") : tr("Estimate using arrival weight. Final amounts depend on weighing.", "आवक के अनुमानित वज़न पर गणना। अंतिम राशि तौल के बाद तय होगी।")}</p>
        </div>}
        {live && markets.includes(arrival.mandiId) && <MarketForm fields={{ ...moduleFields, op: "bid", auctionId: a.id }} className="flex flex-wrap items-end gap-3">
          <label className={label}>{tr("Bid in ₹ per quintal", "बोली ₹ प्रति क्विंटल")} · {tr("minimum", "न्यूनतम")} {money(min)}
            <Input name="price" type="number" min={min / 100} step="0.01" max="9999999.99" placeholder={(min / 100).toFixed(2)} required />
          </label>
          <Button>{tr("Place bid", "बोली लगाएँ")}</Button>
        </MarketForm>}
        {live && manage && best && <MarketForm fields={{ ...moduleFields, op: "award", auctionId: a.id, leaderId: best.id }}>
          <Button>{tr("Award highest bid", "सर्वोच्च बोली स्वीकारें")} · {money(best.pricePaise)}{unit}</Button>
        </MarketForm>}
        {canSettle && <ButtonLink href={`/settlements#${a.id}`}>
          {weighed ? weighed.receivedAt ? tr("View receipts", "रसीदें देखें") : tr("View payment", "भुगतान देखें") : tr("Weighing & payments", "तौल और भुगतान")} →
        </ButtonLink>}
        <details className="border-t border-line pt-3">
          <summary className="cursor-pointer text-sm font-semibold">{tr("Bid history", "बोलियों का इतिहास")} ({bids.length})</summary>
          <ol className="mt-2 divide-y divide-line">{bids.map(b => <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>{bidder(b)} · {stamp(b.createdAt)}</span>
            <span>{!a.closedAt && licenceState(b.licence, today) !== "VERIFIED" && <Badge tone="madder">{tr("Ineligible", "अपात्र")}</Badge>} {b.id === a.winningBidId && <Badge tone="teal">{names.AWARDED}</Badge>} <strong>{money(b.pricePaise)}{unit}</strong></span>
          </li>)}</ol>
        </details>
        {a.notes.filter(n => n.text).map(n => <p key={n.id} className="break-words border-l-2 border-turmeric pl-3 text-sm">
          <span className="block text-xs text-muted">{names[n.action]} · {n.author} · {stamp(n.createdAt)}</span>{n.text}
        </p>)}
        {!a.closedAt && <div className="flex flex-wrap gap-4">
          {monitor && status === "OPEN" && decision("pause", tr("Pause auction", "नीलामी रोकें"))}
          {monitor && status === "PAUSED" && decision("resume", tr("Resume bidding", "बोली फिर शुरू करें"))}
          {monitor && decision("comment", tr("Record observation", "टिप्पणी दर्ज करें"))}
          {(seller || manage) && decision("withdraw", tr("Withdraw without sale", "बिना बिक्री वापस लें"))}
        </div>}
      </div>
    </Card>;
  }

  return <>
    <PageHeader kicker={org.name} title={tr("Cotton auctions", "कपास की नीलामी")}
      action={<><RefreshAuctions />{(admin || MARKET_ORGS.includes(org.type)) && <ButtonLink href="/mandi">{tr("Mandi", "मंडी")}</ButtonLink>}</>}>
      {tr("Prices are per quintal (100 kg). Bids refresh every 15 seconds while you’re not editing a form.",
        "दरें प्रति क्विंटल (100 किलो) हैं। फ़ॉर्म भरते समय छोड़कर हर 15 सेकंड में बोलियाँ अपडेट होती हैं।")}
    </PageHeader>
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={tr("Open for bids", "बोली के लिए खुली")} value={current.filter(a => a.status === "OPEN" && a.rate && a.rate.validUntil >= new Date(today)).length} accent="#086960" />
        <Stat label={tr("Paused or held", "स्थगित या रुकी हुई")} value={current.filter(a => ["PAUSED", "HOLD"].includes(a.status)).length} accent="#bc811d" />
        <Stat label={tr("Awarded", "स्वीकृत")} value={history.filter(a => a.status === "AWARDED").length} />
      </div>
      {admin && <Settings tr={tr} />}
      {(admin || watches.length > 0) && <p className={noteStyle}>{tr("Committee monitoring is active. Observations and pause reasons are visible to auction participants.", "समिति निगरानी सक्रिय है। टिप्पणियाँ और रोकने के कारण नीलामी में भाग लेने वालों को दिखेंगे।")}</p>}
      {officer && <Card className="divide-y divide-line">
        <CardHeader title={tr("Awaiting quality assessment", "गुणवत्ता जाँच लंबित")} />
        {!waiting.length && <p className="p-5 text-sm text-muted">{tr("Check in a farmer’s arrival under Mandi to assess cotton.", "जाँच के लिए मंडी में किसान की आवक स्वीकारें।")}</p>}
        {waiting.map(row => <div key={row.id} id={row.id} className="scroll-mt-8 p-5">
          <strong>{row.farm.name} · {row.lot.code} · {row.estimatedKg} kg</strong>
          <p className={noteStyle}>{row.vehicle} · {stamp(row.createdAt)}</p>
          <Assessment arrivalId={row.id} rate={currentRate ?? undefined} tr={tr} />
        </div>)}
      </Card>}
      <h2 className="font-display text-2xl">{tr("Current auctions", "वर्तमान नीलामी")}</h2>
      {buyer && !markets.length && <Card className="p-5">{tr("Submit a trader licence under Mandi. Once verified, you can bid in that market.", "मंडी में व्यापारी लाइसेंस भेजें। सत्यापन के बाद उस मंडी में बोली लगा सकते हैं।")}</Card>}
      {user.role === "AUDITOR" && !watches.length && <Card className="p-5">{tr("Ask the network admin to appoint you to a mandi committee.", "नेटवर्क प्रशासक से मंडी समिति में जोड़ने के लिए कहें।")}</Card>}
      {!current.length && buyer && markets.length > 0 && <p className={noteStyle}>{tr("No lots are open at your licensed mandis. Listings appear after the officer checks in and grades the cotton.", "आपकी मंडियों में अभी कोई बोली खुली नहीं है। मंडी अधिकारी की आवक और गुणवत्ता जाँच के बाद लॉट यहाँ दिखेंगे।")}</p>}
      {!current.length && !buyer && <p className={noteStyle}>{farm ? tr("Register an arrival under Mandi. Your auction appears here after assessment.", "मंडी में आवक दर्ज करें। जाँच के बाद नीलामी यहाँ दिखेगी।") : tr("No current listings for your account.", "आपके खाते में कोई वर्तमान नीलामी नहीं है।")}</p>}
      {current.map(auctionCard)}
      {history.length > 0 && <><h2 className="font-display text-2xl">{tr("Auction history", "नीलामी का इतिहास")}</h2>{history.map(auctionCard)}</>}
    </div>
  </>;
}
