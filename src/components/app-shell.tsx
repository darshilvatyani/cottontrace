"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Warehouse,
  ClipboardList,
  Blocks,
  Cpu,
  FileText,
  Gavel,
  Factory,
  LayoutGrid,
  LogOut,
  Map,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ReceiptText,
  Sparkles,
  Store,
  Tags,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { workOrgs } from "@/lib/work";
import { MARKET_ORGS } from "@/lib/domain";
import { orgLabel, roleLabel } from "@/lib/i18n";
import { cn, SIDEBAR_COOKIE } from "@/lib/utils";
import { LanguageToggle, useLocale, useT } from "./i18n-provider";
import { Logo, OrgIcon } from "./stage-icon";

type NavItem = { href: string; label: string; icon: typeof LayoutGrid; badge?: number };

export function AppShell({
  children,
  user,
  chain,
  pendingIncoming,
  openAnomalies,
  initialCollapsed = false,
}: {
  children: ReactNode;
  user: { name: string; email: string; role: string; org: { name: string; type: string; code: string } };
  chain: { height: number; head: string };
  pendingIncoming: number;
  openAnomalies: number;
  initialCollapsed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const t = useT();
  const locale = useLocale();

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: t("nav.material"),
      items: [
        ...(!["MANDI", "TRADER"].includes(user.org.type) ? [{ href: "/dashboard", label: t("nav.overview"), icon: LayoutGrid }] : []),
        ...(MARKET_ORGS.includes(user.org.type) || user.role === "ADMIN" ? [{ href: "/mandi", label: t("nav.mandi"), icon: Store }] : []),
        ...(MARKET_ORGS.includes(user.org.type) || ["ADMIN", "AUDITOR"].includes(user.role)
          ? [{ href: "/auctions", label: locale === "hi" ? "नीलामी" : "Auctions", icon: Gavel }] : []),
        ...(MARKET_ORGS.includes(user.org.type) || user.role === "ADMIN"
          ? [{ href: "/settlements", label: locale === "hi" ? "तौल और भुगतान" : "Weighing & payments", icon: ReceiptText }] : []),
        ...(["TRADER", "GIN"].includes(user.org.type)
          ? [{ href: "/inventory", label: locale === "hi" ? "कपास का स्टॉक" : "Cotton inventory", icon: Warehouse }] : []),
        ...(["GIN", "TRADER", "SPINNING_MILL"].includes(user.org.type) ? [{
          href: "/ginning", icon: Factory, label: user.org.type === "GIN" ? (locale === "hi" ? "जिनिंग और भंडारण" : "Ginning & storage")
            : (locale === "hi" ? "गाँठ भंडारण" : "Bale storage"),
        }] : []),
        ...(workOrgs.includes(user.org.type) ? [{ href: "/work", icon: ClipboardList,
          label: user.org.type === "FARM" ? (locale === "hi" ? "खेती और श्रमिक" : "Farming & workers")
            : (locale === "hi" ? "काम और श्रमिक" : "Activities & workers") }] : []),
        { href: "/lots", label: t("nav.lots"), icon: Tags },
        { href: "/transfers", label: t("nav.handoffs"), icon: ArrowLeftRight, badge: pendingIncoming },
        { href: "/map", label: t("nav.map"), icon: Map },
      ],
    },
    {
      title: t("nav.trust"),
      items: [
        { href: "/ledger", label: t("nav.ledger"), icon: Blocks },
        { href: "/documents", label: t("nav.documents"), icon: FileText },
        { href: "/iot", label: t("nav.iot"), icon: Cpu },
        { href: "/insights", label: t("nav.insights"), icon: Sparkles, badge: ["AUDITOR", "ADMIN"].includes(user.role) ? openAnomalies : 0 },
      ],
    },
    {
      title: t("nav.consumers"),
      items: [
        { href: "/passports", label: t("nav.passports"), icon: QrCode },
        { href: "/guide", label: locale === "hi" ? "प्रक्रिया गाइड" : "Process guide", icon: BookOpen },
        { href: "/network", label: t("nav.network"), icon: Network },
      ],
    },
  ];

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    // Read by the (app) layout on the next request, so the sidebar renders at the right width without a flash.
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  }

  async function logout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("");

  // compact = the collapsed desktop rail; the mobile drawer is always full width.
  const renderSidebar = (compact: boolean) => (
    <div className="weave flex h-full flex-col text-paper">
      {compact ? (
        <div className="flex flex-col items-center gap-2 px-2 pb-3 pt-5">
          <Link href="/dashboard" title="CottonTrace">
            <Logo size={34} />
          </Link>
          <button className="rounded-full p-2 text-paper/70 hover:bg-white/10 hover:text-paper" onClick={toggleCollapsed} title={t("shell.expand")} aria-label={t("shell.expand")}>
            <PanelLeftOpen size={18} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            <Logo size={34} />
            <div>
              <div className="font-display text-xl leading-none tracking-tight">CottonTrace</div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-paper/50">seed → cloth ledger</div>
            </div>
          </Link>
          <button className="rounded-full p-2 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label={t("shell.closeMenu")}>
            <X size={18} />
          </button>
          <button
            className="hidden rounded-full p-2 text-paper/70 hover:bg-white/10 hover:text-paper lg:block"
            onClick={toggleCollapsed}
            title={t("shell.collapse")}
            aria-label={t("shell.collapse")}
          >
            <PanelLeftClose size={18} />
          </button>
        </div>
      )}

      {compact ? (
        <div className="mb-3 flex justify-center" title={`${user.org.name} · ${orgLabel(user.org.type, locale)}`}>
          <span className="grid size-9 place-items-center rounded-lg bg-turmeric/90 text-ink">
            <OrgIcon type={user.org.type} size={19} />
          </span>
        </div>
      ) : (
        <div className="mx-4 mb-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-turmeric/90 text-ink">
              <OrgIcon type={user.org.type} size={19} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{user.org.name}</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-paper/55">{orgLabel(user.org.type, locale)}</div>
            </div>
          </div>
        </div>
      )}

      <nav className={cn("flex-1 overflow-y-auto py-2 scrollbar-none", compact ? "space-y-3 px-2" : "space-y-5 px-3")}>
        {groups.map((g, gi) => (
          <div key={g.title}>
            {compact ? (
              gi > 0 && <div className="mx-auto mb-3 h-px w-8 bg-white/10" />
            ) : (
              <div className="mb-1.5 px-3 font-mono text-[9.5px] uppercase tracking-[0.24em] text-paper/40">{g.title}</div>
            )}
            {g.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  title={compact ? item.label : undefined}
                  aria-label={compact ? item.label : undefined}
                  className={cn(
                    "group relative mb-0.5 flex items-center rounded-xl py-2 text-[13.5px] transition",
                    compact ? "justify-center px-2" : "gap-3 px-3",
                    active ? "bg-paper text-ink" : "text-paper/75 hover:bg-white/[0.06] hover:text-paper",
                  )}
                >
                  {active && <span className={cn("absolute top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-turmeric", compact ? "-left-2" : "-left-3")} />}
                  <Icon size={compact ? 19 : 17} strokeWidth={1.7} />
                  {!compact && <span className="flex-1">{item.label}</span>}
                  {!!item.badge &&
                    (compact ? (
                      <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-turmeric px-1 font-mono text-[9px] font-bold leading-4 text-ink">
                        {item.badge}
                      </span>
                    ) : (
                      <span className={cn("rounded-full px-1.5 font-mono text-[10px] font-bold", active ? "bg-madder text-paper" : "bg-turmeric text-ink")}>
                        {item.badge}
                      </span>
                    ))}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {!compact && (
        <Link href="/ledger" onClick={() => setOpen(false)} className="mx-4 mb-3 block rounded-xl border border-dashed border-white/15 px-3 py-2.5 hover:border-white/30">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-paper/50">
            <span>cotton-channel</span>
            <span className="flex items-center gap-1 text-[#9fd8a3]">
              <span className="size-1.5 animate-pulse rounded-full bg-[#9fd8a3]" /> live
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-display text-lg">{t("shell.block", { n: chain.height })}</span>
            <span className="font-mono text-[10px] text-paper/45">{chain.head.slice(0, 8)}</span>
          </div>
        </Link>
      )}

      {compact ? (
        <div className="mb-3 flex justify-center">
          <LanguageToggle tone="dark" compact />
        </div>
      ) : (
        <div className="mx-4 mb-3 flex items-center justify-between">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-paper/40">{t("lang.label")}</span>
          <LanguageToggle tone="dark" />
        </div>
      )}

      {compact ? (
        <div className="flex flex-col items-center gap-2 border-t border-white/10 px-2 py-4">
          <div className="grid size-9 place-items-center rounded-full bg-madder font-display text-sm" title={`${user.name} · ${roleLabel(user.role, locale)}`}>
            {initials}
          </div>
          <button onClick={logout} className="rounded-full p-2 text-paper/60 hover:bg-white/10 hover:text-paper" title={t("shell.signOut")} aria-label={t("shell.signOut")}>
            <LogOut size={17} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 border-t border-white/10 px-5 py-4">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-madder font-display text-sm">{initials}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{user.name}</div>
            <div className="truncate text-[11px] text-paper/55">{roleLabel(user.role, locale)}</div>
          </div>
          <button onClick={logout} className="rounded-full p-2 text-paper/60 hover:bg-white/10 hover:text-paper" title={t("shell.signOut")} aria-label={t("shell.signOut")}>
            <LogOut size={17} />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block", collapsed ? "w-[76px]" : "w-[272px]")}>
        {renderSidebar(collapsed)}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[284px] max-w-[85vw] shadow-2xl">{renderSidebar(false)}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/85 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-paper-2" aria-label={t("shell.openMenu")}>
            <Menu size={20} />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo size={26} />
            <span className="font-display text-lg">CottonTrace</span>
          </Link>
          <LanguageToggle />
        </header>
        <main className="grain weave-light flex-1 px-4 py-8 md:px-8 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
