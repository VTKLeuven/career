import type { Metadata } from "next";
import { loadHomepageData } from "@/lib/homepage-data";
import { listCompanyCardsForEvent } from "@/lib/repos/company";
import { hasCompanyPageAccess } from "@/lib/utils/company-access";
import { slugifyCompanyName } from "@/lib/utils/slugify";
import { eventZoneToday } from "@/lib/utils/events";
import { getFileUrl } from "@/components/Images";
import { CompanyList, type CompanyListItem } from "./company-list";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Companies" };

/**
 * The student app's Companies tab (redesign board "Companies"): the
 * companies at the next fair, searchable, each with its star. The same list
 * the event page's "Explore companies" grid shows, as a phone list. Public:
 * anyone may browse it; the star asks a visitor to sign in.
 */
export default async function StudentCompaniesPage() {
  const { events } = await loadHomepageData().catch(() => ({ events: [] }));
  const today = eventZoneToday();
  const upcoming = (events ?? [])
    .filter((e) => typeof e.date === "string" && e.date.slice(0, 10) >= today)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  // The nearest fair whose company list is out; a fair announced before its
  // sales would otherwise leave the tab empty while the next one is full.
  let next = upcoming[0];
  let cards: Awaited<ReturnType<typeof listCompanyCardsForEvent>> = [];
  for (const event of upcoming.slice(0, 4)) {
    const rows = await listCompanyCardsForEvent(event.id);
    if (rows.length > 0) {
      next = event;
      cards = rows;
      break;
    }
  }

  const companies: CompanyListItem[] = cards.map((c) => ({
    id: c.id,
    name: c.name ?? "",
    logoUrl: c.logo ? getFileUrl(c.logo) ?? null : null,
    // A company page exists only while the company holds it this year.
    href: hasCompanyPageAccess(c) && c.name ? `/company/${slugifyCompanyName(c.name)}` : null,
    summary: c.short_description ? stripTags(c.short_description) : null,
  }));

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-10">
      <div className="mb-4 flex flex-col gap-1">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight">Companies</h1>
        <p className="text-[13px] font-medium text-neutral-500">
          {next ? `${companies.length} at ${next.name}` : "No upcoming fair right now"}
        </p>
      </div>
      <CompanyList companies={companies} />
    </div>
  );
}

/** The short description is sanitised HTML; the list shows one line of plain text. */
function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
