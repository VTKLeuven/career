"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, BriefcaseBusiness, FileUp, House, Map, Sparkles, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EventTab } from "@/lib/event-features";
import { useStudentTabs } from "./student-tabs-context";

type Tab = { key: string; href: string; label: string; icon: typeof House; download?: boolean; owns: (path: string) => boolean };

const EVENT_TAB_ICONS: Record<EventTab["key"], typeof House> = {
  floorplan: Map,
  "company-guide": BookOpen,
  matching: Sparkles,
  "cv-upload": FileUp,
};

function fromEventTab(tab: EventTab): Tab {
  return {
    ...tab,
    icon: EVENT_TAB_ICONS[tab.key],
    owns: (p) => !tab.download && (p === tab.href || p.startsWith(`${tab.href}/`)),
  };
}

/**
 * The student app's bottom tabs on a phone: Jobs · [event] · Home · [event] ·
 * Me. The two event slots are blank until the student is in an event (its
 * page or a sub-page) that has features of its own -- the fair map, the
 * company guide, the matching software, the CV upload; the event page
 * registers them (RegisterEventTabs) and the first two fill the slots.
 * Anything in this bar is left out of the header on a phone, and the rest
 * stays there.
 *
 * Jobs opens the vacancies, which are gated to the dev environment
 * (docs/design-decisions.md, decision 7): on production its slot is blank.
 * Every slot keeps its place, so Home is always in the middle.
 *
 * Only for a signed-in student and only below `md`.
 */
export function StudentTabBar() {
  const pathname = usePathname() ?? "/";
  const { jobs, eventTabs } = useStudentTabs();
  const slots: (Tab | null)[] = [
    jobs
      ? { key: "jobs", href: "/vacancies", label: "Jobs", icon: BriefcaseBusiness, owns: (p) => p.startsWith("/vacancies") }
      : null,
    eventTabs[0] ? fromEventTab(eventTabs[0]) : null,
    { key: "home", href: "/", label: "Home", icon: House, owns: (p) => p === "/" },
    eventTabs[1] ? fromEventTab(eventTabs[1]) : null,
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
      {slots.map((tab, i) => {
        if (!tab) return <span key={`blank-${i}`} className="min-h-13 flex-1" aria-hidden />;
        const { key, href, label, icon: Icon, download, owns } = tab;
        const on = owns(pathname);
        const className = cn(
          "flex min-h-13 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
          on ? "text-vtk-blue" : "text-[#62626b]"
        );
        const content = (
          <>
            <Icon className="size-5" aria-hidden />
            {label}
          </>
        );
        return download ? (
          <a key={key} href={href} download className={className}>
            {content}
          </a>
        ) : (
          <Link key={key} href={href} aria-current={on ? "page" : undefined} className={className}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
