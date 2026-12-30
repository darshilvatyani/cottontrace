"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";
import { useLocale } from "@/components/i18n-provider";

export function RefreshAuctions() {
  const router = useRouter();
  const locale = useLocale();
  const [busy, start] = useTransition();
  useEffect(() => {
    const tick = setInterval(() => {
      if (!document.hidden && !document.activeElement?.matches("input, select, textarea")) router.refresh();
    }, 15000);
    return () => clearInterval(tick);
  }, [router]);
  return <Button variant="outline" disabled={busy} onClick={() => start(() => router.refresh())}>
    <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
    {locale === "hi" ? "ताज़ा करें" : "Refresh"}
  </Button>;
}
