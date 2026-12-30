import type { Sale } from "./settlement-records";
import { isLate, ist, rs } from "./settlement";

export const documents = ["slip", "bill", "receipt"] as const;
export type DocumentKind = typeof documents[number];

const escapeHtml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Standalone, offline and printable. All record values go through escapeHtml.
export function settlementDocument(row: Sale, kind: DocumentKind, locale: "en" | "hi") {
  const { settlement: bill, arrival, winningBid: bid, rate } = row;
  if (!bill || !bid || !rate) return null;
  const paid = bill.payments.find(p => p.status === "CONFIRMED");
  const receipt = kind === "receipt";
  if (receipt && (!paid || !bill.receivedAt)) return null;
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const title = {
    slip: tr("Weighing slip", "तौल पर्ची"),
    bill: tr("Cotton purchase bill", "कपास खरीद बिल"),
    receipt: tr("Farmer payment receipt", "किसान भुगतान रसीद"),
  }[kind];
  const code = (kind === "slip" ? "WS" : receipt ? "PR" : "PB") + "-" + row.id.toUpperCase();
  const kg = bill.actualGrams / 1000;
  const diff = Number((kg - arrival.estimatedKg).toFixed(3));
  const items: [string, string][] = [
    [tr("Mandi", "मंडी"), arrival.mandi.name + " · " + arrival.mandi.code],
    [tr("Seller", "विक्रेता"), arrival.farm.name + " · " + arrival.farm.code],
    [tr("Winning buyer", "विजेता खरीदार"), bid.licence.applicant.name + " · " + bid.licence.applicant.code],
    [tr("Harvest lot", "फसल लॉट"), arrival.lot.code + " · " + arrival.lot.name],
    [tr("Weighed", "तौल का समय"), ist(bill.weighedAt, locale)],
  ];
  if (kind === "slip") items.push(
    [tr("Vehicle", "वाहन"), arrival.vehicle],
    [tr("Moisture", "नमी"), row.moistureBps / 100 + "%"],
    [tr("Estimate", "अनुमान"), arrival.estimatedKg + " kg"],
    [tr("Difference", "अंतर"), (diff > 0 ? "+" : "") + diff + " kg"],
  );
  items.push([tr("Net weight", "शुद्ध वज़न"), kg + " kg · " + bill.actualGrams / 100000 + tr(" quintals", " क्विंटल")]);
  if (kind !== "slip") items.push(
    [tr("Price per quintal", "प्रति क्विंटल भाव"), rs(bid.pricePaise)],
    [tr("Farmer proceeds", "किसान की राशि"), rs(bill.farmerPaise)],
  );
  if (kind === "bill") items.push(
    [tr("Tax payable by trader", "व्यापारी का मंडी कर") + " (" + rate.taxBps / 100 + "%)", rs(bill.taxPaise)],
    [tr("Price schedule", "दर का संदर्भ"), rate.reference],
    [tr("Farmer payment due by", "किसान को भुगतान की समय सीमा"), ist(bill.dueAt, locale)],
    [tr("Total purchase cost", "खरीद का कुल खर्च"), rs(bill.farmerPaise + bill.taxPaise)],
  );
  if (receipt && paid && bill.receivedAt) items.push(
    [tr("Method", "माध्यम"), paid.method === "CASH" ? tr("Cash", "नकद") : paid.method === "BANK" ? tr("Bank transfer", "बैंक हस्तांतरण") : "RTGS"],
    [tr("Reference", "संदर्भ"), paid.reference ?? paid.id],
    [tr("Received", "प्राप्ति का समय"), ist(bill.receivedAt, locale)],
    [tr("Confirmed by farmer", "किसान की पुष्टि"), ist(paid.reviewedAt!, locale)],
    [tr("Timeliness", "समय सीमा"), isLate(bill) ? tr("Late", "विलंबित") : tr("On time", "समय पर")],
    [tr("Amount received", "प्राप्त राशि"), rs(paid.amountPaise)],
  );
  const note = receipt ? tr("Receipt confirmed by the farmer. This is not bank verification.", "किसान द्वारा पुष्टि की गई रसीद। यह बैंक का सत्यापन नहीं है।")
    : kind === "bill" ? tr("The trader pays the mandi tax separately. This bill does not confirm payment.", "मंडी कर व्यापारी अलग से देता है। यह बिल भुगतान की पुष्टि नहीं है।")
    : tr("Net weight entered manually by the winning trader.", "विजेता व्यापारी द्वारा शुद्ध वज़न हाथ से दर्ज किया गया।");
  const demo = arrival.mandi.code === "DEMO-MANDI" || rate.reference.startsWith("DEMO ONLY");
  return `<!DOCTYPE html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${escapeHtml(code)}</title><style>
@page{size:A4;margin:16mm}*{box-sizing:border-box}body{margin:0;background:#f7f5ef;font:15px/1.45 system-ui,sans-serif;color:#18213c}
main{max-width:740px;margin:3vh auto;background:white;border-top:7px solid #26367a;padding:clamp(15px,4vw,38px)}
header{display:flex;align-items:center;justify-content:space-between;color:#25337a;font-weight:700}b{color:#9c3c21}
h1{font:normal 2rem Georgia,serif;margin:22px 0 5px}code{font-size:12px;overflow-wrap:anywhere}
table{border-collapse:collapse;width:100%;table-layout:fixed;margin:20px 0}th,td{padding:9px 4px;border-bottom:1px solid #dededb;overflow-wrap:anywhere}
th{width:41%;text-align:left;font-weight:500;color:#505465}td{text-align:right}tr:last-child>*{color:#106050;font-weight:bold;border-bottom:2px solid #106050}
footer{font-size:13px;color:#56596a}footer code{display:block;margin-top:10px}@media print{body{background:white;font-size:11pt}main{margin:0;padding:12px 0}tr{break-inside:avoid}}
</style></head><body><main><header>CottonTrace ${demo ? "<b>DEMO · उदाहरण</b>" : ""}</header>
<h1>${title}</h1><code>${escapeHtml(code)}</code>
<table>${items.map(([key, value]) => `<tr><th scope="row">${escapeHtml(key)}</th><td>${escapeHtml(value)}</td></tr>`).join("")}</table>
<footer>${note}<code>${tr("Ledger", "लेजर")} · ${escapeHtml(receipt ? paid!.reviewHash! : bill.weighHash)}</code></footer>
</main></body></html>`;
}
