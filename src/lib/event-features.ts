import type { CareerEventPage, HeaderButtonType } from "@/lib/schema";
import { slugifyEventName } from "@/lib/utils/slugify";

/**
 * Whether an event page shows one of its header buttons: only if it is in
 * header_buttons (admin panel) and has data (cv_upload always has data).
 * Legacy pages without header_buttons show the floorplan and the company
 * guide when they have them.
 *
 * The public floorplan is hidden outside the dev environment, whatever the
 * admin panel has enabled: the route itself redirects to the homepage, so a
 * visible button would only dead-end visitors.
 */
export function shouldShowHeaderButton(
  page: CareerEventPage & { hasActiveMatchingSoftware?: boolean },
  btn: HeaderButtonType,
  floorplanEnabled: boolean = false
): boolean {
  if (btn === "floorplan" && !floorplanEnabled) return false;
  const hasCompanyGuide = !!companyGuideFileId(page);
  const buttons = page.header_buttons;
  if (buttons === undefined) {
    if (btn === "cv_upload" || btn === "matching_software") return false;
    return btn === "floorplan" ? !!page.floorplan : hasCompanyGuide;
  }
  if (!Array.isArray(buttons) || !buttons.includes(btn)) return false;
  if (btn === "matching_software") {
    // Hidden when the matching software is deactivated (active=false).
    return page.hasActiveMatchingSoftware !== false;
  }
  if (btn === "cv_upload") return true;
  return btn === "floorplan" ? !!page.floorplan : hasCompanyGuide;
}

function companyGuideFileId(page: CareerEventPage): string | null {
  const guide = page.company_guide as string | { id?: string } | null | undefined;
  return !guide ? null : typeof guide === "string" ? guide : guide.id ?? null;
}

/** One of an event's own features, as a student's bottom tab. */
export type EventTab = {
  /** The same key as the event header's button, so the header can leave it out. */
  key: "floorplan" | "company-guide" | "matching" | "cv-upload";
  label: string;
  href: string;
  /** A file to download (the company guide), not a page. */
  download?: boolean;
};

/**
 * An event's features that can fill the student tab bar's two event slots,
 * most useful first: the fair map, the company guide, the matching software,
 * the CV upload. The tab bar takes the first two; the rest stay in the header.
 */
export function eventTabs(
  page: CareerEventPage & { hasActiveMatchingSoftware?: boolean },
  floorplanEnabled: boolean
): EventTab[] {
  const slug = page.event.series_key || slugifyEventName(page.event.name);
  const tabs: EventTab[] = [];
  if (shouldShowHeaderButton(page, "floorplan", floorplanEnabled)) {
    tabs.push({ key: "floorplan", label: "Fair map", href: `/event/${slug}/floorplan` });
  }
  if (shouldShowHeaderButton(page, "company_guide") && companyGuideFileId(page)) {
    tabs.push({
      key: "company-guide",
      label: "Guide",
      href: `/api/event/${slugifyEventName(slug)}/company-guide/download`,
      download: true,
    });
  }
  if (shouldShowHeaderButton(page, "matching_software")) {
    tabs.push({ key: "matching", label: "Matching", href: `/event/${slug}/matching-software` });
  }
  if (shouldShowHeaderButton(page, "cv_upload")) {
    tabs.push({ key: "cv-upload", label: "CV upload", href: "/forms/cv-book" });
  }
  return tabs;
}
