import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";
import { getT } from "@/lib/i18n-server";
import { getLineage } from "@/lib/trace";
import { safeJson } from "@/lib/domain";
import { Empty, PageHeader, ButtonLink } from "@/components/ui";
import { PassportForm } from "./passport-form";

export const metadata = { title: "Issue passport" };

export default async function NewPassportPage({ searchParams }: { searchParams: Promise<{ lot?: string }> }) {
  const user = await requireMember();
  const { t, locale } = await getT();
  const { lot: code } = await searchParams;
  if (!code) notFound();
  const lot = await prisma.lot.findUnique({ where: { code }, include: { passport: true, owner: true } });
  if (!lot || lot.type !== "GARMENT_BATCH") notFound();
  if (lot.ownerId !== user.organization.id)
    return <Empty title={t("pp.notOwner")} action={<ButtonLink href="/passports">{t("pp.back")}</ButtonLink>}>{t("pp.notOwnerBody")}</Empty>;

  const { lots } = await getLineage(lot.id, "up");
  const dye = lots.find((l) => l.type === "DYED_FABRIC");
  const dyeAttrs = dye ? safeJson<Record<string, string>>(dye.attributes) : {};
  const attrs = safeJson<Record<string, string>>(lot.attributes);
  const hi = locale === "hi";
  const p = lot.passport;

  return (
    <div>
      <PageHeader
        kicker={t("pp.kicker", { code: lot.code })}
        title={<>{p ? t("pp.titleUpdate") : t("pp.titleIssue")} <em className="italic text-indigo">{t("pp.titleEm")}</em> {p ? t("pp.titlePostUpdate") : t("pp.titlePostIssue")}</>}
      >
        {t("pp.intro")}
      </PageHeader>
      <PassportForm
        lotId={lot.id}
        brand={lot.owner.name}
        initial={{
          productName: p?.productName ?? lot.name,
          style: p?.style ?? attrs.style ?? "Crew-neck T-shirt",
          colorName: p?.colorName ?? dyeAttrs.shade ?? "Natural",
          colorHex: p?.colorHex ?? dyeAttrs.shadeHex ?? "#e9e2d2",
          sizes: p?.sizes ?? attrs.sizes ?? "S – XL",
          description: p?.description ?? (hi ? "कपास की यात्रा और कारीगरों का योगदान देखें।" : "Explore the cotton journey and the people involved."),
          care: p ? safeJson<string[]>(p.care, []) : ["Machine wash cold", "Line dry in shade", "Do not bleach"],
          endOfLife: p?.endOfLife ?? (hi ? "स्थानीय कपड़ा पुनर्चक्रण केंद्र से संपर्क करें।" : "Check local textile reuse and recycling options."),
        }}
      />
    </div>
  );
}
