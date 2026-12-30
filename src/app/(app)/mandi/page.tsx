import { arrivalKg } from "@/lib/settlement";
import { redirect } from "next/navigation";
import { ButtonLink, Badge, Button, Card, CardHeader, Input, PageHeader, Select, Stat } from "@/components/ui";
import { MARKET_ORGS } from "@/lib/domain";
import { getLocale } from "@/lib/i18n-server";
import { licenceState, marketDate } from "@/lib/mandi";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";
import { MarketForm } from "./market-form";

export const metadata = { title: "Mandi" };

export default async function MandiPage() {
  const user = await requireMember();
  const org = user.organization;
  const admin = user.role === "ADMIN";
  if (!admin && !MARKET_ORGS.includes(org.type)) redirect("/dashboard");
  const locale = await getLocale();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const date = (d: Date) => d.toLocaleDateString(tr("en-IN", "hi-IN"), { timeZone: "Asia/Kolkata", dateStyle: "medium" });
  const today = marketDate();
  const mandi = org.type === "MANDI";
  const farm = org.type === "FARM";
  const gin = org.type === "GIN";
  const applicant = gin || org.type === "TRADER";
  const heading = admin ? tr("Mandi approvals", "मंडी अनुमोदन") : mandi ? tr("Mandi dashboard", "मंडी डैशबोर्ड")
    : farm ? tr("Mandi arrivals", "मंडी आवक") : gin ? tr("Mandi licences", "मंडी लाइसेंस") : tr("Trader dashboard", "व्यापारी डैशबोर्ड");
  const header = <PageHeader kicker={org.name + " · " + org.code} title={heading} action={<>{applicant && <ButtonLink variant="outline" href="/inventory">{tr("Cotton inventory", "कपास का स्टॉक")}</ButtonLink>}<ButtonLink href="/auctions">{tr("Auctions", "नीलामी")} →</ButtonLink></>} />;
  const empty = (message: string) => <p className="p-5 text-sm text-muted">{message}</p>;
  const row = "flex flex-wrap items-center justify-between gap-4 p-5";
  const label = "grid min-w-0 gap-1.5 text-sm font-semibold";
  const detail = "mt-1 text-sm text-muted";
  const statusNames: Record<string, string> = {
    PENDING: tr("Pending", "लंबित"), VERIFIED: tr("Verified", "सत्यापित"), REJECTED: tr("Rejected", "अस्वीकृत"),
    REVOKED: tr("Revoked", "निरस्त"), EXPIRED: tr("Expired", "समाप्त"), RECEIVED: tr("Received", "प्राप्त"),
    CLOSED: tr("Closed", "बंद"), CANCELLED: tr("Cancelled", "रद्द"),
  };
  const badge = (status: string) => <Badge tone={status === "PENDING" ? "turmeric" : ["RECEIVED", "VERIFIED"].includes(status) ? "teal" : "neutral"}>{statusNames[status]}</Badge>;

  if (mandi && !org.mandiApprovedAt) return <>{header}<Card>
    <CardHeader title={tr("Awaiting network approval", "नेटवर्क की स्वीकृति लंबित है")} />
    {empty(tr("Share your organisation code with the network admin for verification. Once approved, farmers and traders can select your mandi.",
      "सत्यापन के लिए अपना संस्था कोड नेटवर्क प्रशासक को दें। स्वीकृति के बाद किसान और व्यापारी आपकी मंडी चुन सकेंगे।"))}
  </Card></>;

  const markets = mandi ? [] : await prisma.organization.findMany({
    where: { type: "MANDI", ...(admin ? {} : { mandiApprovedAt: { not: null } }) },
    orderBy: { name: "asc" },
    select: { id: true, name: true, code: true, city: true, state: true, mandiApprovedAt: true },
  });
  if (admin) return <>{header}<Card className="divide-y divide-line">
    <CardHeader title={tr("Registered mandis", "पंजीकृत मंडियाँ")} />
    {!markets.length && empty(tr("No mandis registered yet.", "अभी कोई मंडी पंजीकृत नहीं है।"))}
    {markets.map(m => <div key={m.id} className={row}>
      <div><strong>{m.name}</strong><p className={detail}>{m.code} · {m.city}, {m.state}</p></div>
      {m.mandiApprovedAt ? badge("VERIFIED") :
        <MarketForm fields={{ op: "approveMandi", mandiId: m.id }}>
          <Button>{tr("Approve mandi", "मंडी स्वीकृत करें")}</Button>
        </MarketForm>}
    </div>)}
  </Card></>;

  const party = { select: { name: true, code: true } };
  const licences = farm ? [] : await prisma.mandiLicence.findMany({
    where: mandi ? { mandiId: org.id } : { applicantId: org.id },
    include: { applicant: party, mandi: party }, orderBy: { createdAt: "desc" },
  });
  const arrivals = applicant ? [] : await prisma.mandiArrival.findMany({
    where: mandi ? { mandiId: org.id } : { farmId: org.id },
    include: { auction: { select: { id: true, settlement: { select: { actualGrams: true } } } }, farm: party, mandi: party, lot: { select: { code: true } } }, orderBy: { createdAt: "desc" },
  });
  const lots = farm ? await prisma.lot.findMany({
    where: { ownerId: org.id, status: "ACTIVE", type: "HARVEST_LOT", available: { gt: 0 } },
    select: { id: true, code: true, available: true },
  }) : [];
  const open = arrivals.filter(a => ["PENDING", "RECEIVED"].includes(a.status));
  const remaining = lots.map(lot => ({
    ...lot, kg: Number((lot.available - open.filter(a => a.lotId === lot.id).reduce((sum, a) => sum + arrivalKg(a), 0)).toFixed(3)),
  })).filter(l => l.kg > 0);
  const count = (status: string) => licences.filter(l => licenceState(l, today) === status).length;
  const trader = tr("Trader", "व्यापारी");
  const processor = tr("Processor", "प्रसंस्करण इकाई");
  const marketSelect = <label className={label}>{tr("Mandi", "मंडी")}
    <Select name="mandiId" required defaultValue="">
      <option value="" disabled>{tr("Choose a mandi", "मंडी चुनें")}</option>
      {markets.map(m => <option key={m.id} value={m.id}>{m.name} · {m.city} · {m.code}</option>)}
    </Select>
  </label>;
  const formGrid = "grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4";
  return <>{header}
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {!mandi && <Stat label={tr("Approved mandis", "स्वीकृत मंडियाँ")} value={markets.length} />}
        {!farm && <>
          <Stat label={tr("Pending licences", "लंबित लाइसेंस")} value={count("PENDING")} accent="#bc811d" />
          <Stat label={tr("Verified licences", "सत्यापित लाइसेंस")} value={count("VERIFIED")} accent="#086960" />
        </>}
        {!applicant && <Stat label={tr("Open arrivals", "चालू आवक")} value={open.length} />}
        {farm && <Stat label={tr("Open quantity", "चालू मात्रा")} value={Number(open.reduce((s, a) => s + arrivalKg(a), 0).toFixed(3))} unit="kg" />}
      </div>

      {!mandi && <Card>
        <CardHeader title={farm ? tr("Register a cotton arrival", "कपास की आवक दर्ज करें") : tr("Submit a licence for verification", "सत्यापन के लिए लाइसेंस भेजें")} />
        {!markets.length ? empty(tr("No approved mandi yet. A network admin must approve a mandi first.", "अभी कोई स्वीकृत मंडी नहीं है। पहले नेटवर्क प्रशासक की मंज़ूरी चाहिए।"))
          : farm && !remaining.length ? empty(tr("No available harvest. Register a harvest lot or check your open arrivals.", "उपलब्ध फसल नहीं है। कटाई का लॉट दर्ज करें या चालू आवक देखें।"))
          : farm ? <MarketForm fields={{ op: "arrive" }} className={formGrid}>
            {marketSelect}
            <label className={label}>{tr("Harvest available", "उपलब्ध फसल")}
              <Select name="lotId" required>{remaining.map(l => <option key={l.id} value={l.id}>{l.code} · {l.kg} kg</option>)}</Select>
            </label>
            <label className={label}>{tr("Estimated kg", "अनुमानित किलो")}<Input name="estimatedKg" type="number" min="0.001" step="0.001" required /></label>
            <label className={label}>{tr("Vehicle details", "वाहन विवरण")}<Input name="vehicle" placeholder={tr("Cart or vehicle number", "बैलगाड़ी या वाहन नंबर")} minLength={2} maxLength={100} required /></label>
            <div className="col-span-full flex flex-wrap items-center gap-3">
              <Button>{tr("Register arrival", "आवक दर्ज करें")}</Button>
              <p className="text-sm text-muted">{tr("Estimates do not transfer ownership or deduct stock.", "अनुमान से स्वामित्व या भंडार नहीं बदलता।")}</p>
            </div>
          </MarketForm> : <MarketForm fields={{ op: "apply" }} className={formGrid}>
            {marketSelect}
            <label className={label}>{tr("Licence type", "लाइसेंस प्रकार")}
              <Select name="kind"><option value="TRADER">{trader}</option>{gin && <option value="PROCESSOR">{processor}</option>}</Select>
            </label>
            <label className={label}>{tr("Licence number", "लाइसेंस नंबर")}<Input name="number" minLength={2} maxLength={50} required /></label>
            <label className={label}>{tr("Valid through", "वैधता तिथि")}<Input name="validUntil" type="date" min={today} required /></label>
            <div className="col-span-full"><Button>{tr("Submit licence", "लाइसेंस भेजें")}</Button></div>
          </MarketForm>}
      </Card>}

      {!applicant && <Card className="divide-y divide-line">
        <CardHeader title={tr("Arrival register", "आवक रजिस्टर")} />
        {!arrivals.length && empty(tr("No arrivals yet.", "अभी कोई आवक नहीं है।"))}
        {arrivals.map(a => {
          const other = farm ? a.mandi : a.farm;
          const receive = a.status === "PENDING";
          return <div key={a.id} className={row}>
            <div><strong>{other.name} · {arrivalKg(a)} kg</strong> {a.auction?.settlement && <Badge tone="indigo">{tr("Weighed", "तौल हुई")}</Badge>} {badge(a.status)}
              <p className={detail}>{a.lot.code} · {a.vehicle} · {date(a.createdAt)}</p>
            </div>
            {a.auction && <ButtonLink variant="outline" href={`/auctions#${a.auction.id}`}>{tr("View auction", "नीलामी देखें")}</ButtonLink>}
            {mandi && !a.auction && a.status === "RECEIVED" && <ButtonLink href={`/auctions#${a.id}`}>{tr("Assess quality", "गुणवत्ता जाँचें")}</ButtonLink>}
            {!a.auction && (receive || (mandi && a.status === "RECEIVED")) &&
              <MarketForm fields={{ op: "updateArrival", id: a.id, status: farm ? "CANCELLED" : receive ? "RECEIVED" : "CLOSED" }}>
                <Button variant={farm || !receive ? "outline" : "primary"}>{farm ? tr("Cancel", "रद्द करें") : receive ? tr("Check in", "आवक स्वीकारें") : tr("Close visit", "आवक बंद करें")}</Button>
              </MarketForm>}
          </div>;
        })}
      </Card>}

      {!farm && <Card className="divide-y divide-line">
        <CardHeader title={tr("Licence register", "लाइसेंस रजिस्टर")} />
        {!licences.length && empty(tr("No submissions yet.", "अभी कोई आवेदन नहीं है।"))}
        {licences.map(l => {
          const other = mandi ? l.applicant : l.mandi;
          const state = licenceState(l, today);
          const pending = state === "PENDING";
          return <div key={l.id} className={row}>
            <div className="min-w-0 break-words"><strong>{other.name} · {other.code}</strong> {badge(state)}
              <p className={detail}>{l.kind === "TRADER" ? trader : processor} · {l.number} · {tr("Valid through", "वैधता तिथि")} {date(l.validUntil)}</p>
              {l.reason && <p className="mt-2 text-sm text-madder">{l.reason}</p>}
            </div>
            {mandi && (pending || state === "VERIFIED") && <div className="flex flex-wrap items-center gap-3">
              {pending && <MarketForm fields={{ op: "review", id: l.id, decision: "VERIFIED" }}><Button>{tr("Verify", "सत्यापित करें")}</Button></MarketForm>}
              <MarketForm fields={{ op: "review", id: l.id, decision: pending ? "REJECTED" : "REVOKED" }} className="flex items-center gap-2">
                <Input name="reason" className="max-w-48" aria-label={tr("Reason", "कारण")} placeholder={tr("Reason", "कारण")} maxLength={200} required />
                <Button variant="outline">{pending ? tr("Reject", "अस्वीकारें") : tr("Revoke", "निरस्त करें")}</Button>
              </MarketForm>
            </div>}
          </div>;
        })}
      </Card>}
    </div>
  </>;
}
