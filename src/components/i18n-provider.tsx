"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState, useTransition, type ReactNode } from "react";
import { LOCALE_COOKIE, makeT, type Locale, type TFunc } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LocaleContext = createContext<{ locale: Locale; t: TFunc; setLocale: (l: Locale) => void; pending: boolean } | null>(null);

export function LocaleProvider({ locale: initial, children }: { locale: Locale; children: ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState(initial);
  const [prev, setPrev] = useState(initial);
  const [pending, start] = useTransition();
  if (initial !== prev) {
    setPrev(initial);
    setLocaleState(initial);
  }

  const value = useMemo(
    () => ({
      locale,
      t: makeT(locale),
      pending,
      setLocale: (l: Locale) => {
        setLocaleState(l);
        document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
        document.documentElement.lang = l;
        // Server components read the cookie, so re-render them in the new language.
        start(() => router.refresh());
      },
    }),
    [locale, pending, router],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

function useLocaleContext() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useT must be used inside <LocaleProvider>");
  return ctx;
}

export const useT = () => useLocaleContext().t;
export const useLocale = () => useLocaleContext().locale;

/** EN | हिंदी switch. `tone="dark"` for the indigo sidebar; `compact` is one button for the collapsed sidebar. */
export function LanguageToggle({ tone = "light", compact, className }: { tone?: "light" | "dark"; compact?: boolean; className?: string }) {
  const { locale, setLocale, pending, t } = useLocaleContext();
  if (compact) {
    const next: Locale = locale === "en" ? "hi" : "en";
    return (
      <button
        type="button"
        onClick={() => setLocale(next)}
        title={`${t("lang.label")} / Language`}
        aria-label={next === "hi" ? "हिंदी में बदलें" : "Switch to English"}
        className={cn(
          "grid h-8 min-w-10 place-items-center rounded-full px-2 text-xs font-semibold transition",
          tone === "dark" ? "border border-white/15 bg-white/[0.06] text-paper hover:bg-white/10" : "border border-line bg-card text-ink",
          pending && "opacity-70",
          className,
        )}
      >
        {next === "hi" ? "हिं" : "EN"}
      </button>
    );
  }
  const options: { value: Locale; label: string }[] = [
    { value: "en", label: "EN" },
    { value: "hi", label: "हिंदी" },
  ];
  return (
    <div
      role="radiogroup"
      aria-label={`${t("lang.label")} / Language`}
      className={cn(
        "inline-flex items-center rounded-full p-0.5 text-xs font-semibold",
        tone === "dark" ? "border border-white/15 bg-white/[0.06]" : "border border-line bg-card",
        pending && "opacity-70",
        className,
      )}
    >
      {options.map((o) => {
        const on = o.value === locale;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => !on && setLocale(o.value)}
            className={cn(
              "rounded-full px-3 py-1 transition",
              on
                ? tone === "dark"
                  ? "bg-turmeric text-ink"
                  : "bg-ink text-paper"
                : tone === "dark"
                  ? "text-paper/70 hover:text-paper"
                  : "text-ink-2 hover:text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
