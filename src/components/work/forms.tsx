"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { submitWork } from "@/app/actions/work";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { useLocale } from "@/components/i18n-provider";
import { tasks, tasksFor, type Person, type WorkLot } from "@/lib/work";
import { optionLabel } from "@/lib/i18n";

const field = "grid min-w-0 gap-1.5 text-sm font-semibold";
const hiErrors: Record<string, string> = {
  "Worker is inactive": "श्रमिक अभी निष्क्रिय है।",
  "Choose an assigned, available lot": "आपको सौंपा गया उपलब्ध लॉट चुनें।",
  "Use the recorded sowing date": "पहले दर्ज की गई बुवाई की तारीख चुनें।",
  "Use the recorded sowing type": "पहले दर्ज किया गया बुवाई का प्रकार चुनें।",
  "Sowing cannot follow recorded crop work": "बुवाई की तारीख दर्ज फसल कार्य के बाद नहीं हो सकती।",
  "Activity cannot precede sowing": "इस काम की तारीख बुवाई से पहले नहीं हो सकती।",
  "Work date cannot be in the future": "भविष्य की तारीख मान्य नहीं है।",
  "Worker already linked": "श्रमिक पहले से जुड़ा है।",
};

function useText() {
  const locale = useLocale();
  return (en: string, hi: string) => locale === "hi" ? hi : en;
}

function Form({ children, values, success, reset, className }: {
  children: ReactNode; values: (data: FormData) => unknown; success: string; reset?: boolean; className?: string;
}) {
  const router = useRouter();
  const tr = useText();
  const [busy, start] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  return <form onChange={() => { setMessage(""); setError(""); }} onSubmit={e => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const payload = values(new FormData(form));
    setMessage(""); setError(""); setCode("");
    start(async () => {
      const result = await submitWork(payload);
      if (!result.ok) {
        setError(tr(result.error, hiErrors[result.error] ?? "विवरण जाँचकर दोबारा प्रयास करें।"));
        return;
      }
      if (reset) form.reset();
      setCode(result.data.invite ?? "");
      setMessage(success);
      router.refresh();
    });
  }}>
    <fieldset disabled={busy} className={className ?? "min-w-0 space-y-4"}>{children}</fieldset>
    {error && <p className="mt-2 text-sm text-madder" role="alert">{error}</p>}
    {message && <p className="mt-2 text-sm font-semibold text-teal" role="status">{message}</p>}
    {code && <div className="mt-2 rounded-lg bg-paper-2 p-3 text-sm">
      <code className="block select-all break-all text-base font-bold tracking-wide">{code}</code>
      {tr("Share privately. The worker creates a new account and enters this code on the setup page. It works once for 48 hours. A new code replaces this one.",
        "निजी रूप से साझा करें। श्रमिक नया खाता बनाकर सेटअप पृष्ठ पर यह कोड लिखें। यह 48 घंटे में एक बार मान्य है। नया कोड पुराने को रद्द करता है।")}
    </div>}
  </form>;
}

function Assignment({ lots, selected = [] }: { lots: WorkLot[]; selected?: string[] }) {
  const tr = useText();
  return <div>
    <p className="mb-2 text-sm font-semibold">{tr("Lots the worker can log against", "काम दर्ज करने के लिए श्रमिक के लॉट")}</p>
    <div className="max-h-48 divide-y divide-line overflow-y-auto rounded-xl border border-line">
      {!lots.length && <p className="p-3 text-sm text-muted">{tr("No active lots", "कोई सक्रिय लॉट नहीं है")}</p>}
      {lots.map(l => <label className="flex cursor-pointer gap-3 p-3 text-sm" key={l.id}>
        <input type="checkbox" value={l.id} name="lots" defaultChecked={selected.includes(l.id)} className="size-4 shrink-0 accent-indigo" />
        <span><b>{l.code}</b> · {l.name}</span>
      </label>)}
    </div>
  </div>;
}

export function AddPerson({ lots }: { lots: WorkLot[] }) {
  const tr = useText();
  return <Form reset success={tr("Worker registered. Open their profile below to create a sign-in code.", "श्रमिक दर्ज हुआ। लॉग इन कोड बनाने के लिए नीचे प्रोफ़ाइल खोलें।")}
    values={f => ({ op: "register", name: f.get("name"), job: f.get("job"), lots: f.getAll("lots") })}>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={field}>{tr("Worker name", "श्रमिक का नाम")}<Input name="name" required maxLength={80} /></label>
      <label className={field}>{tr("Type of work", "काम का प्रकार")}<Input name="job" required maxLength={60} /></label>
    </div>
    <Assignment lots={lots} />
    <Button>{tr("Register worker", "श्रमिक दर्ज करें")}</Button>
  </Form>;
}

export function ManagePerson({ person: p, lots }: { person: Person; lots: WorkLot[] }) {
  const tr = useText();
  return <div className="mt-4 space-y-4">
    {p.active && <Form success={tr("Assignments saved", "लॉट सहेजे गए")} values={f => ({ op: "assign", workerId: p.id, lots: f.getAll("lots") })}>
      <Assignment lots={lots} selected={p.assigned} />
      <Button variant="outline">{tr("Save assignments", "लॉट सहेजें")}</Button>
    </Form>}
    {p.active && !p.linked && <Form values={() => ({ op: "invite", workerId: p.id })} success={tr("One-time invitation", "एक बार का आमंत्रण")}>
      <Button variant="ink">{tr("Create sign-in code", "लॉग इन कोड बनाएँ")}</Button>
    </Form>}
    <div className="flex flex-wrap gap-3">
      <Link className="rounded-full bg-paper-2 px-4 py-2 text-sm font-semibold text-indigo" href={`/work?view=history&worker=${p.id}`}>{tr("View contributions", "योगदान देखें")} →</Link>
      <Form values={() => ({ op: "active", workerId: p.id, active: !p.active })} success={tr("Access updated", "अनुमति बदली गई")}>
        <Button variant="outline">{p.active ? tr("Deactivate", "निष्क्रिय करें") : tr("Reactivate", "सक्रिय करें")}</Button>
      </Form>
    </div>
  </div>;
}

