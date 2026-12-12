"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

/** "Sign out" in the Me list: the same student logout the header menu does. */
export function StudentSignOutRow() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/students/logout", { method: "POST" }).catch(() => undefined);
        window.location.href = "/";
      }}
      className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] font-semibold active:bg-neutral-50 disabled:opacity-60"
    >
      <LogOut className="size-5 shrink-0 text-vtk-blue" aria-hidden />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
