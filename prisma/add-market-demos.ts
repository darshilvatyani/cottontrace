import { addPassportDemo } from "../src/lib/seed-passport";
import { addWorkDemo } from "../src/lib/seed-work";
import "dotenv/config";
import { addGinningDemo } from "../src/lib/seed-ginning";
import { prisma } from "../src/lib/prisma";
import { addDemoAuction } from "../src/lib/seed-demo-auction";
import { addMarketDemos } from "../src/lib/seed-market-demos";

async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || url.port !== "54329") {
    throw new Error("This command is for the local demo database on port 54329 only.");
  }
  const created = await addMarketDemos("cotton123");
  const sample = await addDemoAuction();
  if (sample) console.log("Sample auction opened for", sample);
  const weighing = await addDemoAuction("weigh");
  if (weighing) console.log("Fictional award ready for weighing:", weighing);
  const ginning = await addGinningDemo();
  const practice = await addWorkDemo("cotton123");
  if (practice) console.log("Worker practice lot ready:", practice);
  if (ginning) console.log("Fictional harvest ready for ginning:", ginning);
  await addPassportDemo();
  console.log(created.length ? `Added ${created.join(", ")}` : "Market demos already installed.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
