"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, BriefcaseBusiness, House, Map, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { key: string; href: string; label: string; icon: typeof House; owns: (path: string) => boolean };

/**
 * The student app's bottom tabs on a phone (redesign: "Home is the normal
 * homepage, also when signed in ... the bottom tabs (Home · Fair map ·
 * Companies · Jobs · Me) lead to the student's own pages"). Only for a
 * signed-in student and only below `md`.
 *
 * Fair map and Jobs open the public floorplan and the vacancies, which are
 * gated to the dev environment (docs/design-decisions.md, decision 7): on
 * production those two tabs are not there.
 */
export function StudentTabBar({
  floorplanHref,
  showGated,
}: {
  /** The next fair's floorplan, or null when there is no upcoming event. */
  floorplanHref: string | null;
  /** DEV_ENVIRONMENT: the floorplan and the vacancies are visible. */
  showGated: boolean;
}) {
  const pathname = usePathname() ?? "/";
  const tabs: Tab[] = [
    { key: "home", href: "/", label: "Home", icon: House, owns: (p) => p === "/" },
    ...(showGated && floorplanHref
      ? [{ key: "map", href: floorplanHref, label: "Fair map", icon: Map, owns: (p: string) => /^\/event\/[^/]+\/floorplan/.test(p) }]
      : []),
    {
      key: "companies",
      href: "/student/companies",
      label: "Companies",
      icon: Building2,
      owns: (p) => p.startsWith("/student/companies") || p.startsWith("/company/"),
    },
    ...(showGated
      ? [{ key: "jobs", href: "/vacancies", label: "Jobs", icon: BriefcaseBusiness, owns: (p: string) => p.startsWith("/vacancies") }]
      : []),
    {
      key: "me",
      href: "/student/account",
      label: "Me",
      icon: UserRound,
      owns: (p) => p.startsWith("/student/") && !p.startsWith("/student/companies"),
    },
  ];
  return (
    <nav
      aria-label="Student"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#e4e4e7] bg-white px-1 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      {tabs.map(({ key, href, label, icon: Icon, owns }) => {
        const on = owns(pathname);
        return (
          <Link
            key={key}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex min-h-13 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
              on ? "text-vtk-blue" : "text-[#62626b]"
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
