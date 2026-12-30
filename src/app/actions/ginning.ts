"use server";

import { revalidatePath } from "next/cache";
import { actorOf, requireMember } from "@/lib/session";
import { ginningCommand } from "@/lib/chain/ginning";
import { run } from "./_run";

export async function submitGinning(payload: unknown) {
  return run(async () => {
    const user = await requireMember();
    const { result } = await ginningCommand(actorOf(user), payload);
    for (const route of ["/ginning", "/inventory", "/dashboard", "/ledger"]) revalidatePath(route);
    revalidatePath("/lots", "layout");
    return result.codes;
  });
}
