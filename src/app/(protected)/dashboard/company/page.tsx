import type { Metadata } from "next";
import Image from "next/image";
import {
  Building2,
  CircleHelp,
  ExternalLink,
  Instagram,
  Mail,
  Receipt,
  ScanLine,
  Users,
} from "lucide-react";
import { getUserFromCookies } from "@/lib/auth-server";
import { fetchCompanyByIdAction } from "@/app/actions/companies";
import { hasCompanyPageAccess } from "@/lib/utils/company-access";
import { slugifyCompanyName } from "@/lib/utils/slugify";
import { getFileUrl } from "@/components/Images";
import { MAvatar, MCard, MPill, MRow } from "@/components/mobile/ui";
import { SignOutRow } from "./sign-out-row";

export const metadata: Metadata = { title: "Company" };

/**
 * The Company tab of the portal on a phone (redesign board "Company menu on
 * a phone"): the company, then everything that sits in the sidebar's
 * Settings and Online Interaction groups on a laptop, then help and sign out.
 * The redesign's "Quotes & invoices" row waits for the Odoo integration;
 * Billing holds the invoicing details until then.
 */
export default async function CompanyMenuPage() {
  const user = await getUserFromCookies();
  const company = user?.company?.id ? await fetchCompanyByIdAction(user.company.id, false, true).catch(() => null) : null;
  const logoUrl = company?.logo ? getFileUrl(company.logo) : null;
  const pageLive = company ? hasCompanyPageAccess(company) : false;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <MCard>
        <div className="flex items-center gap-3 p-4">
          {logoUrl ? (
            <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#ececee] bg-white">
              <Image src={logoUrl} alt="" fill sizes="64px" className="object-contain p-1.5" />
            </span>
          ) : (
            <MAvatar name={company?.name} square className="size-16 rounded-xl text-lg" />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xl font-bold leading-tight wrap-anywhere">{company?.name ?? "Your company"}</div>
            <div className="text-[13px] text-[#6b6b73] wrap-anywhere">Signed in as {user?.name || user?.email}</div>
          </div>
        </div>
      </MCard>

      <MCard>
        <MRow
          href="/dashboard/settings/information"
          icon={Building2}
          title="Company information"
          caption={pageLive ? (company?.logo ? "Your public page is live" : "Live · add a logo") : "What students see about you"}
          trailing={!company?.logo ? <MPill tone="warn">Add logo</MPill> : undefined}
        />
        {company && pageLive && (
          <MRow
            href={`/company/${slugifyCompanyName(company.name ?? "")}`}
            icon={ExternalLink}
            title="View your public page"
            caption="As students see it"
          />
        )}
        <MRow href="/dashboard/settings/users" icon={Users} title="Team" caption="Who can sign in for your company" />
        <MRow href="/dashboard/settings/billing" icon={Receipt} title="Billing" caption="Invoice address and VAT" />
      </MCard>

      <MCard>
        <MRow href="/dashboard/scans" icon={ScanLine} title="All scans" caption="Every student your team scanned" />
        <MRow href="/dashboard/online-interaction/social-media-post" icon={Instagram} title="Social media post" />
        <MRow href="/dashboard/online-interaction/mailing" icon={Mail} title="Mailing" />
      </MCard>

      <MCard>
        <MRow href="/contact" icon={CircleHelp} title="Help and contact" />
        <SignOutRow />
      </MCard>
    </div>
  );
}
