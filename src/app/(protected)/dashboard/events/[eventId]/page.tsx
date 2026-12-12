import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, Info, MapPin, ScanLine, Sparkles, Wine } from "lucide-react";
import { getUserFromCookies } from "@/lib/auth-server";
import { loadCompanyDashboard } from "@/lib/company-dashboard-data";
import { getBoothIdForCompany, getBoothWithCompany } from "@/lib/repos/booths";
import { isDevEnvironment } from "@/lib/dev-environment";
import { eventZoneToday, isDuringEvent } from "@/lib/utils/events";
import { MCard, MPill, MRow, MTask, dueLabel, eventDayLabel } from "@/components/mobile/ui";

export const metadata: Metadata = { title: "Event" };

/**
 * One event, for the company (redesign board "Event page on a phone"): the
 * slate banner, then what the rep has to do for it and what they can open.
 * Everything here was already on the dashboard's event card; on a phone it
 * gets a page of its own so the list stays readable.
 *
 * The redesign's quote and booth-staff rows need the Odoo integration and
 * are left out until it exists.
 */
export default async function CompanyEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const user = await getUserFromCookies();
  const { company, managedEvents, orderingEventId } = await loadCompanyDashboard(user);
  // Only the company's own events: loadCompanyDashboard() already limits it.
  const managed = managedEvents.find((m) => m.event.id === decodeURIComponent(eventId));
  if (!company || !managed) notFound();

  const { event, forms, completedFormIds } = managed;
  const today = eventZoneToday();
  const day = typeof event.date === "string" ? event.date.slice(0, 10) : "";
  const isPast = !!day && day < today;
  const during = isDuringEvent(event);
  const now = new Date();

  // The booth number, from the event's own floorplan when it has one.
  const boothId = await getBoothIdForCompany(company.id, event.id).catch(() => null);
  const booth = boothId ? await getBoothWithCompany(boothId).catch(() => null) : null;
  const showFloorplan = isDevEnvironment() && event.status === "published" && !!event.href;

  const doneForms = forms.filter((f) => completedFormIds.includes(f.id)).length;
  const hours = [event.start_hour, event.end_hour].filter(Boolean).join("–");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="-mx-3 -mt-4 flex flex-col gap-1 bg-[#2f4058] px-4 pt-4 pb-5 text-white sm:mx-0 sm:mt-0 sm:rounded-xl">
        <div className="text-sm opacity-85">
          {[eventDayLabel(event.date, { year: isPast }), hours, event.location].filter(Boolean).join(" · ") || "Date to be announced"}
        </div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight">{event.name}</h1>
        {isPast && <div className="text-sm opacity-85">This event is over. Your scans stay available.</div>}
      </div>

      {forms.length > 0 && !isPast && (
        <MCard
          title="Forms"
          aside={<span className="text-xs font-medium text-[#6b6b73]">{doneForms} of {forms.length} done</span>}
        >
          {forms.map((form) => {
            const done = completedFormIds.includes(form.id);
            const due = done ? null : dueLabel(form.metadata?.deadline, now);
            return (
              <MTask
                key={form.id}
                href={`/forms/company/${event.id}/${form.slug}`}
                title={form.displayName}
                meta={done ? "Sent · you can still review your answers" : undefined}
                due={due}
                state={done ? "done" : due && due.tone !== "plain" ? "urgent" : "open"}
              />
            );
          })}
        </MCard>
      )}

      <MCard>
        {managed.hasMatchingSoftware && !isPast && (
          <MRow
            href={`/dashboard/matching-software/event/${encodeURIComponent(event.id)}`}
            icon={Sparkles}
            title="Matching software"
            caption={managed.matchingSoftwareCompleted ? "Answered" : "Tell us who you are looking for"}
            trailing={managed.matchingSoftwareCompleted ? <MPill tone="ok" dot>Done</MPill> : undefined}
          />
        )}
        <MRow
          href={`/dashboard/scans/event/${encodeURIComponent(event.name)}`}
          icon={ScanLine}
          title="Scans"
          caption="Students your team scanned at the booth"
        />
        {managed.hasStudentSchedulesAccess && managed.hasSchedules && during && (
          <MRow
            href={`/dashboard/schedules/event/${encodeURIComponent(event.id)}`}
            icon={CalendarClock}
            title="Student schedules"
            caption="Who is coming to your booth when"
          />
        )}
        {/* Only the event drink ordering is open for (admin ordering settings). */}
        {event.id === orderingEventId && (
          <MRow href="/dashboard/order-drinks" icon={Wine} title="Order drinks" caption="Delivered to your booth" />
        )}
        <MRow
          href={showFloorplan ? `${event.href}/floorplan` : undefined}
          icon={MapPin}
          title="Booth & map"
          caption={booth?.booth_number != null ? `Booth ${booth.booth_number}` : "Booth numbers are assigned before the fair"}
          trailing={booth?.booth_number != null && !showFloorplan ? <MPill tone="yellow">Booth {booth.booth_number}</MPill> : undefined}
        />
        {event.status === "published" && event.href && (
          <MRow href={event.href} icon={Info} title="Event page" caption="Programme, location and practical info" />
        )}
      </MCard>
    </div>
  );
}
