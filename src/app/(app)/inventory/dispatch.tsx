"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";
import { createTransferAction } from "@/app/actions/transfers";
import { useLocale } from "@/components/i18n-provider";
import { auctionEstimate } from "@/lib/auction";
import { rs, toGrams } from "@/lib/settlement";
import { fmt } from "@/lib/utils";

export function Dispatch({ lotId, available, processors }: {
  lotId: string; available: number; processors: { id: string; name: string; city: string }[];
}) {
  const locale = useLocale();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const router = useRouter();
  const [busy, start] = useTransition();
  const [weight, setWeight] = useState("");
  const [price, setPrice] = useState("");
  const grams = toGrams(weight, "KG");
  const kg = (grams ?? 0) / 1000;
  const paise = /^\d{1,7}(\.\d{1,2})?$/.test(price) ? Math.round(Number(price) * 100) : 0;
  const total = auctionEstimate(kg, paise, 0).farmer;
  const valid = total > 0 && kg <= available;
  const field = "grid min-w-0 gap-1.5 text-sm font-semibold";
  return <form onSubmit={e => {
    e.preventDefault();
    if (!valid || busy) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    start(async () => {
      const result = await createTransferAction({ lotId, quantity: kg, price, expectedAvailable: available,
        toOrgId: String(data.get("to")), note: String(data.get("note") || "") });
      if (!result.ok) {
        toast.error(tr(result.error, "माल नहीं भेजा जा सका। उपलब्ध वज़न, भाव और लाइसेंस जाँचें।"));
        router.refresh();
        return;
      }
      form.reset();
      setWeight("");
      setPrice("");
      toast.success(tr("Dispatched. The processor can now accept in Handoffs.", "माल भेजा गया। अब इकाई माल भेजना / लेना में स्वीकार कर सकती है।"));
      router.refresh();
    });
  }}>
    <fieldset className="space-y-4" disabled={busy}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={field + " sm:col-span-2"}>{tr("Receiving processor", "प्राप्तकर्ता जिनिंग इकाई")}
          <Select name="to" defaultValue="" required>
            <option disabled value="">{tr("Choose a licensed processor", "लाइसेंसधारी इकाई चुनें")}</option>
            {processors.map(p => <option key={p.id} value={p.id}>{p.name} · {p.city}</option>)}
          </Select>
        </label>
        <label className={field}>{tr("Dispatch weight (kg)", "भेजा जाने वाला वज़न (किलो)")}
          <Input required type="number" min="0.001" max={available} step="0.001" inputMode="decimal"
            placeholder={String(available)} value={weight} onChange={e => setWeight(e.target.value)} />
        </label>
        <label className={field}>{tr("Sale rate (₹/quintal)", "बिक्री भाव (₹/क्विंटल)")}
          <Input required type="number" min="0.01" max="9999999.99" step="0.01" inputMode="decimal"
            value={price} onChange={e => setPrice(e.target.value)} />
        </label>
      </div>
      <label className={field}>{tr("Vehicle or delivery note (optional)", "वाहन या डिलीवरी विवरण (वैकल्पिक)")}
        <Input name="note" maxLength={300} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm" aria-live="polite">
          {kg > available ? <span className="text-madder">{tr("Exceeds available stock", "उपलब्ध माल से अधिक")}</span>
            : valid ? <><strong className="text-lg text-teal">{rs(total)}</strong> · {fmt(available - kg, 3)} kg {tr("remaining", "शेष")}</>
            : tr("Enter a partial or full weight and sale rate.", "आंशिक या पूरा वज़न और बिक्री भाव लिखें।")}
        </div>
        <Button disabled={busy || !valid}>{tr("Dispatch cotton", "कपास भेजें")} <ArrowRight size={16} /></Button>
      </div>
    </fieldset>
  </form>;
}