export function LogWork({ org, lots, people, from, today, personal }: {
  org: string; lots: WorkLot[]; people: Person[]; from?: string; today: string; personal: boolean;
}) {
  const locale = useLocale();
  const tr = useText();
  const [selected, setSelected] = useState(from);
  const [taskKey, setTask] = useState("");
  const lot = lots.find(l => l.id === selected) ?? lots[0];
  const choices = tasksFor(org, lot.type);
  const key = choices.includes(taskKey) ? taskKey : choices[0];
  const task = tasks[key];
  const sowing = key === "SOWING";
  const method = sowing ? lot.method : "";
  const recordedDate = sowing && lot.sowing;
  return <Form reset success={tr("Work recorded. View it in History.", "काम दर्ज हुआ। इतिहास में देखें।")}
    values={f => ({ op: "record", lotId: lot.id, day: f.get("day"), task: key,
      workerId: personal ? people[0].id : f.get("worker") || undefined, method: f.get("method") ?? "",
      amount: f.get("amount") ?? "", unit: f.get("unit") ?? "", minutes: f.get("minutes") ? Number(f.get("minutes")) : undefined,
      note: f.get("note"), detail: f.get("detail") ?? "" })}>
    <label className={field}>{tr("Lot", "लॉट")}<Select value={lot.id} onChange={e => { setSelected(e.target.value); setTask(""); }}>
      {lots.map(l => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}
    </Select></label>
    {(lot.field || lot.sowing || lot.method) && <p className="rounded-xl bg-paper-2 px-4 py-3 text-sm">
      {[lot.field, lot.method && optionLabel(lot.method, locale), lot.sowing && tr("Sown ", "बुवाई ") + lot.sowing].filter(Boolean).join(" · ")}
    </p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={field}>{tr("Activity", "गतिविधि")}
        <Select value={key} onChange={e => setTask(e.target.value)}>{choices.map(k => <option key={k} value={k}>{tasks[k][locale]}</option>)}</Select>
      </label>
      <label className={field}>{tr("Date of work (IST)", "काम की तारीख (भारतीय समय)")}
        <Input key={lot.id + String(recordedDate)} name="day" type="date" required readOnly={!!recordedDate}
          defaultValue={recordedDate || today} max={today} min={["FIELD_PREP", "PLOUGHING"].includes(key) ? undefined : lot.sowing || undefined} />
      </label>
      {!personal && <label className={field}>{tr("Work done by", "काम किसने किया")}
        <Select name="worker"><option value="">{tr("Myself", "मैंने स्वयं")}</option>
          {people.filter(p => p.active).map(p => <option key={p.id} value={p.id}>{p.name} · {p.job} · #{p.id.slice(-6)}</option>)}</Select>
      </label>}
      <label className={field}>{tr("Minutes worked (optional)", "काम के मिनट (वैकल्पिक)")}<Input type="number" min="1" max="1440" step="1" name="minutes" /></label>
    </div>
    <div className="grid gap-4 sm:grid-cols-2" key={lot.id + key + method}>
      {task.options && <label className={field}>{sowing ? tr("Sowing type", "बुवाई का प्रकार") : tr("Method", "तरीका")}
        <Select name="method" required defaultValue={method}>
          <option disabled value="">{tr("Choose method", "तरीका चुनें")}</option>
          {Object.entries(task.options).map(([value, hi]) => <option key={value} disabled={!!method && method !== value} value={value}>{tr(value, hi)}</option>)}
        </Select>
      </label>}
      {task.detail && <label className={field}>{tr(...task.detail)}<Input name="detail" required maxLength={100} /></label>}
      {task.units && <div className="flex items-end gap-2">
        <label className={field + " flex-1"}>{key === "GERMINATION" ? tr("Germination rate", "अंकुरण दर") : tr("Quantity", "मात्रा")}
          <Input name="amount" required type="number" step="0.001" min={key === "GERMINATION" ? 0 : 0.001} max={key === "GERMINATION" ? 100 : 99999999} /></label>
        <label className={field}>{tr("Unit", "इकाई")}<Select name="unit">{task.units.map(u => <option key={u}>{u}</option>)}</Select></label>
      </div>}
    </div>
    <label className={field}>{tr("Register notes (optional)", "रजिस्टर की टिप्पणी (वैकल्पिक)")}<Textarea name="note" rows={2} maxLength={300} /></label>
    <p className="text-xs text-muted">{key !== "PICKING" ? tr("The lot timeline shows the activity. Only the contributor and supervisor see notes and time.", "लॉट के इतिहास में गतिविधि दिखेगी। टिप्पणी और समय केवल योगदानकर्ता और पर्यवेक्षक देख सकते हैं।") : tr("This updates the lot timeline. Picking records leave stock unchanged. Register the harvest separately.", "यह लॉट के इतिहास में जुड़ता है। तुड़ाई दर्ज करने से स्टॉक नहीं बदलता। फसल अलग से दर्ज करें।")}</p>
    <Button>{tr("Save activity", "गतिविधि सहेजें")}</Button>
  </Form>;
}
