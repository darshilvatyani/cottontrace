"use client";

import { useLocale } from "@/components/i18n-provider";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui";

export function PrintButton() {
  const hi = useLocale() === "hi";
  return (
    <Button className="mt-4" onClick={() => window.print()}>
      <Printer size={15} /> {hi ? "छापें" : "Print"}
    </Button>
  );
}
