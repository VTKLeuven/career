import Link from "next/link";
import { CalendarDays, ScanLine, Wine } from "lucide-react";
import type { Company } from "@/lib/schema";
import type { ManagedEvent } from "@/lib/company-dashboard-data";
import { eventZoneToday, isDuringEvent } from "@/lib/utils/events";
import { MCard, MHeading, MPill, MRow, MTask, dueLabel, eventDayLabel, type PillTone } from "@/components/mobile/ui";
import type { CompanyContactPerson } from "@/lib/repos/users";
import { ContactPerson } from "./contact-person";

type Task = {
  key: string;
  href: string;
  title: string;
  meta?: string;
  deadline?: string | null;
  done: boolean;
};

/**
 * The company dashboard home, on phones and desktops alike (redesign boards
 * "A · Home on a phone" and "Dashboard"): a to-do list with deadlines, the
 * company's events and its contact person at VTK. On a desktop the contact
 * sits in a side column. Built from what the portal already tracks -- the
 * company forms of each upcoming event, the matching software and the
 * company page's logo. The redesign's quote and booth-staff tasks wait for
 * the Odoo integration.
 *
 * Each event opens /dashboard/events/<id>, which holds what the old desktop
 * event cards had: forms, matching, scans, schedules, drinks.
 *
 * While an event is active -- it is on right now, or drink ordering is open
 * for it -- a card on top links straight to its scans and, when ordering is
 * open for it, to the drinks.
 */
export function CompanyDashboardHome({
  userName,
  company,
  managedEvents,
  contactPerson,
  orderingEventId,
}: {
  userName: string;
  company: Company | null;
  managedEvents: ManagedEvent[];
  contactPerson: CompanyContactPerson | null;
  /** The event drink ordering is open for, with a booth for this company. */
  orderingEventId: string | null;
}) {
  const today = eventZoneToday();
  const isPast = (m: ManagedEvent) => {
    const day = typeof m.event.date === "string" ? m.event.date.slice(0, 10) : "";
    return /^\d{4}-\d{2}-\d{2}$/.test(day) && day < today;
  };
  const upcoming = managedEvents.filter((m) => !isPast(m)).sort((a, b) => String(a.event.date).localeCompare(String(b.event.date)));
  const past = managedEvents.filter(isPast).sort((a, b) => String(b.event.date).localeCompare(String(a.event.date)));

  const tasks: Task[] = [];
  for (const m of upcoming) {
    for (const form of m.forms) {
      tasks.push({
        key: `form-${m.event.id}-${form.id}`,
        href: `/forms/company/${m.event.id}/${form.slug}`,
        title: `Fill in ${form.displayName}`,
        meta: m.event.name,
        deadline: form.metadata?.deadline ?? null,
        done: m.completedFormIds.includes(form.id),
      });
    }
    if (m.hasMatchingSoftware) {
      tasks.push({
        key: `matching-${m.event.id}`,
        href: `/dashboard/matching-software/event/${encodeURIComponent(m.event.id)}`,
        title: "Answer the matching questions",
        meta: `${m.event.name} · matches you with students`,
        done: m.matchingSoftwareCompleted,
      });
    }
  }
  if (company) {
    tasks.push({
      key: "logo",
      href: "/dashboard/settings/information",
      title: "Add a logo to your company page",
      meta: "Students see your page from the fair's company list",
      done: !!company.logo,
    });
  }

  // Open tasks first, the nearest deadline on top; done ones sink.
  const deadlineOf = (t: Task) => (t.deadline ? new Date(t.deadline).getTime() || Infinity : Infinity);
  tasks.sort((a, b) => Number(a.done) - Number(b.done) || deadlineOf(a) - deadlineOf(b));
  const doneCount = tasks.filter((t) => t.done).length;
  const now = new Date();
  const firstName = userName.trim().split(/\s+/)[0] || userName;
  const active = upcoming.filter((m) => isDuringEvent(m.event, now) || m.event.id === orderingEventId);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <MHeading caption={company?.name} title={`Hi ${firstName}`} />

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_300px] md:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {active.map((m) => (
            <MCard
              key={`active-${m.event.id}`}
              title={m.event.name}
              aside={
                <MPill tone={isDuringEvent(m.event, now) ? "ok" : "plain"} dot>
                  {isDuringEvent(m.event, now) ? "Happening now" : "Ordering open"}
                </MPill>
              }
            >
              <MRow
                href={`/dashboard/scans/event/${encodeURIComponent(m.event.name)}`}
                icon={ScanLine}
                title="Your scans"
                caption="Students your team scanned at the booth"
              />
              {m.event.id === orderingEventId && (
                <MRow href="/dashboard/order-drinks" icon={Wine} title="Order drinks" caption="Delivered to your booth" />
              )}
            </MCard>
          ))}

          {tasks.length > 0 && (
            <MCard title="To do" aside={<span className="text-xs font-medium text-[#6b6b73]">{doneCount} of {tasks.length} done</span>}>
              {tasks.map((t) => {
                const due = t.done ? null : dueLabel(t.deadline, now);
                const state = t.done ? "done" : due && due.tone !== "plain" ? "urgent" : "open";
                return <MTask key={t.key} href={t.href} title={t.title} meta={t.meta} due={due} state={state} />;
              })}
            </MCard>
          )}

          <MCard
            title="Your events"
            aside={
              <Link href="/#all-events" className="text-[13px] font-medium text-[#0b4d8c]">
                Browse all events
              </Link>
            }
          >
            {managedEvents.length === 0 ? (
              <p className="px-4 py-6 text-sm text-[#6b6b73]">No events for your company yet.</p>
            ) : (
              [...upcoming, ...past].map((m) => {
                const openForms = m.forms.filter((f) => !m.completedFormIds.includes(f.id)).length;
                const status: { label: string; tone: PillTone } = isPast(m)
                  ? { label: "Past", tone: "plain" }
                  : openForms > 0
                    ? { label: `${openForms} to do`, tone: "warn" }
                    : { label: "Ready", tone: "ok" };
                return (
                  <MRow
                    key={m.event.id}
                    href={`/dashboard/events/${encodeURIComponent(m.event.id)}`}
                    leading={
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#ececee] bg-white text-[#3f3f46]">
                        <CalendarDays className="size-4" aria-hidden />
                      </span>
                    }
                    title={m.event.name}
                    caption={[eventDayLabel(m.event.date), m.event.location].filter(Boolean).join(" · ")}
                    trailing={<MPill tone={status.tone} dot>{status.label}</MPill>}
                  />
                );
              })
            )}
          </MCard>
        </div>

        <aside className="flex flex-col gap-4">
          <ContactPerson person={contactPerson} />
        </aside>
      </div>
    </div>
  );
}
