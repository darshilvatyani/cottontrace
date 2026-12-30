"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { respondTransfer, transferLot } from "@/lib/chain/contracts";
import { actorOf, requireMember } from "@/lib/session";
import { run } from "./_run";

const transferSchema = z.object({
  lotId: z.string(),
  toOrgId: z.string().min(1, "Choose a receiving organisation"),
  quantity: z.coerce.number().positive(),
  expectedAvailable: z.number().positive().optional(),
  price: z.string().trim().regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter rupees per quintal with up to two decimal places").optional(),
  note: z.string().trim().max(300).optional(),
});

export async function createTransferAction(payload: z.input<typeof transferSchema>) {
  return run(async () => {
    const user = await requireMember();
    const { price, ...input } = transferSchema.parse(payload);
    const { txHash, blockNumber } = await transferLot(actorOf(user), { ...input, resalePaise: price ? Math.round(Number(price) * 100) : undefined });
    revalidatePath("/lots", "layout");
    revalidatePath("/transfers");
    revalidatePath("/inventory");
    revalidatePath("/ginning");
    return { txHash, blockNumber };
  });
}

export async function respondTransferAction(transferId: string, action: "ACCEPT" | "REJECT" | "CANCEL") {
  return run(async () => {
    const user = await requireMember();
    const { result, txHash, blockNumber } = await respondTransfer(actorOf(user), { transferId, action });
    revalidatePath("/transfers");
    revalidatePath("/inventory");
    revalidatePath("/ginning");
    revalidatePath("/lots", "layout");
    revalidatePath("/dashboard");
    return { lotId: result.lotId, txHash, blockNumber };
  });
}
