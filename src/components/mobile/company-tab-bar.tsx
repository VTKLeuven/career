"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Building2, CalendarDays, House } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The company portal's bottom tabs on a phone (redesign: "Phones keep the app
 * layout ... Home · Events · Jobs & CVs · Company"). Laptops keep the sidebar;
 * this renders below `md` only, and only for company representatives -- the
 * admin and the shifter dashboard have no phone layout of their own.
 *
 * Each tab also owns the older pages it leads to, so the right tab stays lit
 * when a rep follows a link deeper (an event's scans light Events, the
 * settings pages light Company).
 */
export const COMPANY_TABS = [
  { href: "/dashboard", label: "Home", icon: House, owns: [] as string[] },
  {
    href: "/dashboard/events",
    label: "Events",
    icon: CalendarDays,
    owns: ["/dashboard/events", "/dashboard/scans", "/dashboard/schedules", "/dashboard/matching-software", "/dashboard/order-drinks", "/dashboard/event"],
  },
  { href: "/dashboard/job-platform/cv-book", label: "Jobs & CVs", icon: BriefcaseBusiness, owns: ["/dashboard/job-platform"] },
  {
    href: "/dashboard/company",
    label: "Company",
    icon: Building2,
    owns: ["/dashboard/company", "/dashboard/settings", "/dashboard/online-interaction"],
  },
] as const;

export function activeCompanyTab(pathname: string): string | null {
  if (pathname === "/dashboard") return "/dashboard";
  for (const tab of COMPANY_TABS) {
    if (tab.owns.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return tab.href;
  }
  return null;
}

/** True on the page a tab opens, where the app bar shows no back button. */
export function isCompanyTabRoot(pathname: string): boolean {
  return COMPANY_TABS.some((t) => t.href === pathname) || pathname === "/dashboard/job-platform/vacancies";
}

export function CompanyTabBar() {
  const pathname = usePathname() ?? "";
  const active = activeCompanyTab(pathname);
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#ececee] bg-white px-1 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      {COMPANY_TABS.map(({ href, label, icon: Icon }) => {
        const on = active === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex min-h-13 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
              on ? "text-[#18181b]" : "text-[#6b6b73]"
            )}
          >
            <span className={cn("rounded-full px-3.5 py-0.5", on && "bg-[#ebebed]")}>
              <Icon className="size-5" aria-hidden />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
