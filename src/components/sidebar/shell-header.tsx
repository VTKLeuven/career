"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronRight, LayoutGrid, PanelLeft, Search } from "lucide-react";
import type { ComponentType } from "react";

import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ADMIN_NAV_ITEMS } from "./admin-nav";
import { openCommandPalette } from "./command-palette";
import { activeCompanyTab, isCompanyTabRoot } from "@/components/mobile/company-tab-bar";
import { initials } from "@/components/mobile/ui";

type Crumb = { label: string; href?: string; icon?: ComponentType<{ className?: string }> };

/** "company-completion" -> "Company completion". */
function humanize(segment: string): string {
  const s = decodeURIComponent(segment).replace(/[-_]+/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Ids in deep links (form ids, event ids) read as noise in a breadcrumb.
const looksLikeId = (s: string) => /^[0-9a-f-]{16,}$/i.test(s) || /^\d+$/.test(s);

/**
 * Breadcrumb derived from the URL, so no page has to declare one: the admin
 * section comes from ADMIN_NAV_ITEMS (its icon and title), deeper segments are
 * humanised.
 */
function crumbsFor(pathname: string): Crumb[] {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const crumbs: Crumb[] = [{ label: "Admin", href: "/admin", icon: LayoutGrid }];
    const section = ADMIN_NAV_ITEMS.filter(
      (i) => pathname === i.url || pathname.startsWith(`${i.url}/`)
    ).sort((a, b) => b.url.length - a.url.length)[0];
    if (!section) {
      const rest = pathname.split("/").filter(Boolean).slice(1);
      rest.forEach((seg) => !looksLikeId(seg) && crumbs.push({ label: humanize(seg) }));
      return crumbs;
    }
    crumbs.push({ label: section.title, href: section.url, icon: section.icon });
    const rest = pathname.slice(section.url.length).split("/").filter(Boolean);
    rest.forEach((seg) => !looksLikeId(seg) && crumbs.push({ label: humanize(seg) }));
    return crumbs;
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "dashboard") {
    const crumbs: Crumb[] = [{ label: "Dashboard", href: "/dashboard" }];
    let href = "/dashboard";
    for (const seg of segments.slice(1)) {
      href += `/${seg}`;
      if (looksLikeId(seg) || seg === "event") continue;
      crumbs.push({ label: humanize(seg), href });
    }
    return crumbs;
  }
  return segments.map((seg) => ({ label: humanize(seg) }));
}

export function ShellHeader({
  children,
  isAdmin = false,
  companyTabs = null,
}: {
  children?: React.ReactNode;
  /** Shows a shortcut to the admin outside the admin area. */
  isAdmin?: boolean;
  /**
   * A company representative on a phone gets the app layout: bottom tabs
   * (CompanyTabBar), so this header drops the sidebar button there and shows
   * the VTK logo on Home, a back arrow deeper in, and the rep's initials.
   */
  companyTabs?: { userName: string } | null;
}) {
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();
  const crumbs = crumbsFor(pathname);
  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const onHome = pathname === "/dashboard";
  const backHref = companyTabs && !isCompanyTabRoot(pathname) ? activeCompanyTab(pathname) ?? "/dashboard" : null;

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 md:px-5">
      <Button
        variant="ghost"
        size="icon"
        className={`-ml-1 size-8 text-muted-foreground max-md:-ml-2.5 max-md:size-11 md:size-7 ${companyTabs ? "max-md:hidden" : ""}`}
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
      >
        <PanelLeft />
      </Button>
      {backHref && (
        <Button variant="ghost" size="icon" className="-ml-2.5 size-11 text-foreground md:hidden" asChild>
          <Link href={backHref} aria-label="Back">
            <ArrowLeft />
          </Link>
        </Button>
      )}
      {companyTabs && onHome && (
        <Link href="/dashboard" className="flex flex-1 items-center md:hidden" aria-label="VTK Career home">
          {/* eslint-disable-next-line @next/next/no-img-element -- a 2 KB logo; next/image adds nothing here */}
          <img src="/career_blue.png" alt="VTK Career" className="h-7 w-auto" />
        </Link>
      )}
      <nav
        aria-label="Breadcrumb"
        className={`flex min-w-0 flex-1 items-center gap-1.5 ${companyTabs && onHome ? "max-md:hidden" : ""}`}
      >
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          const Icon = c.icon;
          const inner = (
            <span className="inline-flex min-w-0 items-center gap-2">
              {Icon && <Icon className="size-4 shrink-0 text-[#6b6b73]" />}
              <span className="truncate">{c.label}</span>
            </span>
          );
          return (
            <span
              key={`${c.label}-${i}`}
              className={`flex min-w-0 items-center gap-1.5 ${last ? "" : "hidden sm:flex"}`}
            >
              {i > 0 && <ChevronRight className="hidden size-4 shrink-0 text-[#a1a1aa] sm:block" aria-hidden />}
              {c.href && !last ? (
                <Link
                  href={c.href}
                  className="min-w-0 rounded-md text-[15px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  {inner}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={`min-w-0 text-[15px] ${last ? "font-medium text-foreground" : "text-muted-foreground"}`}
                >
                  {inner}
                </span>
              )}
            </span>
          );
        })}
      </nav>
      <div className="flex shrink-0 items-center gap-2">
        {children}
        {isAdmin && !inAdmin && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin">
              <LayoutGrid />
              Admin
            </Link>
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className={`size-8 text-muted-foreground max-md:-mr-1.5 max-md:size-11 md:hidden ${companyTabs ? "max-md:hidden" : ""}`}
          onClick={openCommandPalette}
          aria-label="Search pages"
        >
          <Search />
        </Button>
        {companyTabs && (
          <Link
            href="/dashboard/company"
            aria-label="Your company and account"
            className="grid size-8 place-items-center rounded-full bg-[#e8f1ff] text-[11px] font-bold text-[#0b4d8c] md:hidden"
          >
            {initials(companyTabs.userName)}
          </Link>
        )}
      </div>
    </header>
  );
}
