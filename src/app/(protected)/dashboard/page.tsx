import { getUserFromCookies } from "@/lib/auth-server";
import { loadCompanyDashboard } from "@/lib/company-dashboard-data";
import { getUpcomingEventsWithFallback } from "@/lib/utils/events";
import { DashboardHome } from "./dashboard-client";
import { MobileDashboardHome } from "./mobile-home";

/**
 * The company dashboard home: the company's events with their forms,
 * matching software, schedules and ordering, and the upcoming events.
 * On a phone, the same data as a to-do list (./mobile-home.tsx).
 *
 * Loaded on the server by loadCompanyDashboard(), in parallel.
 */
export default async function DashboardPage() {
  // The (protected) layout already turned away visitors who are not signed in.
  const user = await getUserFromCookies();
  const { events, company, managedEvents, orderingEnabled } = await loadCompanyDashboard(user);

  return (
    <div className="flex flex-col gap-4">
      {company && <MobileDashboardHome userName={user?.name || user?.email || ""} company={company} managedEvents={managedEvents} />}
      <div className={company ? "max-md:hidden" : undefined}>
        <DashboardHome
          managedEvents={managedEvents}
          upcomingEvents={getUpcomingEventsWithFallback(events, 4)}
          orderingEnabled={orderingEnabled}
        />
      </div>
    </div>
  );
}
