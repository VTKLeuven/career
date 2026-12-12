"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

/** The Company tab's "Sign out" row: the same logout the sidebar's user menu does. */
export function SignOutRow() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/logout", { method: "POST" }).catch(() => undefined);
        // A full load: every server component has to see the cookie gone.
        window.location.href = "/";
      }}
      className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] font-semibold text-[#18181b] transition-colors active:bg-[#f4f4f5] disabled:opacity-60"
    >
      <LogOut className="size-5 shrink-0 text-[#3f3f46]" aria-hidden />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
