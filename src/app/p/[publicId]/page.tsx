import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, FileText, ShieldCheck, ShieldX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getJourney } from "@/lib/trace";
import { passportStory } from "@/lib/passport";
import { ORG_TYPES, safeJson, type OrgType } from "@/lib/domain";
import { getLocale } from "@/lib/i18n-server";
import { docKindLabel } from "@/lib/i18n";
import { LanguageToggle } from "@/components/i18n-provider";
import { Garment3D } from "@/components/garment-3d";
import { FibreStory } from "@/components/fibre-story";
import { SupplyMap } from "@/components/supply-map";
import { Logo } from "@/components/stage-icon";
import { fmt } from "@/lib/utils";
import { marketDate } from "@/lib/mandi";
import { JourneySteps } from "./journey";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ publicId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { publicId } = await params;
  const p = await prisma.passport.findUnique({ where: { publicId, published: true }, select: { productName: true } });
  return { title: p ? p.productName + " — Product Passport" : "Passport unavailable" };
}

export default async function PassportPage({ params }: Props) {
  const { publicId } = await params;
  const p = await prisma.passport.findUnique({ where: { publicId, published: true }, include: { lot: { include: { owner: true } } } });
  if (!p) notFound();
  const locale = await getLocale();
  const tr = (en: string, hi: string) => locale === "hi" ? hi : en;
  const j = await getJourney(p.lotId);
  const story = await passportStory(p, j);
  const m = j.metrics;
  const { scanCount } = await prisma.passport.update({ where: { id: p.id }, data: { scanCount: { increment: 1 } } });
  const origin = story.origin === "mp" ? tr("Made in Madhya Pradesh, India", "मध्य प्रदेश, भारत में निर्मित")
    : story.origin === "india" ? tr("Made in India", "भारत में निर्मित") : tr("Origin unconfirmed", "उत्पत्ति की पुष्टि नहीं हुई");
  const documents = j.documents.filter(d => ["CERTIFICATE", "INSPECTION", "LAB_REPORT"].includes(d.kind));
  const stat = [
    [tr("Grown in", "खेती का स्थान"), story.farms.join(", ") || "—"],
    [tr("Contributors", "योगदानकर्ता"), story.contributors || "—"],
    [tr("Linked lots", "जुड़े लॉट"), story.steps.length],
    [tr("Organic seed share", "जैविक बीज का हिस्सा"), fmt(m.organicPct) + "%"],
  ];
  return <div className="grain min-h-screen bg-paper pb-14">
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5">
      <Link href="/" className="flex items-center gap-2 font-display text-lg"><Logo size={26} />CottonTrace</Link>
      <div className="flex items-center gap-4">
        <Link href="/scan" className="text-sm font-semibold text-indigo">{tr("Scan another tag", "दूसरा टैग स्कैन करें")}</Link>
        <LanguageToggle />
      </div>
    </header>
    <main className="mx-auto max-w-6xl space-y-12 px-5">
      <section className="grid items-center gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
        <div className="relative order-last aspect-square w-full overflow-hidden rounded-[32px] lg:order-first"
          style={{ background: "radial-gradient(circle at 50% 42%, " + p.colorHex + "33, " + p.colorHex + "14 45%, transparent 70%)" }}>
          <div className="absolute inset-6 rounded-full border border-dashed" style={{ borderColor: p.colorHex + "55" }} />
          <div className="absolute inset-0"><Garment3D color={p.colorHex} /></div>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-card/80 px-3 py-1 text-xs text-muted">
            {tr("Drag to rotate", "घुमाने के लिए खींचें")}
          </div>
        </div>
        <div className="min-w-0 space-y-4 break-words py-4">
          <p className="font-mono text-xs uppercase tracking-wider text-madder">{tr("Digital Product Passport", "डिजिटल उत्पाद पासपोर्ट")} · {p.publicId}</p>
          <h1 className="font-display text-5xl leading-tight lg:text-6xl">{p.productName}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <span className="size-4 rounded-full ring-1 ring-line" style={{ background: p.colorHex }} />
            {p.colorName} · {p.style} · {p.sizes}
          </div>
          <p>{p.lot.owner.name} · {p.description}</p>
          <div className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-2xl">{origin}</h2>
            <p className="mt-1 text-sm">{story.states.join(" · ")}</p>
            <p className="mt-2 text-xs text-muted">{tr("Based on recorded production locations from seed to stitching. No government certification is implied.",
              "बीज से सिलाई तक दर्ज उत्पादन स्थानों पर आधारित। यह सरकारी प्रमाणपत्र नहीं है।")}</p>
            <div className={"mt-4 flex gap-3 border-t border-line pt-4 " + (story.valid ? "text-teal" : "text-madder")}>
              {story.valid ? <ShieldCheck className="shrink-0" /> : <ShieldX className="shrink-0" />}
              <div>
                <strong>{story.valid ? tr("Ledger checks passed", "लेजर की जाँच सफल") : tr("Record mismatch or missing link", "रिकॉर्ड या कड़ी में गड़बड़ी")}</strong>
                <p className="text-xs">{story.verified}/{story.steps.length} {tr("lot records matched", "लॉट रिकॉर्ड मिले")} · {story.blocks} {tr("blocks checked", "ब्लॉक जाँचे गए")}</p>
              </div>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stat.map(([label, value]) => <div key={label} className="border-l-2 border-turmeric pl-3">
              <dt className="text-xs text-muted">{label}</dt><dd className="font-display text-lg">{value}</dd>
            </div>)}
          </dl>
          <a href="#journey" className="inline-block rounded-full bg-indigo px-5 py-3 text-sm font-semibold text-white">{tr("Trace this garment", "परिधान की यात्रा देखें")} ↓</a>
        </div>
      </section>
      <section id="journey" className="grid scroll-mt-5 items-start gap-7 lg:grid-cols-[1fr_1.35fr]">
        <div className="space-y-4 lg:sticky lg:top-6">
          <h2 className="font-display text-4xl">{tr("Who made this garment?", "यह परिधान किसने बनाया?")}</h2>
          <p className="text-ink-2">{tr("Follow the source lots back to the farm. Each number identifies one contributor within this passport. Names appear by choice.",
            "स्रोत लॉट के ज़रिए खेत तक पहुँचें। हर संख्या इस पासपोर्ट में एक योगदानकर्ता को दर्शाती है। नाम सहमति से दिखते हैं।")}</p>
          <FibreStory color={p.colorHex} captions={locale === "hi" ? { fibre: "जिनिंग से मिली रुई", yarn: "धागे की कताई", fabric: "कपड़े की बुनाई", garment: "परिधान की सिलाई" } : { fabric: "Fabric production" }} />
        </div>
        <div className="min-w-0 break-words"><JourneySteps story={story} /></div>
      </section>
      <section className="space-y-4">
        <h2 className="font-display text-3xl">{tr("Route and footprint", "मार्ग और संसाधन")}</h2>
        <p className="text-sm text-muted">{tr("Estimated road distance and per-piece impact from available records. A dash indicates missing measurements.",
          "उपलब्ध रिकॉर्ड के आधार पर अनुमानित सड़क दूरी और प्रति परिधान प्रभाव। माप उपलब्ध न होने पर डैश है।")}</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [tr("Road distance", "सड़क दूरी"), fmt(m.transportKm) + " km"],
            [tr("Recorded water", "दर्ज पानी"), m.waterL ? fmt(m.perPiece.waterL, 1) + " L" : "—"],
            [tr("Recorded energy", "दर्ज ऊर्जा"), m.energyKwh ? fmt(m.perPiece.energyKwh, 2) + " kWh" : "—"],
            [tr("Transport + energy", "परिवहन और ऊर्जा"), m.co2Kg ? fmt(m.perPiece.co2Kg, 2) + " kg CO₂e" : "—"],
          ].map(([k, v]) => <div key={k} className="rounded-2xl border border-line bg-card p-4">
            <dt className="text-sm text-muted">{k}</dt><dd className="font-display text-2xl">{v}</dd>
          </div>)}
        </dl>
        <SupplyMap height={380} nodes={j.orgs.map((o, i) => ({ id: String(i), name: o.name, type: o.type, city: o.city + ", " + o.state,
          lat: o.lat, lng: o.lng, color: ORG_TYPES[o.type as OrgType].color, label: "", step: i + 1 }))}
          flows={j.legs.map(l => ({ from: String(j.orgs.indexOf(l.from)), to: String(j.orgs.indexOf(l.to)), kg: 1,
            label: l.from.name + " → " + l.to.name + " · " + fmt(l.km) + " km" }))} />
      </section>
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-3xl">{tr("Certificates and evidence", "प्रमाणपत्र और साक्ष्य")}</h2>
          {!j.certifications.length && !documents.length && <p className="text-sm text-muted">{tr("No public certificates recorded.", "कोई सार्वजनिक प्रमाणपत्र दर्ज नहीं है।")}</p>}
          {j.certifications.map((c, i) => <div key={i} className="flex gap-3 rounded-xl border border-line bg-card p-4">
            <BadgeCheck className="shrink-0 text-teal" /><div><strong>{c.standard}</strong>
              <div className="text-xs text-muted">{c.by} · {c.lot} · {marketDate(c.at)}</div></div>
          </div>)}
          {documents.map(d => <div key={d.id} className="flex gap-3 rounded-xl border border-line bg-card p-4">
            <FileText className="shrink-0 text-indigo" /><div>{docKindLabel(d.kind, locale)} · {d.org.name}
              <div className="break-all font-mono text-xs text-muted">SHA256 {d.sha256}</div></div>
          </div>)}
        </div>
        <div className="space-y-3">
          <h2 className="font-display text-3xl">{tr("Care and reuse", "देखभाल और पुनः उपयोग")}</h2>
          <ul className="list-inside list-disc rounded-2xl border border-line bg-card p-5">
            {safeJson<string[]>(p.care, []).map((c, i) => <li key={i}>{c}</li>)}
          </ul>
          <p className="rounded-2xl bg-leaf-soft p-5">{p.endOfLife}</p>
        </div>
      </section>
      <footer className="weave space-y-3 rounded-3xl p-6 text-sm text-paper">
        <strong>{tr("Passport transaction", "पासपोर्ट लेनदेन")} · {marketDate(p.createdAt)} · {tr("Block", "ब्लॉक")} #{story.block ?? "—"}</strong>
        <div className="break-all font-mono text-xs">{p.txHash}</div>
        {!story.fullDigest && <p>{tr("Legacy issue. The ledger covers the product name, issuer, passport ID and garment lot.", "पुराना पासपोर्ट। लेजर में उत्पाद का नाम, जारीकर्ता, पासपोर्ट आईडी और परिधान लॉट दर्ज हैं।")}</p>}
        <p>{tr("Page views", "पृष्ठ देखा गया")} · {scanCount}</p>
      </footer>
    </main>
  </div>;
}
