"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { respondTransferAction } from "@/app/actions/transfers";
import { Button } from "@/components/ui";
import { useT } from "@/components/i18n-provider";

export function TransferButtons({ id, direction }: { id: string; direction: "in" | "out" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const t = useT();
  const act = (action: "ACCEPT" | "REJECT" | "CANCEL") =>
    start(async () => {
      const res = await respondTransferAction(id, action);
      if (!res.ok) {
        toast.error(t("common.rejected"), { description: res.error });
        return;
      }
      toast.success(action === "ACCEPT" ? t("tr.received") : action === "REJECT" ? t("tr.rejectedDone") : t("tr.cancelled"), {
        description: t("shell.block", { n: res.data.blockNumber }),
      });
      router.refresh();
    });

  if (direction === "out")
    return (
      <Button variant="outline" disabled={pending} onClick={() => act("CANCEL")} title={t("tr.recallHelp")} className="h-9">
        <X size={14} /> {t("tr.recall")}
      </Button>
    );
  return (
    <div className="flex gap-2">
      <Button variant="outline" disabled={pending} onClick={() => act("REJECT")} title={t("tr.rejectHelp")} className="h-9">
        <X size={14} /> {t("tr.reject")}
      </Button>
      <Button disabled={pending} onClick={() => act("ACCEPT")} title={t("tr.acceptHelp")} className="h-9">
        <Check size={14} /> {t("tr.accept")}
      </Button>
    </div>
  );
}
