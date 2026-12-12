import { getUserFromCookies } from "@/lib/auth-server";
import { loadCompanyDashboard } from "@/lib/company-dashboard-data";
import { getCompanyContactPerson } from "@/lib/repos/users";
import { getUpcomingEventsWithFallback } from "@/lib/utils/events";
import { DashboardHome } from "./dashboard-client";
import { CompanyDashboardHome } from "./company-home";

/**
 * The company dashboard home: a to-do list, the company's events and its
 * contact person at VTK (./company-home.tsx), the same on a phone and a
 * desktop. Loaded on the server by loadCompanyDashboard(), in parallel.
 *
 * An account without a company (an admin looking around) keeps the older
 * event cards and the upcoming events.
 */
export default async function DashboardPage() {
  // The (protected) layout already turned away visitors who are not signed in.
  const user = await getUserFromCookies();
  const [{ events, company, managedEvents, orderingEnabled, orderingEventId }, contactPerson] = await Promise.all([
    loadCompanyDashboard(user),
    user?.company?.id ? getCompanyContactPerson(user.company.id).catch(() => null) : Promise.resolve(null),
  ]);

  if (company) {
    return (
      <CompanyDashboardHome
        userName={user?.name || user?.email || ""}
        company={company}
        managedEvents={managedEvents}
        contactPerson={contactPerson}
        orderingEventId={orderingEventId}
      />
    );
  }

  return (
    <DashboardHome
      managedEvents={managedEvents}
      upcomingEvents={getUpcomingEventsWithFallback(events, 4)}
      orderingEnabled={orderingEnabled}
    />
  );
}
