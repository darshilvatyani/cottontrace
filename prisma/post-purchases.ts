import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { postEarlierPurchase } from "../src/lib/chain/stock";

async function main() {
  const rows = await prisma.settlement.findMany({
    where: { receivedAt: { not: null }, stockLotId: null }, orderBy: { weighedAt: "asc" },
  });
  for (const { auctionId } of rows) {
    const posted = await postEarlierPurchase(auctionId);
    console.log("Posted earlier purchase", auctionId, "in block", posted.blockNumber);
  }
  console.log("Purchases posted:", rows.length);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
