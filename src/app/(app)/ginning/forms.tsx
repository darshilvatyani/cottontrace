"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/i18n-provider";
import { Button, Input, Select } from "@/components/ui";
import { submitGinning } from "@/app/actions/ginning";
import { grades, typicalBale, yieldSummary } from "@/lib/ginning";
import { toGrams } from "@/lib/settlement";
import { fmt } from "@/lib/utils";

export type Material = { id: string; code: string; name: string; available: number; grade: string };
const field = "grid min-w-0 gap-1.5 text-sm font-semibold";
const numberProps = { type: "number", min: "0.001", step: "0.001", inputMode: "decimal" } as const;
const box = "rounded-xl bg-paper-2 p-4 text-sm leading-relaxed";
const grams = (value: string) => toGrams(value, "KG") ?? 0;
const messages: Record<string, string> = {
  "Check available weight": "उपलब्ध वज़न बदल गया है। वज़न जाँचें।",
  "Stock unavailable": "माल अब उपलब्ध नहीं है।",
  "Use one grade per bale": "एक गाँठ में एक ही ग्रेड की रुई चुनें।",
  "Storage changed": "भंडारण स्थान बदल गया है। दोबारा जाँचें।",
  "Choose a different location": "दूसरा भंडारण स्थान चुनें।",
  "A current processor licence from this mandi is required": "इस मंडी का वैध प्रसंस्करण लाइसेंस चाहिए।",
};

function useText() {
  const locale = useLocale();
  return (en: string, hi: string) => locale === "hi" ? hi : en;
}

function Entry({ children, payload, clear, next }: {
  children: ReactNode; payload: (data: FormData) => unknown; clear?: () => void; next?: "press" | "storage";
}) {
  const tr = useText();
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  return <form onSubmit={e => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const record = payload(new FormData(form));
    setCodes([]);
    setError("");
    start(async () => {
      const result = await submitGinning(record);
      if (!result.ok) {
        setError(tr(result.error, messages[result.error] ?? "विवरण जाँचकर दोबारा प्रयास करें।"));
        router.refresh();
        return;
      }
      form.reset();
      clear?.();
      setCodes(result.data);
      router.refresh();
    });
  }}>
    <fieldset disabled={busy} aria-busy={busy} className="min-w-0 space-y-4">{children}</fieldset>
    {error && <p role="alert" className="mt-3 text-sm text-madder">{error}</p>}
    {!!codes.length && <div role="status" className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold text-teal">
      {tr("Recorded", "दर्ज हुआ")}
      {codes.map(code => <Link className="underline" key={code} href={`/lots/${code}`}>{code}</Link>)}
      {next && <Link className="text-indigo" href={`/ginning?view=${next}&from=${codes[0]}`}>
        {next === "press" ? tr("Press lint →", "गाँठ बनाएँ →") : tr("View storage →", "भंडार देखें →")}
      </Link>}
    </div>}
  </form>;
}

function Place() {
  const tr = useText();
  return <label className={field}>{tr("Storage location", "भंडारण स्थान")}
    <Input name="location" required maxLength={80} placeholder={tr("e.g. Shed 2, bay A", "जैसे शेड 2, खंड A")} />
  </label>;
}

export function Separate({ lots, from }: { lots: Material[]; from?: string }) {
  const tr = useText();
  const [selected, choose] = useState(from ?? "");
  const lot = lots.find(l => l.id === selected) ?? lots[0];
  const [raw, setRaw] = useState("");
  const [lint, setLint] = useState("");
  const [seed, setSeed] = useState("");
  const clear = () => { setRaw(""); setLint(""); setSeed(""); };
  const summary = yieldSummary(grams(raw), grams(lint), grams(seed));
  const ready = grams(raw) && grams(lint) && grams(seed);
  const valid = ready && summary.waste >= 0 && grams(lint) * 100 <= grams(raw) * 45;
  return <Entry next="press" clear={clear} payload={f => ({ op: "gin", lotId: lot.id, available: String(lot.available),
    kg: raw, lint, seed, grade: f.get("grade"), location: f.get("location") })}>
    {!lot ? <p>{tr("Accept a raw cotton delivery in Handoffs to begin.", "पहले माल भेजना / लेना में कपास स्वीकार करें।")}</p> : <>
      <label className={field}>{tr("Raw cotton lot", "कच्ची कपास का लॉट")}
        <Select value={lot.id} onChange={e => { choose(e.target.value); clear(); }}>
          {lots.map(l => <option key={l.id} value={l.id}>{l.code} · {l.name} · {fmt(l.available, 3)} kg</option>)}
        </Select>
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={field}>{tr("Raw cotton (kg)", "कपास (किलो)")}
          <Input {...numberProps} max={lot.available} required value={raw} onChange={e => setRaw(e.target.value)} /></label>
        <label className={field}>{tr("Lint (kg)", "रुई (किलो)")}
          <Input {...numberProps} required value={lint} onChange={e => setLint(e.target.value)} /></label>
        <label className={field}>{tr("Cottonseed (kg)", "बिनौला (किलो)")}
          <Input {...numberProps} required value={seed} onChange={e => setSeed(e.target.value)} /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={field}>{tr("Lint grade", "रुई का ग्रेड")}
          <Select name="grade" required defaultValue=""><option value="" disabled>{tr("Select grade", "ग्रेड चुनें")}</option>
            {grades.map(g => <option key={g}>{g}</option>)}</Select></label>
        <Place />
      </div>
      <div className={box} aria-live="polite">
        {!!ready && (valid ? <strong>{tr("Lint", "रुई")} {fmt(summary.lintPct, 2)}% · {tr("Cottonseed", "बिनौला")} {fmt(summary.seedPct, 2)}% · {tr("Waste", "अपशिष्ट")} {fmt(summary.waste / 1000, 3)} kg</strong>
          : <strong className="text-madder">{summary.waste < 0 ? tr("Outputs exceed raw cotton.", "उत्पादन कपास के वज़न से अधिक है।") : tr("Lint exceeds the 45% limit.", "रुई 45% की सीमा से अधिक है।")}</strong>)}
        <p className={valid && summary.unusual ? "text-madder" : "text-muted"}>{tr("Check against typical yields of 30–35% lint and 60–70% cottonseed. The balance is recorded as waste.",
          "सामान्य उपज 30–35% रुई और 60–70% बिनौला है। शेष वज़न अपशिष्ट में दर्ज होगा।")}</p>
      </div>
      <Button disabled={!valid}>{tr("Record ginning", "जिनिंग दर्ज करें")}</Button>
    </>}
  </Entry>;
}

