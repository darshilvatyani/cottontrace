"use server";

import { revalidatePath } from "next/cache";
import { actorOf, getCurrentUser, requireWorkMember } from "@/lib/session";
import { claimWorker, workCommand } from "@/lib/chain/work";
import { prisma } from "@/lib/prisma";
import { run } from "./_run";

export async function submitWork(payload: unknown) {
  return run(async () => {
    const member = await requireWorkMember();
    const { result } = await workCommand(actorOf(member), payload);
    revalidatePath("/work");
    revalidatePath("/worker");
    revalidatePath("/dashboard");
    revalidatePath("/lots", "layout");
    return result;
  });
}

export async function acceptWorkerInvitation(code: string) {
  return run(async () => {
    const user = await getCurrentUser();
    if (!user || user.role !== "PENDING" || user.organizationId) throw new Error("Use a new account for this invitation");
    await claimWorker(user.id, code);
    revalidatePath("/", "layout");
    return true;
  });
}

export async function changePassportName(name: string) {
  return run(async () => {
    const member = await requireWorkMember();
    const value = name.trim().normalize("NFC");
    if (value && !/^[\p{L}][\p{L}\p{M} .’'-]{0,39}$/u.test(value)) throw new Error("Enter a display name without numbers or contact details");
    await prisma.user.update({ where: { id: member.id }, data: { passportName: value || null } });
    revalidatePath("/work");
    revalidatePath("/worker");
    revalidatePath("/p/[publicId]", "page");
    return value;
  });
}
