import { getLocale } from "@/lib/i18n-server";
import Link from "next/link";
import { ExternalLink, Printer, QrCode } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasNetworkView, requireMember } from "@/lib/session";
import { ButtonLink, Card, Empty, Kicker, PageHeader } from "@/components/ui";
import { LotIcon } from "@/components/stage-icon";
import { dateFmt, fmt } from "@/lib/utils";

export const metadata = { title: "Product Passports" };

export default async function PassportsPage() {
  const user = await requireMember();
  const hi = await getLocale() === "hi";
  const tr = (en: string, hindi: string) => hi ? hindi : en;
  const orgId = user.organization.id;
  const network = hasNetworkView(user);
  const [passports, eligible] = await Promise.all([
    prisma.passport.findMany({
      where: network && user.role !== "BRAND" ? {} : { lot: { ownerId: orgId } },
      include: { lot: { include: { owner: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.lot.findMany({ where: { ownerId: orgId, type: "GARMENT_BATCH", status: "ACTIVE", passport: null } }),
  ]);
  const canIssue = ["BRAND", "GARMENT_FACTORY"].includes(user.organization.type);

  return (
    <div className="space-y-8">
      <PageHeader kicker="CottonTrace · QR" title={tr("Digital Product Passports", "डिजिटल उत्पाद पासपोर्ट")}
        action={<ButtonLink variant="outline" href="/scan">{tr("Scan a tag", "टैग स्कैन करें")}</ButtonLink>}>
        {tr("Shoppers can follow a garment back to the farm. Contributors choose whether to display a name. Prices and payment details stay private.",
          "ग्राहक परिधान से खेत तक की यात्रा देख सकते हैं। योगदानकर्ता अपना नाम दिखाने का विकल्प चुनते हैं। कीमत और भुगतान का विवरण निजी रहता है।")}
      </PageHeader>

      {canIssue && eligible.length > 0 && (
        <Card className="border-turmeric/50 bg-turmeric-soft/50 p-5">
          <Kicker>{tr("Ready for a passport", "पासपोर्ट के लिए तैयार")}</Kicker>
          <div className="mt-3 flex flex-wrap gap-3">
            {eligible.map((l) => (
              <ButtonLink key={l.id} href={`/passports/new?lot=${l.code}`} variant="outline">
                <LotIcon type={l.type} size={15} /> {l.code} · {fmt(l.quantity)} {tr("pcs", "नग")}
              </ButtonLink>
            ))}
          </div>
        </Card>
      )}

      {passports.length ? (
        <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
          {passports.map((p) => (
            <div key={p.id} className="group relative">
              <div
                className="relative overflow-hidden bg-card ring-1 ring-line transition group-hover:-translate-y-1 group-hover:shadow-xl"
                style={{ clipPath: "polygon(18% 0, 82% 0, 100% 8%, 100% 100%, 0 100%, 0 8%)", borderRadius: 18 }}
              >
                <div className="relative px-6 pb-5 pt-9 text-paper" style={{ background: p.colorHex }}>
                  <div className="eyelet absolute left-1/2 top-3 -translate-x-1/2" />
                  <div className="absolute inset-0 opacity-30 weave" style={{ background: "transparent" }} />
                  <div className="relative font-mono text-[10px] uppercase tracking-[0.2em] text-paper/70">{p.lot.owner.name}</div>
                  <div className="relative mt-1 font-display text-2xl leading-tight">{p.productName}</div>
                  <div className="relative mt-1 text-xs text-paper/70">{p.style} · {p.colorName}</div>
                </div>
                <div className="flex gap-4 p-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/qr/${p.publicId}`} alt={`QR for ${p.publicId}`} className="size-28 shrink-0 rounded-lg bg-paper p-1.5 ring-1 ring-line" />
                  <div className="min-w-0 flex-1 space-y-2 text-sm">
                    <div><Kicker>{tr("Passport", "पासपोर्ट")}</Kicker><div className="font-mono text-xs font-bold">{p.publicId}</div></div>
                    <div><Kicker>{tr("Lot", "लॉट")}</Kicker><Link href={`/lots/${p.lot.code}`} className="font-mono text-xs text-indigo hover:underline">{p.lot.code}</Link></div>
                    <div className="flex gap-4">
                      <div><Kicker>{tr("Views", "पृष्ठ देखा गया")}</Kicker><div className="font-display text-xl">{p.scanCount}</div></div>
                      <div><Kicker>{tr("Issued", "जारी किया")}</Kicker><div className="text-xs">{dateFmt(p.createdAt)}</div></div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-dashed border-line px-5 py-4">
                  <ButtonLink href={`/p/${p.publicId}`} target="_blank" className="h-9 flex-1"><ExternalLink size={14} /> {tr("Open", "खोलें")}</ButtonLink>
                  <ButtonLink href={`/tag/${p.publicId}`} target="_blank" variant="outline" className="h-9"><Printer size={14} /> {tr("Hang tag", "टैग")}</ButtonLink>
                  {canIssue && p.lot.ownerId === orgId && <ButtonLink href={"/passports/new?lot=" + p.lot.code} variant="outline" className="h-9">{tr("Edit", "बदलें")}</ButtonLink>}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty title={tr("No passports yet", "अभी कोई पासपोर्ट नहीं है")} action={canIssue && eligible[0] ? <ButtonLink href={`/passports/new?lot=${eligible[0].code}`}><QrCode size={15} /> {tr("Issue the first one", "पासपोर्ट जारी करें")}</ButtonLink> : undefined}>
          {canIssue ? tr("Accept a garment batch, then issue its passport here.", "तैयार परिधान बैच स्वीकार कर यहाँ पासपोर्ट जारी करें।") : tr("Brands and garment factories issue passports for finished garments.", "ब्रांड और परिधान कारखाने तैयार उत्पाद के पासपोर्ट जारी करते हैं।")}
        </Empty>
      )}
    </div>
  );
}
