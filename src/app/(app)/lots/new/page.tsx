import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";
import { getT } from "@/lib/i18n-server";
import { LOT_TYPES, lotMassKg, lotTypesForOrg, type LotType, type OrgType } from "@/lib/domain";
import { PageHeader, Empty, ButtonLink } from "@/components/ui";
import { NewLotForm } from "./new-lot-form";

export const metadata = { title: "Register a lot" };

export default async function NewLotPage({ searchParams }: { searchParams: Promise<{ type?: string; from?: string }> }) {
  const user = await requireMember();
  const sp = await searchParams;
  if (user.organization.type === "GIN") redirect("/ginning" + (sp.from ? "?from=" + encodeURIComponent(sp.from) : ""));
  const { t } = await getT();
  const types = lotTypesForOrg(user.organization.type as OrgType);
  if (!types.length)
    return (
      <Empty title={t("newLot.noTypes")} action={<ButtonLink href="/lots">{t("newLot.browse")}</ButtonLink>}>
        {t("newLot.noTypesBody", { org: user.organization.name })}
      </Empty>
    );
  const type = (types.includes(sp.type as LotType) ? sp.type : types[0]) as LotType;
  if (sp.type && sp.type !== type) redirect(`/lots/new?type=${type}`);

  const allInputTypes = [...new Set(types.flatMap((t) => LOT_TYPES[t].inputs))];
  const [inputs, fields] = await Promise.all([
    prisma.lot.findMany({
      where: { ownerId: user.organization.id, status: "ACTIVE", type: { in: allInputTypes }, available: { gt: 0 } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.field.findMany({ where: { orgId: user.organization.id } }),
  ]);

  return (
    <div>
      <PageHeader
        kicker={t("newLot.kicker", { msp: user.organization.mspId })}
        title={<>{t("newLot.titlePre")} <em className="italic text-indigo">{t("newLot.titleEm")}</em> {t("newLot.titlePost")}</>}
      >
        {t("newLot.intro")}
      </PageHeader>
      <NewLotForm
        types={types}
        initialType={type}
        preselect={sp.from}
        fields={fields.map((f) => ({ id: f.id, label: `${f.name} (${f.code}) · ${f.areaHa} ha` }))}
        inputs={inputs.map((l) => ({
          id: l.id,
          code: l.code,
          type: l.type,
          name: l.name,
          available: l.available,
          unit: l.unit,
          kgPerUnit: lotMassKg(l, 1),
        }))}
      />
    </div>
  );
}
