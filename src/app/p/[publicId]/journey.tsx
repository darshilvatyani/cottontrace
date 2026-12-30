"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { useLocale } from "@/components/i18n-provider";
import { Button } from "@/components/ui";
import { eventLabel, fieldText, optionLabel, orgLabel } from "@/lib/i18n";
import { tasks } from "@/lib/work";
import type { PassportStory } from "@/lib/passport";

const titles: Record<string, [string, string]> = {
  SEED_LOT: ["Seed and cultivation", "बीज और खेती"],
  HARVEST_LOT: ["Cotton harvest", "कपास की फ़सल"],
  LINT: ["Ginning and cottonseed separation", "जिनिंग और बिनौला अलग करना"],
  BALE: ["Bale pressing", "गठान बनाना"],
  FIBRE_LOT: ["Fibre blending", "रेशों का मिश्रण"],
  YARN_LOT: ["Yarn spinning", "धागे की कताई"],
  FABRIC_ROLL: ["Fabric production", "कपड़े की बुनाई"],
  DYED_FABRIC: ["Dyeing and finishing", "रंगाई और फिनिशिंग"],
  GARMENT_BATCH: ["Cutting and stitching", "कटाई और सिलाई"],
};
const units: Record<string, string> = { staple: " mm", strength: " g/tex", width: " cm", gsm: " GSM", qcPass: "%" };

export function JourneySteps({ story }: { story: PassportStory }) {
  const locale = useLocale();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const [backward, reverse] = useState(true);
  const steps = backward ? [...story.steps].reverse() : story.steps;
  return <div>
    <div className="mb-5 flex flex-wrap gap-2">
      {[true, false].map(back => <Button key={String(back)} aria-pressed={backward === back}
        variant={backward === back ? "primary" : "outline"} onClick={() => reverse(back)}>
        {back ? tr("Garment to seed", "परिधान से बीज तक") : tr("Seed to garment", "बीज से परिधान तक")}
      </Button>)}
    </div>
    <ol className="relative space-y-4 border-l border-line pl-5 sm:pl-9">
      {steps.map((step, i) => {
        const legacyBale = step.type === "BALE" && step.inputs.some(code => story.steps.find(s => s.code === code)?.type === "HARVEST_LOT");
        const title = step.sale ? tr("Mandi auction and purchase", "मंडी नीलामी और खरीदी") :
          step.split ? tr("Lot handoff", "लॉट का हस्तांतरण") :
          legacyBale ? tr("Ginning and pressing", "जिनिंग और प्रेसिंग") : tr(...titles[step.type]);
        return <li id={step.code} key={step.code} className="relative scroll-mt-6 rounded-2xl border border-line bg-card p-4 sm:p-6">
          <span className="absolute -left-9 top-5 grid size-7 place-items-center rounded-full bg-indigo font-mono text-xs text-paper sm:-left-[51px]">{i + 1}</span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-mono text-xs text-muted">
              {step.checked ? <CheckCircle2 className="text-teal" size={15} /> : <CircleAlert className="text-madder" size={15} />}
              {step.code}
            </span>
            <time className="font-mono text-xs text-muted">{step.date}</time>
          </div>
          <h3 className="mt-2 font-display text-2xl leading-tight">{title}</h3>
          {!step.split && <p className="mt-1 text-sm">{step.org} · {step.city}, {step.state}</p>}
          {step.sale && <p className="mt-1 text-sm">{step.sale.name} · {step.sale.city} · {tr("Weighed and payment confirmed", "तौल और भुगतान की पुष्टि")}</p>}
          {!!step.details.length && <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {step.details.map(d => <div key={d.key}>
              <dt className="text-xs text-muted">{fieldText(d.key, d.key, locale).label}</dt>
              <dd className="text-sm font-semibold">{optionLabel(d.value, locale)}{units[d.key]}</dd>
            </div>)}
          </dl>}
          {!!step.entries.length && <div className="mt-4 divide-y divide-line rounded-xl bg-paper-2 px-3">
            {step.entries.map((entry, index) => {
              const task = tasks[entry.type];
              const role = entry.worker ? tr("Worker", "श्रमिक") : tr("Contributor", "योगदानकर्ता");
              return <div key={index} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm">
                <div>
                  <strong>{task?.[locale] ?? (entry.type === "STORED" ? tr("Storage", "भंडारण") : eventLabel(entry.type, locale))}</strong>
                  {entry.method && " · " + tr(entry.method, task.options?.[entry.method] ?? entry.method)}
                  <p className="text-xs text-ink-2">{entry.number && <>{entry.name || role + " " + entry.number} · </>}{entry.org}</p>
                </div>
                <time className="font-mono text-xs text-muted">{entry.day}</time>
              </div>;
            })}
          </div>}
          {step.handoffs.map((h, n) => <div key={n} className="mt-4 border-t border-dashed border-line pt-3 text-sm">
            <div className="flex flex-wrap items-center gap-2 font-semibold">{h.from} <ArrowRight size={14} className="text-madder" /> {h.to}</div>
            <p className="mt-1 text-xs text-muted">{orgLabel(h.type, locale)} · {h.city}, {h.state} · {h.day}</p>
          </div>)}
          {!!step.inputs.length && <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
            {tr("Source lots", "स्रोत लॉट")}
            {step.inputs.map(code => <a key={code} href={"#" + code} className="rounded-full border border-line px-3 py-1.5 font-mono text-indigo hover:underline">{code}</a>)}
          </div>}
        </li>;
      })}
    </ol>
  </div>;
}
