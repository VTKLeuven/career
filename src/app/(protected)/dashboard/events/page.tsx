import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { getUserFromCookies } from "@/lib/auth-server";
import { loadCompanyDashboard } from "@/lib/company-dashboard-data";
import { eventZoneToday } from "@/lib/utils/events";
import { MCard, MHeading, MPill, MRow, eventDayLabel } from "@/components/mobile/ui";

export const metadata: Metadata = { title: "Events" };

/**
 * The Events tab of the company portal on a phone: the company's events,
 * upcoming first. Each opens its own page (./[eventId]) with the forms,
 * scans and practical links that sit on the dashboard cards on a laptop.
 */
export default async function CompanyEventsPage() {
  const user = await getUserFromCookies();
  const { managedEvents } = await loadCompanyDashboard(user);
  const today = eventZoneToday();
  const dayOf = (date: string | undefined) => (typeof date === "string" ? date.slice(0, 10) : "");
  const upcoming = managedEvents
    .filter((m) => !(dayOf(m.event.date) && dayOf(m.event.date) < today))
    .sort((a, b) => dayOf(a.event.date).localeCompare(dayOf(b.event.date)));
  const past = managedEvents
    .filter((m) => dayOf(m.event.date) && dayOf(m.event.date) < today)
    .sort((a, b) => dayOf(b.event.date).localeCompare(dayOf(a.event.date)));

  const row = (m: (typeof managedEvents)[number], isPast: boolean) => {
    const open = m.forms.filter((f) => !m.completedFormIds.includes(f.id)).length;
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
        caption={[eventDayLabel(m.event.date, { year: isPast }), m.event.location].filter(Boolean).join(" · ")}
        trailing={
          isPast ? undefined : open > 0 ? (
            <MPill tone="warn" dot>{open} to do</MPill>
          ) : (
            <MPill tone="ok" dot>Ready</MPill>
          )
        }
      />
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <MHeading caption={user?.company?.name} title="Your events" />
      {managedEvents.length === 0 && (
        <MCard>
          <p className="px-4 py-6 text-sm text-[#6b6b73]">
            No events for your company yet. Once you book a VTK event, it shows up here with its forms and deadlines.
          </p>
        </MCard>
      )}
      {upcoming.length > 0 && <MCard title="Coming up">{upcoming.map((m) => row(m, false))}</MCard>}
      {past.length > 0 && <MCard title="Past">{past.map((m) => row(m, true))}</MCard>}
    </div>
  );
}
