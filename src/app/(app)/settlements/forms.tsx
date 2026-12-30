"use client";

import { useState } from "react";
import { useLocale } from "@/components/i18n-provider";
import { Button, Input, Select } from "@/components/ui";
import { auctionEstimate } from "@/lib/auction";
import { rs, toGrams } from "@/lib/settlement";
import { MarketForm } from "../mandi/market-form";

const field = "grid min-w-0 gap-1.5 text-sm font-semibold";
function useText() {
  const locale = useLocale();
  return (en: string, hi: string) => locale === "hi" ? hi : en;
}

export function WeighForm({ auctionId, estimatedKg, price, taxBps }: {
  auctionId: string; estimatedKg: number; price: number; taxBps: number;
}) {
  const tr = useText();
  const [weight, setWeight] = useState("");
  const [unit, setUnit] = useState<"KG" | "Q">("KG");
  const grams = toGrams(weight, unit);
  const kg = (grams ?? 0) / 1000;
  const change = Number((kg - estimatedKg).toFixed(3));
  const amounts = auctionEstimate(kg, price, taxBps);
  return <MarketForm fields={{ module: "settlement", op: "weigh", auctionId }} className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={field}>{tr("Actual net cotton weight", "कपास का वास्तविक शुद्ध वज़न")}
        <Input name="weight" inputMode="decimal" type="number" min={unit === "KG" ? "0.001" : "0.00001"} step={unit === "KG" ? "0.001" : "0.00001"}
          required value={weight} onChange={e => setWeight(e.target.value)} />
      </label>
      <label className={field}>{tr("Weight unit", "वज़न की इकाई")}
        <Select name="unit" value={unit} onChange={e => {
          const next = e.target.value === "KG" ? "KG" : "Q";
          setWeight(grams ? String(grams / (next === "KG" ? 1000 : 100000)) : "");
          setUnit(next);
        }}>
          <option value="KG">{tr("Kilograms (kg)", "किलोग्राम")}</option>
          <option value="Q">{tr("Quintals (100 kg)", "क्विंटल (100 किलो)")}</option>
        </Select>
      </label>
    </div>
    {grams && <div className="space-y-2 rounded-xl bg-paper-2 p-4 text-sm">
      <strong>{kg} kg · {grams / 100000} {tr("quintals", "क्विंटल")} · {change > 0 ? "+" : ""}{change} kg {tr("vs estimate", "अनुमान से अंतर")}</strong>
      <p>{tr("Farmer", "किसान")} {rs(amounts.farmer)} · {tr("Tax", "कर")} {rs(amounts.tax)} · {tr("Trader total", "व्यापारी का कुल")} {rs(amounts.total)}</p>
      <label className="flex items-start gap-2" key={grams}>
        <input type="checkbox" required className="mt-1" />
        {tr("I checked the net weight. Saving locks the bill and starts the 24-hour payment period.",
          "मैंने शुद्ध वज़न जाँच लिया है। सहेजने पर बिल अंतिम हो जाएगा और भुगतान के लिए 24 घंटे शुरू होंगे।")}
      </label>
    </div>}
    <Button disabled={!grams || !amounts.farmer}>{tr("Issue weighing slip", "तौल पर्ची जारी करें")}</Button>
  </MarketForm>;
}

export function PaymentForm({ auctionId, amount, cashAllowed, previous }: {
  auctionId: string; amount: string; cashAllowed: boolean; previous: string;
}) {
  const tr = useText();
  const [method, setMethod] = useState("BANK");
  return <MarketForm fields={{ module: "settlement", op: "report", auctionId, previous }} className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={field}>{tr("Payment method", "भुगतान का तरीका")}
        <Select name="method" value={method} onChange={e => setMethod(e.target.value)}>
          <option value="BANK">{tr("Bank transfer", "बैंक हस्तांतरण")}</option>
          <option value="RTGS">RTGS</option>
          <option value="CASH" disabled={!cashAllowed}>{tr("Cash", "नकद")}</option>
        </Select>
      </label>
      {method !== "CASH" && <label className={field}>{tr("Transfer reference / UTR", "बैंक संदर्भ / UTR")}
        <Input name="bankRef" required minLength={3} maxLength={80} autoComplete="off" />
      </label>}
    </div>
    <label className="flex items-start gap-2 text-sm" key={method}><input type="checkbox" className="mt-1" required />
      {tr(`I already paid the farmer ${amount}. This only records the payment.`, `मैं किसान को ${amount} दे चुका हूँ। यहाँ केवल भुगतान का रिकॉर्ड दर्ज होगा।`)}
    </label>
    <Button>{tr("Record payment", "भुगतान दर्ज करें")}</Button>
  </MarketForm>;
}
