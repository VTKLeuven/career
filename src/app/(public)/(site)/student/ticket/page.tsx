import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ChevronRight } from "lucide-react";
import { getStudentFromCookies } from "@/lib/auth-student";
import { listStudentEventRegistrations, type StudentEventRegistration } from "@/lib/repos/forms";
import { eventZoneToday } from "@/lib/utils/events";
import { labelForProgramme, labelForYear } from "@/lib/study-options";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My ticket",
  robots: { index: false },
};

/** "Thu 11 March", from a wall-clock date (read as UTC so it stays that day). */
function dayLabel(date: string | null): string | null {
  if (!date) return null;
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
}

/**
 * /student/ticket: the student's ticket for their next event, full screen
 * (redesign board "Ticket full screen"). The QR code is the one the
 * registration mail carries -- the scan link's uuid without hyphens -- so the
 * entrance and the companies' scanners read it the same way. Today's event
 * comes first, then the nearest upcoming one; other upcoming tickets follow.
 */
export default async function StudentTicketPage() {
  const student = await getStudentFromCookies();
  if (!student) {
    redirect(`/student-login?redirectTo=${encodeURIComponent("/student/ticket")}`);
  }

  const registrations = await listStudentEventRegistrations(student.id).catch(() => [] as StudentEventRegistration[]);
  const today = eventZoneToday();
  const tickets = registrations
    .filter((r) => r.attendant_uuid && r.event?.date && r.event.date.slice(0, 10) >= today)
    .sort((a, b) => String(a.event!.date).localeCompare(String(b.event!.date)));

  const name = [student.first_name, student.last_name].filter(Boolean).join(" ") || student.email;
  const study = [student.study_years?.[0] && labelForYear(student.study_years[0]), student.study_programmes?.[0] && labelForProgramme(student.study_programmes[0])]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-10">
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">Your ticket</h1>
      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-[#eef0f3] bg-white p-6 text-center shadow-[0_8px_24px_-14px_rgba(16,24,40,0.22)]">
          <CalendarDays className="mx-auto size-10 text-neutral-400" aria-hidden />
          <h2 className="mt-3 text-lg font-semibold">No ticket for an upcoming event</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Register for an event and your ticket shows up here. It is also in the confirmation mail.
          </p>
          <Link
            href="/#all-events"
            className="mt-4 inline-flex h-11 items-center rounded-full bg-vtk-blue px-5 text-sm font-semibold text-white"
          >
            See the events
          </Link>
        </div>
      ) : (
        tickets.map((t, i) => {
          const code = t.attendant_uuid!.replace(/-/g, "");
          const hours = [t.event!.start_hour, t.event!.end_hour].filter(Boolean).map((h) => h!.slice(0, 5)).join("–");
          return (
            <article key={t.id} className="overflow-hidden rounded-3xl bg-vtk-blue text-white">
              <div className="p-5">
                <div className="text-[13px] opacity-85">
                  {[t.event!.name, dayLabel(t.event!.date), hours].filter(Boolean).join(" · ")}
                </div>
                <div className="mt-1 text-[26px] font-bold leading-tight">{name}</div>
                {study && <div className="text-sm opacity-90">{study}</div>}
              </div>
              <div className="mx-[18px] border-t-2 border-dashed border-white/35" aria-hidden />
              <div className="m-[18px] grid place-items-center rounded-2xl bg-white p-3.5 text-neutral-900">
                {/* The same QR service the registration mail uses; only the scan code is sent. */}
                {/* eslint-disable-next-line @next/next/no-img-element -- an external, generated image */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=440x440&margin=0&data=${code}`}
                  alt={`QR code for your ${t.event!.name ?? "event"} ticket`}
                  width={220}
                  height={220}
                  className="size-[220px]"
                  loading={i === 0 ? "eager" : "lazy"}
                />
                <div className="mt-2 font-mono text-[13px] font-bold tracking-[0.08em] break-all text-center">{code.slice(0, 8)}</div>
              </div>
              <p className="px-5 pb-5 text-center text-[13px] opacity-90">
                Show this at the entrance. Companies scan it to remember you.
              </p>
            </article>
          );
        })
      )}
      {tickets.length > 0 && (
        <p className="text-center text-xs text-neutral-500">Turn your screen brightness up if a scanner struggles.</p>
      )}
      <Link
        href="/student/registrations"
        className="flex min-h-12 items-center justify-between rounded-2xl border border-[#eef0f3] bg-white px-4 text-sm font-semibold"
      >
        All my registrations
        <ChevronRight className="size-4 text-neutral-400" aria-hidden />
      </Link>
    </div>
  );
}