export function Press({ lots, from }: { lots: Material[]; from?: string }) {
  const tr = useText();
  const [grade, setGrade] = useState(lots.find(l => l.code === from || l.id === from)?.grade ?? lots[0]?.grade);
  const [values, setValues] = useState<Record<string, string>>({});
  const availableGrades = grades.filter(g => lots.some(l => l.grade === g));
  const selected = availableGrades.find(g => g === grade) ?? availableGrades[0];
  const sources = lots.filter(l => l.grade === selected);
  const chosen = sources.filter(l => values[l.id]);
  const total = chosen.reduce((sum, l) => sum + grams(values[l.id]), 0);
  return <Entry next="storage" clear={() => setValues({})} payload={f => ({
    op: "press", location: f.get("location"),
    inputs: chosen.map(l => ({ lotId: l.id, available: String(l.available), kg: values[l.id] })),
    ...Object.fromEntries(["staple", "strength", "micronaire", "moisture"].filter(k => f.get(k)).map(k => [k, Number(f.get(k))])),
  })}>
    {!lots.length ? <p>{tr("Record ginning first to make loose lint available.", "पहले जिनिंग दर्ज करके रुई तैयार करें।")}</p> : <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={field}>{tr("Bale grade", "गाँठ का ग्रेड")}
          <Select value={selected} onChange={e => { setGrade(e.target.value); setValues({}); }}>
            {availableGrades.map(g => <option key={g}>{g}</option>)}</Select></label>
        <Place />
      </div>
      <p className="text-sm text-muted">{tr("Enter how much lint to draw from each lot. Leave unused lots blank.", "हर लॉट से ली जाने वाली रुई का वज़न लिखें। अन्य लॉट खाली छोड़ें।")}</p>
      {sources.map(l => <label key={l.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span><strong>{l.code}</strong> · {fmt(l.available, 3)} kg {tr("available", "उपलब्ध")}</span>
        <Input {...numberProps} className="max-w-44" max={l.available} placeholder="kg" value={values[l.id] ?? ""}
          onChange={e => setValues({ ...values, [l.id]: e.target.value })} />
      </label>)}
      <details><summary className="cursor-pointer text-sm font-semibold">{tr("Quality readings (optional)", "गुणवत्ता जाँच (वैकल्पिक)")}</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[["staple", tr("Staple length (mm)", "रेशे की लंबाई (मिमी)")], ["micronaire", tr("Micronaire", "माइक्रोनेयर")],
            ["strength", tr("Strength (g/tex)", "मज़बूती (g/tex)")], ["moisture", tr("Moisture (%)", "नमी (%)")]].map(([k, label]) =>
            <label className={field} key={k}>{label}<Input type="number" min={0} step="any" max={k === "moisture" ? 100 : undefined} name={k} /></label>)}
        </div>
      </details>
      <div className={box} aria-live="polite"><strong>{tr("One bale", "एक गाँठ")} · {selected} · {fmt(total / 1000, 3)} kg</strong>
        <p className={total && !typicalBale(total) ? "text-madder" : "text-muted"}>{tr("Typical weight is 150–175 kg. Check the weight before pressing.", "सामान्य वज़न 150–175 किलो है। गाँठ बनाने से पहले वज़न जाँचें।")}</p>
      </div>
      <Button disabled={!total}>{tr("Press one bale", "एक गाँठ बनाएँ")}</Button>
    </>}
  </Entry>;
}

export function Store({ lotId, available, previous, seed }: { lotId: string; available: number; previous: string; seed: boolean }) {
  const tr = useText();
  return <div className="space-y-4">
    <Entry payload={f => ({ op: "move", lotId, previous, location: f.get("location") })}>
      <div className="flex flex-wrap items-end gap-3"><Place /><Button variant="outline">{tr("Update location", "स्थान बदलें")}</Button></div>
    </Entry>
    {seed && <Entry payload={f => ({ op: "issue", lotId, available: String(available), kg: f.get("kg"), destination: f.get("destination") })}>
      <div className="flex flex-wrap items-end gap-3">
        <label className={field}>{tr("Cottonseed out (kg)", "बिनौला निकासी (किलो)")}<Input {...numberProps} max={available} name="kg" required /></label>
        <label className={field}>{tr("Destination", "गंतव्य")}<Input name="destination" maxLength={80} required /></label>
        <Button variant="outline">{tr("Issue cottonseed", "बिनौला निकालें")}</Button>
      </div>
    </Entry>}
  </div>;
}
