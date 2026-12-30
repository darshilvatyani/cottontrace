import { Badge, Button, Card, CardHeader, Input, Select } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import type { AuctionRate } from "@/generated/prisma/client";
import { marketDate } from "@/lib/mandi";
import { MarketForm } from "../mandi/market-form";

export type Translate = (en: string, hi: string) => string;
export const money = (paise: number) => (paise / 100).toLocaleString("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: paise % 100 ? 2 : 0,
});
export const label = "grid min-w-0 gap-1.5 text-sm font-semibold";
const grid = "grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3";
export const moduleFields = { module: "auction" };

export function RateInfo({ rate, tr }: { rate: AuctionRate; tr: Translate }) {
  return <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
    <Badge tone="indigo">{tr("MSP", "समर्थन मूल्य")} {money(rate.mspPaise)}/{tr("q", "क्विंटल")}</Badge>
    <Badge tone="teal">{tr("Premium", "अतिरिक्त")} +{money(rate.premiumPaise)}/{tr("q", "क्विंटल")}</Badge>
    <Badge>{tr("Trader tax", "व्यापारी कर")} {rate.taxBps / 100}%</Badge>
    <span className="break-all">{rate.reference} · {tr("Through", "अंतिम तिथि")} {rate.validUntil.toISOString().slice(0, 10)}</span>
  </div>;
}

export async function Settings({ tr }: { tr: Translate }) {
  const markets = await prisma.organization.findMany({
    where: { type: "MANDI", mandiApprovedAt: { not: null } }, orderBy: { name: "asc" },
    include: { rates: { orderBy: { createdAt: "desc" }, take: 1 }, committee: { include: { user: { select: { name: true } } } } },
  });
  if (!markets.length) return <Card className="p-5">{tr("Approve a mandi first.", "पहले मंडी को स्वीकृति दें।")}</Card>;
  return <Card className="divide-y divide-line">
    <CardHeader title={tr("Rates & committee", "दरें और समिति")} />
    {markets.map(m => {
      const fields = { ...moduleFields, mandiId: m.id };
      return <details key={m.id} className="p-5">
        <summary className="cursor-pointer font-semibold">{m.name} · {m.code} · {m.committee.length} {tr(m.committee.length === 1 ? "member" : "members", "सदस्य")}</summary>
        <div className="mt-4 space-y-4">
          {m.rates[0] && <RateInfo tr={tr} rate={m.rates[0]} />}
          <p className="text-sm text-muted">{tr("Use the applicable price notice. Changing rates affects new listings only. Prices are per 100 kg.",
            "लागू दर आदेश के अनुसार प्रति 100 किलो की दर भरें। बदलाव केवल नई नीलामी पर लागू होगा।")}</p>
          <MarketForm fields={{ ...fields, op: "rates" }} className={grid}>
            <label className={label}>{tr("Season & rate reference", "सीज़न और दर का संदर्भ")}<Input name="reference" minLength={2} maxLength={240} required /></label>
            <label className={label}>{tr("MSP (₹/q)", "समर्थन मूल्य (₹/क्विंटल)")}<Input name="msp" type="number" min="0.01" max="9999999.99" step="0.01" required /></label>
            <label className={label}>{tr("Quality premium (₹/q)", "गुणवत्ता बोनस (₹/क्विंटल)")}<Input name="premium" type="number" min="0.01" max="9999999.99" step="0.01" required /></label>
            <label className={label}>{tr("Mandi tax (%)", "मंडी कर (%)")}<Input name="tax" type="number" min="0" max="100" step="0.01" required /></label>
            <label className={label}>{tr("Valid through", "वैधता तिथि")}<Input name="validUntil" type="date" min={marketDate()} required /></label>
            <Button>{tr("Publish rates", "दरें लागू करें")}</Button>
          </MarketForm>
          <h3 className="border-t border-line pt-4 font-semibold">{tr("Monitoring committee", "निगरानी समिति")}</h3>
          {m.committee.map(seat => <div key={seat.userId} className="flex items-center justify-between gap-2">
            <span>{seat.user.name} · {seat.group === "FARM" ? tr("Farmers", "किसान") : seat.group === "MANDI" ? tr("Mandi", "मंडी") : tr("District", "ज़िला")}</span>
            <MarketForm fields={{ ...fields, op: "remove", userId: seat.userId }}><Button variant="outline">{tr("Remove", "हटाएँ")}</Button></MarketForm>
          </div>)}
          <MarketForm fields={{ ...fields, op: "appoint" }} className={grid}>
            <label className={label}>{tr("Member email", "सदस्य का ईमेल")}<Input name="email" type="email" required /></label>
            <label className={label}>{tr("Representing", "प्रतिनिधित्व")}
              <Select name="group">
                <option value="FARM">{tr("Farmers", "किसान")}</option>
                <option value="MANDI">{tr("Mandi officer", "मंडी अधिकारी")}</option>
                <option value="DISTRICT">{tr("District (auditor)", "ज़िला (ऑडिटर)")}</option>
              </Select>
            </label>
            <Button variant="ink">{tr("Appoint member", "सदस्य जोड़ें")}</Button>
          </MarketForm>
        </div>
      </details>;
    })}
  </Card>;
}

