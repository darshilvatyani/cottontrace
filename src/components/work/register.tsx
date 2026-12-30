import Link from "next/link";
import { Badge, Button, ButtonLink, Card, CardHeader, Empty, PageHeader, Select, Stat } from "@/components/ui";
import { safeJson } from "@/lib/domain";
import { getT } from "@/lib/i18n-server";
import { marketDate } from "@/lib/mandi";
import { actorOf, type MemberUser } from "@/lib/session";
import { tasks } from "@/lib/work";
import { workRecords } from "@/lib/work-records";
import { PublicCredit } from "./access";
import { AddPerson, LogWork, ManagePerson } from "./forms";

type Query = { view?: string; worker?: string; from?: string; lot?: string };

export async function WorkRegister({ user, query }: { user: MemberUser; query: Query }) {
  const { locale } = await getT();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const { profiles, lots, entries } = await workRecords(actorOf(user));
  const personal = user.role === "WORKER";
  const base = personal ? "/worker" : "/work";
  const tabs = [
    ["log", tr("Log activity", "काम दर्ज करें")],
    ...(!personal ? [["workers", tr("Workers", "श्रमिक")]] : []),
    ["history", tr("History", "इतिहास")],
  ];
  const view = tabs.find(([key]) => key === query.view)?.[0] ?? "log";
  const filtered = entries.filter(e => (!query.lot || e.event.lot.code === query.lot) &&
    (personal || !query.worker || (e.workerId ?? "self") === query.worker));
  const minutes = (items: typeof entries) => items.reduce((total, e) => total + (e.minutes ?? 0), 0);
  const farm = user.organization.type === "FARM";
  const disabled = personal && !profiles[0]?.active;
  return <>
    <PageHeader kicker={user.organization.name} title={personal ? tr("My work", "मेरा काम") : tr("Activities & workers", "गतिविधियाँ और श्रमिक")}>
      {personal ? [profiles[0]?.name, profiles[0]?.job].filter(Boolean).join(" · ") :
        tr("Record your own work or credit a registered worker. Workers can sign in to log their own activities on assigned lots.",
           "अपना या पंजीकृत श्रमिक का काम दर्ज करें। श्रमिक लॉग इन करके सौंपे गए लॉट पर अपना काम दर्ज कर सकते हैं।")}
    </PageHeader>
    <nav className="mb-5 flex flex-wrap gap-2">
      {tabs.map(([key, label]) => <ButtonLink key={key} href={base + "?view=" + key}
        aria-current={view === key ? "page" : undefined} variant={view === key ? "primary" : "outline"}>{label}</ButtonLink>)}
    </nav>
    {view === "log" && (lots.length && !disabled ?
      <Card className="max-w-3xl">
        <CardHeader title={tr("Record an activity", "गतिविधि दर्ज करें")} action={<Badge>{lots.length} {tr("lots", "लॉट")}</Badge>} />
        <div className="p-5"><LogWork key={query.from} org={user.organization.type} people={profiles} lots={lots} from={query.from} today={marketDate()} personal={personal} /></div>
      </Card> :
      <Empty title={disabled ? tr("Access paused", "अनुमति रोकी गई है") : tr("No available lots", "कोई लॉट उपलब्ध नहीं है")}
        action={!personal && farm && <ButtonLink href="/lots/new?type=SEED_LOT">{tr("Register seed lot", "बीज का लॉट दर्ज करें")}</ButtonLink>}>
        {personal ? tr("Contact your supervisor to start logging work. Your history is still available.", "काम दर्ज करने के लिए अपने पर्यवेक्षक से संपर्क करें। आपका इतिहास उपलब्ध है।") :
          tr("Register or receive a lot to start recording activities.", "काम दर्ज करने के लिए लॉट बनाएँ या प्राप्त करें।")}
      </Empty>)}
    {view === "workers" && !personal && <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card><CardHeader title={tr("Add a worker", "श्रमिक जोड़ें")} /><div className="p-5"><AddPerson lots={lots} /></div></Card>
      <Card>
        <CardHeader title={tr("My workers", "मेरे श्रमिक")} action={<Badge>{profiles.length}</Badge>} />
        {!profiles.length && <p className="p-5 text-sm text-muted">{tr("Registered workers appear here.", "पंजीकृत श्रमिक यहाँ दिखेंगे।")}</p>}
        {profiles.map(p => {
          const contributions = entries.filter(e => e.workerId === p.id);
          return <details className="border-b border-line p-5 last:border-0" key={p.id}>
            <summary className="cursor-pointer break-words font-semibold">
              {p.name} · {p.job} <span className="font-mono text-xs text-muted">#{p.id.slice(-6)}</span>{" "}
              <Badge>{!p.active ? tr("Inactive", "निष्क्रिय") : p.linked ? tr("Account linked", "खाता जुड़ा") : tr("No sign-in", "खाता नहीं जुड़ा")}</Badge>
              <span className="mt-1 block text-sm font-normal text-muted">{contributions.length} {tr("activities", "गतिविधियाँ")} · {minutes(contributions)} {tr("min", "मिनट")}</span>
            </summary>
            <ManagePerson person={p} lots={lots} />
          </details>;
        })}
      </Card>
    </div>}
    {view === "history" && <div className="max-w-3xl space-y-4">
      <form method="get" action={base} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="view" value="history" />
        {!personal && <label className="min-w-40 flex-1 text-sm">{tr("Contributor", "योगदानकर्ता")}
          <Select name="worker" defaultValue={query.worker}>
            <option value="">{tr("Everyone", "सभी")}</option>
            <option value="self">{tr("Myself", "मैंने स्वयं")}</option>
            {profiles.map(p => <option key={p.id} value={p.id}>{p.name} · #{p.id.slice(-6)}</option>)}
          </Select>
        </label>}
        <label className="min-w-40 flex-1 text-sm">{tr("Lot", "लॉट")}
          <Select name="lot" defaultValue={query.lot}>
            <option value="">{tr("All lots", "सभी लॉट")}</option>
            {Array.from(new Set(entries.map(e => e.event.lot.code))).map(code => <option key={code}>{code}</option>)}
          </Select>
        </label>
        <Button variant="outline">{tr("Filter", "छाँटें")}</Button>
      </form>
      <div className="grid grid-cols-2 gap-3">
        <Stat label={tr("Activities", "गतिविधियाँ")} value={filtered.length} />
        <Stat label={tr("Minutes logged", "दर्ज मिनट")} value={minutes(filtered)} accent="#13766e" />
      </div>
      {!filtered.length && <Empty title={tr("No matching activities", "कोई गतिविधि नहीं मिली")} />}
      {filtered.map(e => {
        const { event } = e;
        const task = tasks[event.type];
        const data = safeJson<{ method?: string; sowingType?: string; amount?: number; unit?: string }>(event.data);
        const method = data.sowingType || data.method;
        const info = [method && tr(method, task?.options?.[method] ?? method), e.detail,
          data.amount != null && [data.amount, data.unit].join(" "), e.minutes && e.minutes + tr(" min", " मिनट")].filter(Boolean);
        return <Card key={e.id} className="space-y-2 break-words p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl">{task?.[locale] ?? event.title}</h3>
            <Badge>{marketDate(event.occurredAt)}</Badge>
          </div>
          <p className="text-sm">{personal ? event.lot.code :
            <Link className="font-semibold text-indigo underline" href={"/lots/" + event.lot.code}>{event.lot.code}</Link>} · {event.lot.name}</p>
          <p className="text-sm font-semibold">{e.worker?.name ?? user.name}
            {e.worker && e.worker.accountId !== e.recordedById && tr(" · Logged by supervisor", " · पर्यवेक्षक ने दर्ज किया")}</p>
          {!!info.length && <p className="text-sm">{info.join(" · ")}</p>}
          {e.note && <p className="whitespace-pre-wrap rounded-lg bg-paper-2 p-3 text-sm">{e.note}</p>}
        </Card>;
      })}
    </div>}
    <PublicCredit current={user.passportName} />
  </>;
}
