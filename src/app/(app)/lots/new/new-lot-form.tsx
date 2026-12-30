"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, X, ArrowRight } from "lucide-react";
import { createLotAction } from "@/app/actions/lots";
import { Button, Card, Field, Input, Kicker, Select } from "@/components/ui";
import { LotIcon } from "@/components/stage-icon";
import { InfoTip } from "@/components/info-tip";
import { useLocale, useT } from "@/components/i18n-provider";
import { LOT_TYPES, type FieldDef, type LotType } from "@/lib/domain";
import { fieldText, lotHelp, lotLabel, lotPlural, optionLabel, placeholderText, unitLabel, type TFunc } from "@/lib/i18n";
import { cn, fmt } from "@/lib/utils";

type InputLot = { id: string; code: string; type: string; name: string; available: number; unit: string; kgPerUnit: number };

export function NewLotForm({
  types,
  initialType,
  inputs,
  fields,
  preselect,
}: {
  types: LotType[];
  initialType: LotType;
  inputs: InputLot[];
  fields: { id: string; label: string }[];
  preselect?: string;
}) {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const [type, setType] = useState<LotType>(initialType);
  const def = LOT_TYPES[type];
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [season, setSeason] = useState("Kharif 2026");
  const [fieldId, setFieldId] = useState(fields[0]?.id ?? "");
  const [attrs, setAttrs] = useState<Record<string, unknown>>({});
  const [picked, setPicked] = useState<Record<string, string>>(() => {
    const p = inputs.find((i) => i.id === preselect);
    return p ? { [p.id]: String(p.available) } : {};
  });
  const [pending, start] = useTransition();

  const eligible = inputs.filter((i) => def.inputs.includes(i.type as LotType));
  const selected = eligible.filter((i) => picked[i.id] !== undefined);
  const qty = Number(quantity) || 0;
  const inputMass = selected.reduce((s, i) => s + (Number(picked[i.id]) || 0) * i.kgPerUnit, 0);
  const outputMass = type === "GARMENT_BATCH" ? qty * (Number(attrs.weightPerPiece) || 0.18) : qty;
  const ratio = inputMass ? outputMass / inputMass : 0;

  const checks = (() => {
    const list: { label: string; ok: boolean }[] = [
      { label: t("form.checkAuth"), ok: true },
      { label: t("form.checkQty"), ok: qty > 0 },
      { label: t("form.checkName"), ok: name.trim().length >= 2 },
      ...def.attributes
        .filter((a) => a.required)
        .map((a) => ({ label: t("form.checkAttr", { label: fieldText(a.key, a.label, locale).label }), ok: attrs[a.key] !== undefined && attrs[a.key] !== "" })),
    ];
    if (def.inputs.length) {
      list.push({ label: t("form.checkInput"), ok: selected.length > 0 });
      list.push({
        label: t("form.checkAvailable"),
        ok: selected.length > 0 && selected.every((i) => Number(picked[i.id]) > 0 && Number(picked[i.id]) <= i.available + 1e-6),
      });
    }
    if (def.maxYield) list.push({ label: t("form.checkMass", { pct: Math.round(def.maxYield * 100) }), ok: inputMass > 0 && ratio <= def.maxYield });
    return list;
  })();

  function switchType(t: LotType) {
    setType(t);
    setAttrs({});
    setPicked({});
    router.replace(`/lots/new?type=${t}`, { scroll: false });
  }

  function submit() {
    start(async () => {
      const res = await createLotAction({
        type,
        name,
        quantity: qty,
        season: def.org === "FARM" ? season : null,
        fieldId: def.org === "FARM" ? fieldId || null : null,
        attributes: attrs,
        inputs: selected.map((i) => ({ lotId: i.id, quantity: Number(picked[i.id]) })),
      });
      if (!res.ok) {
        toast.error(res.rejected ? t("form.rejected") : t("form.failed"), { description: res.error });
        return;
      }
      toast.success(t("form.sealed", { code: res.data.code, n: res.data.blockNumber }), { description: `tx ${res.data.txHash.slice(0, 16)}…` });
      router.push(`/lots/${res.data.code}`);
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div>
          {types.length > 1 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {types.map((lt) => (
                <button
                  key={lt}
                  onClick={() => switchType(lt)}
                  title={lotHelp(lt, locale)}
                  className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition", lt === type ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-2 hover:border-ink-2")}
                >
                  <LotIcon type={lt} size={17} style={{ color: lt === type ? "#d6a021" : LOT_TYPES[lt].color }} /> {lotLabel(lt, locale)}
                </button>
              ))}
            </div>
          )}
          <p className="flex items-start gap-2 rounded-xl bg-indigo-soft/50 px-3.5 py-2.5 text-sm text-ink-2">
            <span className="mt-0.5 shrink-0" style={{ color: def.color }}><LotIcon type={type} size={16} /></span>
            <span><strong className="font-semibold text-ink">{lotLabel(type, locale)}:</strong> {lotHelp(type, locale)}</span>
          </p>
        </div>

        {def.inputs.length > 0 && (
          <Card className="overflow-hidden">
            <div className="border-b border-line/70 px-5 py-4">
              <Kicker>{t("form.step1")}</Kicker>
              <h3 className="relative flex items-center gap-2 font-display text-lg">
                {t("form.step1Title")} <InfoTip text={t("form.step1Help")} label={t("common.help")} side="bottom" anchor="parent" />
              </h3>
            </div>
            {eligible.length ? (
              <div className="divide-y divide-line/60">
                {eligible.map((i) => {
                  const on = picked[i.id] !== undefined;
                  return (
                    <div key={i.id} className={cn("flex flex-wrap items-center gap-4 px-5 py-3.5 transition", on && "bg-indigo-soft/40")}>
                      <button
                        onClick={() => setPicked((p) => {
                          const n = { ...p };
                          if (on) delete n[i.id];
                          else n[i.id] = String(i.available);
                          return n;
                        })}
                        className={cn("grid size-6 place-items-center rounded-md border-2 transition", on ? "border-indigo bg-indigo text-paper" : "border-line bg-card")}
                        aria-label={t("form.selectLot", { code: i.code })}
                      >
                        {on && <Check size={14} strokeWidth={3} />}
                      </button>
                      <span style={{ color: LOT_TYPES[i.type as LotType].color }}><LotIcon type={i.type} size={20} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[13px] font-bold">{i.code}</div>
                        <div className="truncate text-xs text-muted">{i.name}</div>
                      </div>
                      <div className="text-right text-xs text-muted">
                        {t("form.available")}<br /><span className="font-mono text-sm text-ink">{fmt(i.available, 3)} {i.unit}</span>
                      </div>
                      {on && (
                        <div className="flex w-36 items-center gap-1.5">
                          <Input type="number" step="any" min={0} max={i.available} value={picked[i.id]} onChange={(e) => setPicked((p) => ({ ...p, [i.id]: e.target.value }))} className="h-9 text-right font-mono" />
                          <span className="text-xs text-muted">{i.unit}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-5 py-8 text-sm text-muted">
                {t("form.noInputs", { types: def.inputs.map((it) => lotPlural(it, locale).toLowerCase()).join(" / ") })}{" "}
                {def.inputs.includes("SEED_LOT") ? t("form.seedFirst") : t("form.acceptFirst")}
              </div>
            )}
          </Card>
        )}

        <Card>
          <div className="border-b border-line/70 px-5 py-4">
            <Kicker>{def.inputs.length ? t("form.step2") : ""}{t("form.output")}</Kicker>
            <h3 className="font-display text-lg">{t("form.describe", { type: locale === "hi" ? lotLabel(type, locale) : lotLabel(type, locale).toLowerCase() })}</h3>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <Field className="md:col-span-2" label={t("form.lotName")} help={t("form.lotNameHelp")} helpLabel={t("common.help")}>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("common.example", { x: placeholderName(type) })} />
            </Field>
            <Field
              label={t("form.quantity")}
              hint={t(`unit.${def.unit}`)}
              help={t("form.quantityHelp", { unit: t(`unit.${def.unit}`) })}
              helpLabel={t("common.help")}
            >
              <Input type="number" step="any" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0" className="font-mono" />
            </Field>
            {def.org === "FARM" && (
              <>
                <Field label={t("form.season")} help={t("form.seasonHelp")} helpLabel={t("common.help")}>
                  <Input value={season} onChange={(e) => setSeason(e.target.value)} />
                </Field>
                {fields.length > 0 && (
                  <Field className="md:col-span-2" label={t("form.field")} help={t("form.fieldHelp")} helpLabel={t("common.help")}>
                    <Select value={fieldId} onChange={(e) => setFieldId(e.target.value)}>
                      <option value="">{t("common.none")}</option>
                      {fields.map((f) => (
                        <option key={f.id} value={f.id}>{f.label}</option>
                      ))}
                    </Select>
                  </Field>
                )}
              </>
            )}
            {def.attributes.map((a) => (
              <AttrField key={a.key} def={a} value={attrs[a.key]} onChange={(v) => setAttrs((s) => ({ ...s, [a.key]: v }))} />
            ))}
          </div>
        </Card>
      </div>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <Card className="overflow-hidden">
          <div className="weave px-5 py-4 text-paper">
            <Kicker className="text-paper/60">{t("form.preview")}</Kicker>
            <div className="mt-1 font-display text-xl">LotContract.createLot()</div>
          </div>
          <div className="p-5">
            {def.maxYield ? (
              <YieldGauge t={t} ratio={ratio} expected={def.expectedYield!} cap={def.maxYield} inputMass={inputMass} outputMass={outputMass} />
            ) : (
              <div className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
                {type === "SEED_LOT" ? t("form.seedRoot") : t("form.harvestNote")}
              </div>
            )}
            <ul className="mt-5 space-y-2">
              {checks.map((c) => (
                <li key={c.label} className="flex items-start gap-2 text-sm">
                  <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full", c.ok ? "bg-leaf text-paper" : "bg-madder-soft text-madder")}>
                    {c.ok ? <Check size={11} strokeWidth={3} /> : <X size={11} strokeWidth={3} />}
                  </span>
                  <span className={c.ok ? "text-ink-2" : "text-ink"}>{c.label}</span>
                </li>
              ))}
            </ul>
            <Button onClick={submit} disabled={pending} className="mt-6 h-11 w-full">
              {pending ? t("form.submitting") : t("form.submit")} <ArrowRight size={15} />
            </Button>
            <p className="mt-3 text-center text-[11px] text-muted">{t("form.enforced")}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function placeholderName(t: LotType) {
  return {
    SEED_LOT: "Shankar-6 organic seed — North Plot",
    HARVEST_LOT: "First picking — North Plot",
    LINT: "Loose lint",
    COTTONSEED: "Cottonseed",
    BALE: "Organic lint — press run 16",
    FIBRE_LOT: "Laydown 89",
    YARN_LOT: "Ne 30s combed compact",
    FABRIC_ROLL: "Single jersey 180 GSM",
    DYED_FABRIC: "Madder Red — natural vat",
    GARMENT_BATCH: "The Everyday Tee",
  }[t];
}

function AttrField({ def, value, onChange }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const t = useT();
  const locale = useLocale();
  const text = fieldText(def.key, def.label, locale);
  if (def.type === "boolean")
    return (
      <div className="group/field relative flex items-center justify-between gap-2 rounded-xl border border-line bg-paper/60 px-3 py-2.5 md:self-end">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-2">
          <label htmlFor={`attr-${def.key}`} className="cursor-pointer">{text.label}</label>
          {text.help && <InfoTip text={text.help} label={t("common.help")} anchor="parent" />}
        </span>
        <input id={`attr-${def.key}`} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="size-4 cursor-pointer accent-[#25337a]" />
      </div>
    );
  return (
    <Field
      label={<>{text.label}{def.required && <span className="text-madder"> *</span>}</>}
      hint={unitLabel(def.unit, locale)}
      help={text.help || undefined}
      helpLabel={t("common.help")}
    >
      {def.type === "select" ? (
        <Select value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="">{t("common.select")}</option>
          {def.options!.map((o) => (
            <option key={o} value={o}>{optionLabel(o, locale)}</option>
          ))}
        </Select>
      ) : def.type === "color" ? (
        <div className="flex items-center gap-2">
          <input type="color" value={(value as string) ?? "#27336b"} onChange={(e) => onChange(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-card" />
          <Input value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="#27336b" className="font-mono" />
        </div>
      ) : (
        <Input
          type={def.type === "number" ? "number" : def.type === "date" ? "date" : "text"}
          step="any"
          value={(value as string | number) ?? ""}
          onChange={(e) => onChange(def.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
          placeholder={placeholderText(def.placeholder, locale)}
        />
      )}
    </Field>
  );
}

function YieldGauge({ t, ratio, expected, cap, inputMass, outputMass }: { t: TFunc; ratio: number; expected: number; cap: number; inputMass: number; outputMass: number }) {
  const max = cap * 1.35;
  const angle = (v: number) => Math.PI * (1 - Math.min(v, max) / max);
  const pt = (v: number, r: number) => [100 + r * Math.cos(angle(v)), 100 - r * Math.sin(angle(v))];
  const arc = (a: number, b: number, r: number) => {
    const [x1, y1] = pt(a, r);
    const [x2, y2] = pt(b, r);
    return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const over = ratio > cap;
  const [nx, ny] = pt(ratio, 62);
  const [ex, ey] = pt(expected, 86);
  return (
    <div>
      <div className="relative flex justify-end">
        <InfoTip text={t("gauge.help")} label={t("common.help")} side="bottom" anchor="parent" />
      </div>
      <svg viewBox="0 0 200 116" className="w-full">
        <path d={arc(0, cap, 78)} stroke="#e1e8d3" strokeWidth="14" fill="none" />
        <path d={arc(cap, max, 78)} stroke="#f4dcd3" strokeWidth="14" fill="none" />
        {ratio > 0 && <path d={arc(0, Math.min(ratio, max), 78)} stroke={over ? "#b0412a" : "#56733a"} strokeWidth="14" fill="none" strokeLinecap="round" />}
        <line x1={ex} y1={ey} x2={pt(expected, 70)[0]} y2={pt(expected, 70)[1]} stroke="#1c1a16" strokeWidth="2" />
        <text x={ex} y={ey - 4} textAnchor="middle" className="fill-ink-2 font-mono text-[8px]">{t("gauge.expected", { pct: Math.round(expected * 100) })}</text>
        <line x1="100" y1="100" x2={nx} y2={ny} stroke="#1c1a16" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="100" cy="100" r="5" fill="#1c1a16" />
        <text x="100" y="86" textAnchor="middle" className={cn("font-display text-[22px]", over ? "fill-madder" : "fill-ink")}>
          {ratio ? `${(ratio * 100).toFixed(1)}%` : "—"}
        </text>
      </svg>
      <div className="mt-1 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg bg-paper-2 py-2">
          <div className="font-mono text-[10px] uppercase text-muted">{t("gauge.input")}</div>
          <div className="font-mono text-sm font-bold">{fmt(inputMass, 3)} kg</div>
        </div>
        <div className="rounded-lg bg-paper-2 py-2">
          <div className="font-mono text-[10px] uppercase text-muted">{t("gauge.output")}</div>
          <div className="font-mono text-sm font-bold">{fmt(outputMass, 3)} kg</div>
        </div>
      </div>
      <div className="mt-2 text-center text-xs text-muted">{t("gauge.cap", { pct: Math.round(cap * 100) })}</div>
    </div>
  );
}