export function Assessment({ arrivalId, rate, tr, moisture }: {
  arrivalId: string; rate?: AuctionRate; tr: Translate; moisture?: number;
}) {
  const ready = rate && rate.validUntil >= new Date(marketDate());
  return <div className="mt-4 space-y-3">
    {ready ? <RateInfo rate={rate} tr={tr} /> : <p className="text-sm text-madder">{tr("Ask the admin to publish a current MSP before opening bids.", "बोली खोलने से पहले प्रशासक से वर्तमान दर लागू करवाएँ।")}</p>}
    <MarketForm fields={{ ...moduleFields, op: "list", arrivalId, rateId: rate?.id ?? "" }} className={grid}>
      <label className={label}>{tr("Quality decision", "गुणवत्ता का निर्णय")}
        <Select name="grade" defaultValue="">
          <option value="" disabled>{tr("Choose grade", "श्रेणी चुनें")}</option>
          <option value="STANDARD" disabled={!ready}>{tr("Standard · MSP", "सामान्य · समर्थन मूल्य")}</option>
          <option value="PREMIUM" disabled={!ready}>{tr("Premium · MSP + premium", "उत्तम · समर्थन मूल्य + बोनस")}</option>
          <option value="HOLD">{tr("Poor quality · hold", "खराब गुणवत्ता · रोकें")}</option>
        </Select>
      </label>
      <label className={label}>{tr("Moisture (%)", "नमी (%)")}<Input name="moisture" defaultValue={moisture} type="number" min="0" max="100" step="0.01" required /></label>
      <label className={label}>{tr("Notes (required for hold)", "टिप्पणी (रोकने के लिए ज़रूरी)")}<Input name="note" maxLength={240} /></label>
      <Button>{tr("Open bidding or hold", "बोली खोलें या रोकें")}</Button>
    </MarketForm>
  </div>;
}

export function Decision({ auctionId, op, text, tr }: { auctionId: string; op: string; text: string; tr: Translate }) {
  return <details>
    <summary className="cursor-pointer text-sm font-semibold text-indigo">{text}</summary>
    <MarketForm fields={{ ...moduleFields, auctionId, op }} className="mt-2 flex flex-wrap gap-2">
      <Input className="w-auto min-w-0 flex-1" aria-label={text} name="note" minLength={2} maxLength={240} required placeholder={tr("Reason or comment", "कारण या टिप्पणी")} />
      <Button variant="outline">{tr("Confirm", "पुष्टि करें")}</Button>
    </MarketForm>
  </details>;
}
