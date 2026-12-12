"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Star } from "lucide-react";
import { CompanyLikeButton } from "@/components/CompanyLikeButton";
import { useStudentLikedCompanies } from "@/providers/StudentLikedCompaniesProvider";

export type CompanyListItem = {
  id: string;
  name: string;
  logoUrl: string | null;
  /** The public company page, when the company has one. */
  href: string | null;
  summary: string | null;
};

/** Search and a "Saved" filter over the fair's companies; filtered in the browser, the list is short. */
export function CompanyList({ companies }: { companies: CompanyListItem[] }) {
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const { isStudent, likedIds } = useStudentLikedCompanies();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter(
      (c) =>
        (!savedOnly || likedIds.has(c.id)) &&
        (!q || c.name.toLowerCase().includes(q) || (c.summary ?? "").toLowerCase().includes(q))
    );
  }, [companies, query, savedOnly, likedIds]);

  return (
    <div className="flex flex-col gap-3">
      <label className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 size-4 text-neutral-400" aria-hidden />
        <span className="sr-only">Search companies</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search companies"
          className="h-11 w-full rounded-full border border-[#d6e6fa] bg-white pr-4 pl-10 text-base outline-none focus-visible:ring-2 focus-visible:ring-vtk-blue"
        />
      </label>
      {isStudent && (
        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${
              savedOnly ? "border-vtk-blue bg-vtk-blue text-white" : "border-[#d6e6fa] bg-white text-vtk-blue"
            }`}
          >
            <Star className={`size-3.5 ${savedOnly ? "fill-white" : ""}`} aria-hidden />
            Saved · {companies.filter((c) => likedIds.has(c.id)).length}
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-[#eef0f3] bg-white px-4 py-6 text-sm text-neutral-500">
          {companies.length === 0 ? "The company list for the next fair is not out yet." : "No company matches."}
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-[#eef0f3] bg-white shadow-[0_8px_24px_-14px_rgba(16,24,40,0.22)]">
          {shown.map((c) => {
            const body = (
              <>
                <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#eef0f3] bg-white text-[13px] font-extrabold text-neutral-600">
                  {c.logoUrl ? (
                    <Image src={c.logoUrl} alt="" fill sizes="40px" className="object-contain p-1" />
                  ) : (
                    c.name.slice(0, 2).toUpperCase()
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold wrap-anywhere">{c.name}</span>
                  {c.summary && <span className="block truncate text-[13px] text-neutral-500">{c.summary}</span>}
                </span>
              </>
            );
            return (
              <li key={c.id} className="flex items-center gap-2 border-b border-[#eef0f3] pr-3 last:border-b-0">
                {c.href ? (
                  <Link href={c.href} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 active:bg-neutral-50">
                    {body}
                  </Link>
                ) : (
                  <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4">{body}</div>
                )}
                <CompanyLikeButton companyId={c.id} inline className="shadow-none" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
