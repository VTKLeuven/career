import "server-only";

import type { AppUser, CareerEvent, Company } from "@/lib/schema";
import { fetchEventsAction } from "@/app/actions/events";
import { fetchCompanyByIdAction } from "@/app/actions/companies";
import {
  fetchCompanyFormsForEventAction,
  checkCompanyFormCompletionBatchWithCompulsoryAction,
} from "@/app/actions/forms";
import {
  getMatchingSoftwareForEventAction,
  getCompanyMatchingResponseAction,
} from "@/app/actions/matching-software";
import { hasSchedulesForEventAction } from "@/app/actions/schedules";
import { getCompanyOrderingTabInfo } from "@/lib/company-ordering";
import { getOrderingSettings } from "@/lib/repos/ordering-settings";
import { hasGrant } from "@/lib/utils/company-access";
import { getCompanyEvents, getCompanyOptionIds } from "@/lib/utils/company-events";
import { formDisplayName } from "@/lib/form-fields";

/** One of the company's events, with everything its card and its phone page show. */
export type ManagedEvent = {
  event: CareerEvent;
  /** `displayName` is the company-facing name, already resolved on the server. */
  forms: Array<{ id: string; displayName: string; slug: string; metadata?: { deadline?: string } }>;
  completedFormIds: string[];
  hasMatchingSoftware: boolean;
  matchingSoftwareCompleted: boolean;
  hasSchedules: boolean;
  hasStudentSchedulesAccess: boolean;
};

export type CompanyDashboard = {
  /** Every event, for the "upcoming events" grid. */
  events: CareerEvent[];
  company: Company | null;
  managedEvents: ManagedEvent[];
  orderingEnabled: boolean;
  /**
   * The event drink ordering is open for (the ordering settings' active
   * event), when it is open and the company has a booth there; else null.
   */
  orderingEventId: string | null;
};

/**
 * The company dashboard's data: the company's events with their forms,
 * matching software, schedules and ordering. Loaded on the server, in
 * parallel -- the page used to be a client component that fired ten-odd server
 * actions on mount, and Next runs a client's server actions one at a time.
 *
 * Shared by the dashboard home and the phone Events pages, so the to-do list
 * and the event pages cannot disagree about what is done.
 */
export async function loadCompanyDashboard(user: AppUser | undefined): Promise<CompanyDashboard> {
  const [events, company, orderingSettings] = await Promise.all([
    fetchEventsAction().then((rows) => (rows ?? []) as CareerEvent[]),
    user?.company?.id ? fetchCompanyByIdAction(user.company.id, false, true) : Promise.resolve(null),
    getOrderingSettings(),
  ]);

  const [managedEvents, ordering] = await Promise.all([
    company ? Promise.all(getCompanyEvents(events, company).map((event) => loadManagedEvent(event, company))) : Promise.resolve([]),
    company ? getCompanyOrderingTabInfo(company.id) : Promise.resolve(null),
  ]);

  return {
    events,
    company,
    managedEvents,
    orderingEnabled: !!ordering?.enabled && !!ordering.boothId,
    orderingEventId: ordering?.enabled && ordering.boothId ? orderingSettings.activeEventId : null,
  };
}

async function loadManagedEvent(event: CareerEvent, company: Company): Promise<ManagedEvent> {
  const [forms, matchingSoftware, hasSchedules] = await Promise.all([
    fetchCompanyFormsForEventAction(event.id, getCompanyOptionIds(company)).catch((error) => {
      console.error("[dashboard] Error fetching company forms:", error);
      return [];
    }),
    getMatchingSoftwareForEventAction(event.id).catch(() => null),
    hasSchedulesForEventAction(event.id).catch(() => false),
  ]);

  // Completed: compulsory forms need the exact version, others any version.
  const formsForCheck = forms.map((f) => ({
    formId: f.id,
    formVersionId: f.activeVersion.id,
    versionNumber: f.activeVersion.version_number,
    isCompulsory: (f.metadata as { is_compulsory?: boolean })?.is_compulsory === true,
  }));
  const [completed, matchingResponse] = await Promise.all([
    formsForCheck.length > 0
      ? checkCompanyFormCompletionBatchWithCompulsoryAction([company.id], formsForCheck)
      : Promise.resolve(new Map<string, Set<string>>()),
    matchingSoftware ? getCompanyMatchingResponseAction(company.id, matchingSoftware.id).catch(() => null) : Promise.resolve(null),
  ]);

  return {
    event,
    // Only what the card shows -- not each form's full schema, nor its
    // internal admin name: companies see the display name.
    forms: forms.map((f) => ({
      id: f.id,
      displayName: formDisplayName(f, f.metadata),
      slug: f.slug,
      metadata: { deadline: (f.metadata as { deadline?: string } | undefined)?.deadline },
    })),
    completedFormIds: [...(completed.get(company.id) ?? [])],
    hasMatchingSoftware: !!matchingSoftware,
    matchingSoftwareCompleted:
      !!matchingResponse?.ocia_answers && Object.keys(matchingResponse.ocia_answers).length >= 13,
    hasSchedules,
    // AnyStatus catches sub-options that may be inactive or in a different structure.
    hasStudentSchedulesAccess: hasGrant(company, "student_schedules"),
  };
}

export { DRINK_ORDERING_EVENT_ID } from "./company-dashboard-data-shared";
