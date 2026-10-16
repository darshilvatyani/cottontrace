"use client";

import { useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Small ⓘ that explains a field. Shows on hover of the icon or of any ancestor with
 * the `group/field` class (see <Field>), and toggles on tap for touch screens.
 *
 * anchor="parent" positions the bubble against the nearest positioned ancestor's left
 * edge (a <Label>), so it never spills off a phone screen; "self" centres it on the icon.
 */
export function InfoTip({
  text,
  label = "What is this?",
  side = "top",
  anchor = "self",
  className,
}: {
  text: ReactNode;
  label?: string;
  side?: "top" | "bottom";
  anchor?: "self" | "parent";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className={cn("group/tip inline-flex align-middle", anchor === "self" && "relative", className)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onBlur={() => setOpen(false)}
        className="grid size-[18px] place-items-center rounded-full bg-indigo-soft text-indigo transition hover:bg-indigo hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40"
      >
        <Info size={12} strokeWidth={2.4} />
      </button>
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 w-max rounded-xl bg-ink px-3 py-2 text-left text-[12.5px] font-normal normal-case leading-snug tracking-normal text-paper shadow-xl transition-opacity duration-150",
          anchor === "parent" ? "left-0 max-w-[min(18rem,100%)]" : "left-1/2 max-w-[min(16rem,calc(100vw-2rem))] -translate-x-1/2",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
          open
            ? "visible opacity-100"
            : "invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100 group-hover/field:visible group-hover/field:opacity-100 group-hover/field:delay-200",
        )}
      >
        {text}
      </span>
    </span>
  );
}
