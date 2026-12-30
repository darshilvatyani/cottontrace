"use server";

import { revalidatePath } from "next/cache";
import { actorOf, requireMember } from "@/lib/session";
import { settlementCommand } from "@/lib/chain/settlement";
import { auctionCommand } from "@/lib/chain/auction";
import { mandiCommand } from "@/lib/chain/mandi";
import { getLocale } from "@/lib/i18n-server";
import { mandiErrorHindi } from "@/lib/mandi";
import { run } from "./_run";

export async function submitMandiAction(form: FormData) {
  const result = await run(async () => {
    const command = form.get("module") === "settlement" ? settlementCommand
      : form.get("module") === "auction" ? auctionCommand : mandiCommand;
    await command(actorOf(await requireMember()), Object.fromEntries(form));
    revalidatePath("/settlements");
    revalidatePath("/inventory");
    revalidatePath("/ginning");
    if (form.get("op") === "confirm") {
      revalidatePath("/lots", "layout");
      revalidatePath("/transfers");
      revalidatePath("/dashboard");
    }
    revalidatePath("/auctions");
    revalidatePath("/mandi");
  });
  if (!result.ok && (await getLocale()) === "hi") {
    return { ...result, error: mandiErrorHindi(result.error) };
  }
  return result;
}
