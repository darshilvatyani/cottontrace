import { getLocale } from "@/lib/i18n-server";
import { prisma } from "@/lib/prisma";
import { actorOf, requireMember } from "@/lib/session";
import { documents, settlementDocument } from "@/lib/settlement-document";
import { saleDetails, settlementScope } from "@/lib/settlement-records";

export async function GET(_req: Request, context: { params: Promise<{ id: string; kind: string }> }) {
  const user = await requireMember();
  const params = await context.params;
  const kind = documents.find(k => k === params.kind);
  const missing = () => new Response("Document unavailable", { status: 404 });
  if (!kind) return missing();
  const row = await prisma.auction.findFirst({
    where: { ...settlementScope(actorOf(user)), id: params.id }, include: saleDetails,
  });
  if (!row) return missing();
  const html = settlementDocument(row, kind, await getLocale());
  if (!html) return missing();
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Disposition": `attachment; filename="CottonTrace-${kind}-${encodeURIComponent(row.id)}.html"`,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    "Cache-Control": "private, no-store",
  } });
}
