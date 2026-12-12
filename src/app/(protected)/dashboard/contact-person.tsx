"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronRight, ExternalLink, Mail, Phone } from "lucide-react";
import { getFileUrl } from "@/components/Images";
import { MAvatar } from "@/components/mobile/ui";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CompanyContactPerson } from "@/lib/repos/users";

/** The general address when no one is assigned (the same one the footer and /contact give). */
const GENERAL_EMAIL = "bedrijvenrelaties@vtk.be";

function Avatar({ person, size }: { person: CompanyContactPerson | null; size: "sm" | "lg" }) {
  const box = size === "lg" ? "size-14" : "size-10";
  const url = person?.avatar ? getFileUrl(person.avatar, { width: 112, height: 112 }) : null;
  if (url) {
    return <Image src={url} alt="" width={56} height={56} className={`${box} shrink-0 rounded-full object-cover`} />;
  }
  return <MAvatar name={person?.name ?? "VTK"} className={size === "lg" ? "size-14 text-base" : undefined} />;
}

/**
 * "Your contact person" on the company dashboard (redesign board "Your
 * contact at VTK"): a card that opens a modal with how to reach the VTK
 * person assigned to the company. Without one, it points to the general
 * business-relations address.
 */
export function ContactPerson({ person }: { person: CompanyContactPerson | null }) {
  const [open, setOpen] = useState(false);
  const firstName = person?.name.split(/\s+/)[0];
  const action =
    "flex min-h-11 items-center gap-3 rounded-lg border border-[#ececee] px-3 text-sm font-medium hover:bg-neutral-50";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-[#ececee] bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-neutral-50"
      >
        <Avatar person={person} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-[#6b6b73]">Your contact person</span>
          <span className="block truncate text-[15px] font-semibold">{person?.name ?? "VTK business relations"}</span>
          {person?.title && <span className="block truncate text-[13px] text-[#6b6b73]">{person.title}</span>}
        </span>
        <ChevronRight className="size-4 shrink-0 text-[#a1a1aa]" aria-hidden />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <Avatar person={person} size="lg" />
              <div className="min-w-0 text-left">
                <DialogTitle className="truncate">{person?.name ?? "VTK business relations"}</DialogTitle>
                <DialogDescription>
                  {person ? person.title || "Your contact at VTK" : "No one is assigned to your company yet"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <p className="text-sm text-[#52525b]">
            {person
              ? `Questions about your events, forms or booth? ${firstName} is the one to ask.`
              : "Questions about your events, forms or booth? Write to the business relations team."}
          </p>
          <div className="flex flex-col gap-2">
            {(person?.email || !person) && (
              <a href={`mailto:${person?.email ?? GENERAL_EMAIL}`} className={action}>
                <Mail className="size-4 shrink-0 text-[#0b4d8c]" aria-hidden />
                <span className="min-w-0 truncate">{person?.email ?? GENERAL_EMAIL}</span>
              </a>
            )}
            {person?.tel && (
              <a href={`tel:${person.tel.replace(/[^\d+]/g, "")}`} className={action}>
                <Phone className="size-4 shrink-0 text-[#0b4d8c]" aria-hidden />
                {person.tel}
              </a>
            )}
            {person?.profileLink && (
              <a href={person.profileLink} target="_blank" rel="noopener noreferrer" className={action}>
                <ExternalLink className="size-4 shrink-0 text-[#0b4d8c]" aria-hidden />
                Profile
              </a>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
