import { cookies } from "next/headers";
import { AppShell } from "@/components/app-shell";
import { SIDEBAR_COOKIE } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { requireMember } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireMember();
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "collapsed";
  const [head, pendingIncoming, openAnomalies] = await Promise.all([
    prisma.block.findFirst({ orderBy: { number: "desc" } }),
    prisma.transfer.count({ where: { toOrgId: user.organization.id, status: "PENDING" } }),
    prisma.anomaly.count({ where: { status: "OPEN" } }),
  ]);

  return (
    <AppShell
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
        org: {
          name: user.organization.name,
          type: user.organization.type,
          code: user.organization.code,
        },
      }}
      chain={{ height: head?.number ?? 0, head: head?.hash ?? "" }}
      pendingIncoming={pendingIncoming}
      openAnomalies={openAnomalies}
      initialCollapsed={collapsed}
    >
      {children}
    </AppShell>
  );
}
