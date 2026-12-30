"use client";

import { useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { submitMandiAction } from "@/app/actions/mandi";
import { useLocale } from "@/components/i18n-provider";

export function MarketForm({ fields, children, className }: {
  fields: Record<string, string>; children: ReactNode; className?: string;
}) {
  const [pending, start] = useTransition();
  const locale = useLocale();
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      for (const [key, value] of Object.entries(fields)) data.set(key, value);
      start(async () => {
        const result = await submitMandiAction(data);
        if (!result.ok) return void toast.error(result.error);
        form.reset();
        toast.success(locale === "hi" ? "रिकॉर्ड सहेजा गया" : "Record saved");
      });
    }}>
      <fieldset disabled={pending} aria-busy={pending} className={className}>{children}</fieldset>
    </form>
  );
}
