import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, ButtonLink, Card, CardHeader, Empty, PageHeader, Stat } from "@/components/ui";
import { safeJson } from "@/lib/domain";
import { storageOrgs, storageTypes, stockAge } from "@/lib/ginning";
import { lotLabel } from "@/lib/i18n";
import { getT } from "@/lib/i18n-server";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";
import { ist } from "@/lib/settlement";
import { fmt, msAgo } from "@/lib/utils";
import { Press, Separate, Store } from "./forms";

export const metadata = { title: "Ginning & storage" };
const link = "font-mono text-sm font-semibold text-indigo hover:underline";
const kg = (n: number) => fmt(n, 3) + " kg";

export default async function GinningPage({ searchParams }: { searchParams: Promise<{ view?: string; from?: string }> }) {
  const { organization: org } = await requireMember();
  if (!storageOrgs.includes(org.type)) redirect("/dashboard");
  const gin = org.type === "GIN";
  const { locale, t } = await getT();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const { view, from } = await searchParams;
  const tabs = [
    ...(gin ? [["gin", tr("Separate cotton", "जिनिंग")], ["press", tr("Press a bale", "गाँठ बनाएँ")]] : []),
    ["storage", tr("Storage", "भंडार")],
    ...(gin ? [["runs", tr("Run history", "जिनिंग इतिहास")]] : []),
  ];
  const active = tabs.find(([key]) => key === view)?.[0] ?? tabs[0][0];
  const now = msAgo(0);
  const lots = await prisma.lot.findMany({
    where: { ownerId: org.id, status: "ACTIVE", available: { gt: 0 },
      type: { in: gin ? ["HARVEST_LOT", ...storageTypes] : ["BALE"] } },
    select: { id: true, name: true, code: true, type: true, attributes: true, available: true, createdAt: true,
      events: { where: { orgId: org.id, type: { in: ["STORED", "SEED_OUT", "TRANSFER_RECEIVED"] } },
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }] } },
    orderBy: { createdAt: "asc" },
  });
  const group = (type: string) => lots.filter(l => l.type === type);
  const materials = (type: string) => group(type).map(({ id, code, name, available, attributes }) =>
    ({ id, code, name, available, grade: String(safeJson(attributes).grade ?? "") }));
  const raw = materials("HARVEST_LOT");
  const lint = materials("LINT");
  const stored = lots.filter(l => storageTypes.includes(l.type));
  const runs = active === "runs" ? await prisma.lot.findMany({
    where: { creatorId: org.id, type: { in: ["LINT", "BALE"] }, code: { not: { contains: "-S" } } },
    include: { parents: { include: { parent: { select: { code: true } } } } },
    orderBy: { createdAt: "desc" },
  }) : [];
  const labels = { HARVEST_LOT: tr("Raw cotton", "कपास"), LINT: tr("Loose lint", "खुली रुई"), COTTONSEED: tr("Cottonseed", "बिनौला"), BALE: tr("Stored bales", "भंडारित गाँठें") };
  return <>
    <PageHeader kicker={org.name} title={gin ? tr("Ginning & storage", "जिनिंग और भंडारण") : tr("Bale storage", "गाँठ भंडारण")}
      action={<ButtonLink href="/transfers" variant="outline">{t("nav.handoffs")}</ButtonLink>}>
      {gin ? tr("Separate raw cotton, then press lint of the same grade. Each bale has its own lot code.",
        "कपास से रुई और बिनौला अलग करें। एक ही ग्रेड की रुई से गाँठ बनाएँ। हर गाँठ का अलग लॉट कोड होगा।")
        : tr("Track your bales by location and age. Open a lot to arrange a handoff.", "गाँठों का स्थान और आयु देखें। माल भेजने के लिए लॉट खोलें।")}
    </PageHeader>
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(labels).filter(([type]) => gin || type === "BALE").map(([type, label], i) =>
          <Stat key={type} label={label} value={fmt(group(type).reduce((n, l) => n + l.available, 0), 3)}
            unit="kg" accent={["#25337a","#086960","#937121","#a35430"][i]} />)}
      </div>
      {gin && <nav className="flex flex-wrap gap-2">{tabs.map(([key, title]) =>
        <ButtonLink key={key} href={`/ginning?view=${key}`} aria-current={active === key ? "page" : undefined}
          variant={active === key ? "primary" : "outline"}>{title}</ButtonLink>)}</nav>}
      {active === "gin" && <Card>
        <CardHeader title={tr("Record a ginning run", "जिनिंग का विवरण")} />
        <div className="p-5"><Separate lots={raw} from={from} /></div>
      </Card>}
      {active === "press" && <Card>
        <CardHeader title={tr("Press one traceable bale", "एक गाँठ बनाएँ")} />
        <div className="p-5"><Press lots={lint} from={from} /></div>
      </Card>}
      {active === "storage" && <>
        {!stored.length && <Empty title={tr("No stock in storage", "भंडार खाली है")}>{tr("Ginning outputs and received bales appear here.", "जिनिंग का उत्पादन और प्राप्त गाँठें यहाँ दिखेंगी।")}</Empty>}
        {stored.map(l => {
          const attr = safeJson<{ grade?: string }>(l.attributes);
          const place = l.events.find(e => e.type === "STORED");
          const age = stockAge(l.createdAt, now);
          const held = stockAge(l.events.find(e => e.type === "TRANSFER_RECEIVED")?.occurredAt ?? l.createdAt, now);
          return <Card key={l.id} className="space-y-3 p-5" id={l.code}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link className={link} href={`/lots/${l.code}`}>{l.code} ↗</Link>
                <h2 className="mt-1 font-display text-xl">{lotLabel(l.type, locale)} {attr.grade && "· " + attr.grade} · {kg(l.available)}</h2>
                <p className="text-sm text-muted">{place ? String(safeJson(place.data).location) : tr("Location pending", "स्थान दर्ज करें")}</p>
              </div>
              <div className="grid gap-1 text-sm">
                <Badge tone={l.type === "BALE" && age >= 365 ? "madder" : "teal"}>{tr("Age", "आयु")} · {age} {tr("days", "दिन")}</Badge>
                <span>{tr("Held here", "यहाँ रखा गया")} · {held} {tr("days", "दिन")}</span>
                {l.type === "BALE" && age >= 365 && <span className="text-madder">{tr("Review storage after one year", "एक साल बाद भंडारण जाँचें")}</span>}
              </div>
            </div>
            <details open={from === l.code} className="space-y-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-semibold">{tr("Manage stock & view history", "स्टॉक बदलें और इतिहास देखें")}</summary>
              <Store lotId={l.id} available={l.available} previous={place?.id ?? ""} seed={l.type === "COTTONSEED"} />
              <ul className="divide-y divide-line text-sm">{l.events.map(e => {
                const data = safeJson<{ location: string; kg: number; destination: string }>(e.data);
                return <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>{e.type === "STORED" ? data.location : e.type === "SEED_OUT" ? kg(data.kg) + " → " + data.destination : tr("Received", "प्राप्त")}</span>
                  <time className="text-xs text-muted">{ist(e.occurredAt, locale)}</time>
                </li>;
              })}</ul>
            </details>
          </Card>;
        })}
      </>}
      {active === "runs" && <Card className="divide-y divide-line">
        <CardHeader title={tr("Ginning and pressing history", "जिनिंग और प्रेस का इतिहास")} />
        {!runs.length && <p className="p-5">{tr("No runs yet", "अभी कोई रिकॉर्ड नहीं है")}</p>}
        {runs.map(l => {
          const attr = safeJson<{ grade: string; inputKg: number; seedCode: string; seedKg: number; wasteKg: number; baleCount: number }>(l.attributes);
          return <div key={l.id} className="space-y-2 p-5 text-sm">
            <p className="text-xs text-muted">{ist(l.createdAt, locale)} · {l.parents.map(p => p.parent.code).join(", ")}</p>
            <p><Link className={link} href={`/lots/${l.code}`}>{l.code}</Link> · {lotLabel(l.type, locale)} · {attr.grade} · <strong>{kg(l.quantity)}</strong>
              {attr.baleCount > 1 && <> · {attr.baleCount} {tr("bales", "गाँठें")}</>}</p>
            {l.type === "LINT" && <p>{tr("Input", "कपास")} {kg(attr.inputKg)} · {tr("Cottonseed", "बिनौला")} <Link className={link} href={`/lots/${attr.seedCode}`}>{attr.seedCode}</Link> {kg(attr.seedKg)} · {tr("Waste", "अपशिष्ट")} {kg(attr.wasteKg)}</p>}
          </div>;
        })}
      </Card>}
    </div>
  </>;
}
