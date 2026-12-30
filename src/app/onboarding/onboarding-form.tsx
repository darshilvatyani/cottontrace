"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { completeOnboardingAction } from "@/app/actions/onboarding";
import { Button, Field, Input, Select } from "@/components/ui";
import { OrgIcon } from "@/components/stage-icon";
import { useLocale, useT } from "@/components/i18n-provider";
import { ORG_TYPES, type OrgType } from "@/lib/domain";
import { orgBlurb, orgLabel } from "@/lib/i18n";
import { PLACES } from "@/lib/places";
import { cn } from "@/lib/utils";

export function OnboardingForm({ orgs }: { orgs: { id: string; name: string; type: string; city: string }[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [orgType, setOrgType] = useState<OrgType>("FARM");
  const [orgName, setOrgName] = useState("");
  const [place, setPlace] = useState("rajkot");
  const [orgId, setOrgId] = useState(orgs[0]?.id ?? "");
  const [pending, start] = useTransition();
  const t = useT();
  const locale = useLocale();

  function submit() {
    start(async () => {
      const res = await completeOnboardingAction(mode === "create" ? { mode, orgType, orgName, place } : { mode, orgId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(t("onb.welcome"));
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="mt-10">
      <div className="inline-flex rounded-full border border-line bg-card p-1">
        {(["create", "join"] as const).map((m) => (
          <button key={m} disabled={m === "join" && !orgs.length} onClick={() => setMode(m)} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", mode === m ? "bg-ink text-paper" : "text-ink-2")}>
            {m === "create" ? t("onb.create") : t("onb.join")}
          </button>
        ))}
      </div>

      {mode === "create" ? (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {(Object.keys(ORG_TYPES) as OrgType[]).map((ot) => {
              const d = ORG_TYPES[ot];
              const active = orgType === ot;
              return (
                <button
                  key={ot}
                  onClick={() => setOrgType(ot)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    active ? "border-ink bg-ink text-paper shadow-lg" : "border-line bg-card hover:-translate-y-0.5 hover:border-ink-2",
                  )}
                >
                  <span className={cn("grid size-10 place-items-center rounded-xl", active ? "bg-turmeric text-ink" : "bg-paper-2")} style={active ? undefined : { color: d.color }}>
                    <OrgIcon type={ot} size={20} />
                  </span>
                  <div className="mt-3 font-semibold">{orgLabel(ot, locale)}</div>
                  <div className={cn("mt-0.5 text-xs", active ? "text-paper/60" : "text-muted")}>{orgBlurb(ot, locale)}</div>
                </button>
              );
            })}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t("onb.orgName")} help={t("onb.orgNameHelp")} helpLabel={t("common.help")}>
              <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={t("onb.orgNamePh")} />
            </Field>
            <Field label={t("onb.location")} help={t("onb.locationHelp")} helpLabel={t("common.help")}>
              <Select value={place} onChange={(e) => setPlace(e.target.value)}>
                {PLACES.map((p) => (
                  <option key={p.key} value={p.key}>{p.city}, {p.state}</option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      ) : (
        <Field hint={t("onb.restricted")} className="mt-8 max-w-md" label={t("onb.organisation")} help={t("onb.organisationHelp")} helpLabel={t("common.help")}>
          <Select value={orgId} onChange={(e) => setOrgId(e.target.value)}>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>{o.name} — {orgLabel(o.type, locale)} · {o.city}</option>
            ))}
          </Select>
        </Field>
      )}

      <Button onClick={submit} disabled={pending || (mode === "create" && orgName.trim().length < 3)} className="mt-8 h-12 px-6">
        {pending ? t("onb.pending") : t("onb.submit")} <ArrowRight size={16} />
      </Button>
    </div>
  );
}
