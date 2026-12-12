import { CalendarCheck, ChevronRight, FileUser, GraduationCap, Star, Ticket } from "lucide-react";
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { StudentSignOutRow } from "./sign-out-row";

/**
 * The top of /student/account on a phone: the student app's "Me" tab
 * (redesign board "Me: one page for the student account"). One list for
 * everything that is the student's own -- ticket, events, saved companies,
 * study, CV book -- above the account cards the page already had.
 */
export function MeHub({
  name,
  viaSso,
  study,
  cvBookOptOut,
}: {
  name: string;
  viaSso: boolean;
  study: string | null;
  cvBookOptOut: boolean;
}) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .filter((_, i, a) => i === 0 || i === a.length - 1)
      .join("")
      .toUpperCase() || "?";
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-2 md:hidden">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e8f1ff] text-base font-bold text-vtk-blue" aria-hidden>
          {initials}
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight wrap-anywhere">{name}</h1>
          <p className="text-[13px] text-neutral-500">
            {viaSso ? "Signed in with your vtk.be account" : "Signed in with your email"}
          </p>
        </div>
      </div>

      <Group>
        <HubRow href="/student/ticket" icon={Ticket} title="My ticket" caption="Show it at the entrance" />
        <HubRow href="/student/registrations" icon={CalendarCheck} title="My events" caption="Everything you registered for" />
        <HubRow href="/student/liked-companies" icon={Star} title="Saved companies" caption="The companies you starred" />
      </Group>

      <Group>
        <HubRow href="/student/study-details" icon={GraduationCap} title="Study" caption={study || "Add what you study"} />
        <HubRow
          href="#cv-book"
          icon={FileUser}
          title="Show my CV in the CV book"
          caption={cvBookOptOut ? "Off: companies can't find or open your CV" : "On: companies with CV book access can read it"}
          trailing={
            <span
              aria-hidden
              className={`relative h-6 w-10 shrink-0 rounded-full ${cvBookOptOut ? "bg-neutral-300" : "bg-vtk-blue"}`}
            >
              <span className={`absolute top-[3px] size-[18px] rounded-full bg-white shadow ${cvBookOptOut ? "left-[3px]" : "left-[19px]"}`} />
            </span>
          }
        />
      </Group>

      <Group>
        <StudentSignOutRow />
      </Group>

      <h2 className="mt-2 text-lg font-semibold">Account details</h2>
    </div>
  );
}

function Group({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#eef0f3] bg-white shadow-[0_8px_24px_-14px_rgba(16,24,40,0.22)]">
      {children}
    </div>
  );
}

function HubRow({
  href,
  icon: Icon,
  title,
  caption,
  trailing,
}: {
  href: string;
  icon: ComponentType<{ className?: string }>;
  title: string;
  caption?: string;
  trailing?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center gap-3 border-b border-[#eef0f3] px-4 py-2.5 last:border-b-0 active:bg-neutral-50"
    >
      <Icon className="size-5 shrink-0 text-vtk-blue" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        {caption && <span className="block text-[13px] text-neutral-500">{caption}</span>}
      </span>
      {trailing ?? <ChevronRight className="size-5 shrink-0 text-neutral-400" aria-hidden />}
    </Link>
  );
}
