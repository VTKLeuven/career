import Link from "next/link";
import { ChevronRight, Check } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The phone building blocks of the redesign ("career-prisma redesign", the
 * phone boards). Two looks share them:
 *
 * - `bo`: companies, inside the back-office shell -- white page, bordered
 *   cards, black buttons.
 * - `pub`: students, on the public site -- tinted page, soft rounded cards,
 *   blue and yellow pills.
 *
 * Server components: pass hrefs, not handlers. Interactive pieces live in
 * their own client components.
 */

export type MobileLook = "bo" | "pub";

const CARD: Record<MobileLook, string> = {
  bo: "rounded-xl border border-[#ececee] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
  pub: "rounded-2xl border border-[#eef0f3] bg-white shadow-[0_8px_24px_-14px_rgba(16,24,40,0.22)]",
};

export function MCard({
  look = "bo",
  title,
  aside,
  className,
  children,
}: {
  look?: MobileLook;
  title?: ReactNode;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn(CARD[look], "overflow-hidden", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-[#ececee] px-4 py-3.5">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** A tappable row: icon, title, caption, then a trailing element or a chevron. */
export function MRow({
  href,
  icon: Icon,
  leading,
  title,
  caption,
  trailing,
  external,
  className,
}: {
  href?: string;
  icon?: ComponentType<{ className?: string }>;
  leading?: ReactNode;
  title: ReactNode;
  caption?: ReactNode;
  /** Replaces the chevron. */
  trailing?: ReactNode;
  external?: boolean;
  className?: string;
}) {
  const body = (
    <>
      {leading ?? (Icon && <Icon className="size-5 shrink-0 text-[#3f3f46]" />)}
      <div className="min-w-0 flex-1">
        <div className="font-semibold leading-snug wrap-anywhere">{title}</div>
        {caption && <div className="mt-0.5 text-[13px] leading-snug text-[#6b6b73] wrap-anywhere">{caption}</div>}
      </div>
      {trailing ?? (href ? <ChevronRight className="size-5 shrink-0 text-[#a1a1aa]" aria-hidden /> : null)}
    </>
  );
  const cls = cn(
    "flex min-h-14 items-center gap-3 border-b border-[#ececee] px-4 py-2.5 text-[15px] text-[#18181b] last:border-b-0",
    href && "transition-colors active:bg-[#f4f4f5]",
    className
  );
  if (!href) return <div className={cls}>{body}</div>;
  if (external) {
    return (
      <a href={href} className={cls} target="_blank" rel="noreferrer">
        {body}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {body}
    </Link>
  );
}

export type PillTone = "ok" | "warn" | "bad" | "info" | "plain" | "yellow";

const PILL: Record<PillTone, string> = {
  ok: "bg-[#e7f6ec] text-[#13692f]",
  warn: "bg-[#fff1e0] text-[#8a4600]",
  bad: "bg-[#fdecea] text-[#a3160b]",
  info: "bg-[#e8f1ff] text-[#0b4d8c]",
  plain: "border border-[#ececee] bg-[#f4f4f5] text-[#3f3f46]",
  yellow: "bg-[#fff8d6] text-[#6b5300]",
};

export function MPill({ tone = "plain", dot = false, children }: { tone?: PillTone; dot?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold",
        PILL[tone]
      )}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** One line of a to-do list: a state circle, the task, its meta and due pill. */
export function MTask({
  href,
  title,
  meta,
  due,
  state = "open",
}: {
  href: string;
  title: ReactNode;
  meta?: ReactNode;
  due?: { label: string; tone: PillTone } | null;
  state?: "open" | "urgent" | "done";
}) {
  return (
    <Link
      href={href}
      className="flex items-start gap-3 border-b border-[#ececee] px-4 py-3.5 text-[#18181b] transition-colors last:border-b-0 active:bg-[#f4f4f5]"
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full",
          state === "done" && "bg-[#16a34a] text-white",
          state === "open" && "border-2 border-dashed border-[#d4d4d8]",
          state === "urgent" && "border-2 border-[#d97706]"
        )}
      >
        {state === "done" && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className={cn("text-[15px] font-semibold wrap-anywhere", state === "done" && "text-[#6b6b73] line-through")}>
          {title}
        </div>
        {meta && <div className="text-[13px] text-[#6b6b73] wrap-anywhere">{meta}</div>}
        {due && (
          <div className="mt-1.5">
            <MPill tone={due.tone}>{due.label}</MPill>
          </div>
        )}
      </div>
      <ChevronRight className="mt-0.5 size-5 shrink-0 text-[#a1a1aa]" aria-hidden />
    </Link>
  );
}

/** Initials in a circle, for people and for companies without a logo. */
export function MAvatar({
  name,
  className,
  square = false,
}: {
  name: string | null | undefined;
  className?: string;
  square?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center bg-[#e8f1ff] text-[13px] font-bold text-[#0b4d8c]",
        square ? "rounded-lg border border-[#ececee] bg-white text-[#3f3f46]" : "rounded-full",
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : "";
  return (first + last).toUpperCase();
}

/** "Due 15 Dec", in Belgian time; past deadlines read "Overdue". */
export function dueLabel(deadline: string | null | undefined, now: Date = new Date()): { label: string; tone: PillTone } | null {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/Brussels" }).format(d);
  if (d < now) return { label: `Overdue · ${day}`, tone: "bad" };
  const soon = d.getTime() - now.getTime() < 7 * 24 * 60 * 60 * 1000;
  return { label: `Due ${day}`, tone: soon ? "warn" : "plain" };
}

/** "Thu 11 March", from a wall-clock YYYY-MM-DD date (read as UTC so it stays that day). */
export function eventDayLabel(date: string | null | undefined, opts: { year?: boolean } = {}): string | null {
  if (!date) return null;
  const d = new Date(`${String(date).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    ...(opts.year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(d);
}

/** A page heading block: caption above a large title. */
export function MHeading({ caption, title }: { caption?: ReactNode; title: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      {caption && <div className="text-[13px] font-medium text-[#6b6b73]">{caption}</div>}
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">{title}</h1>
    </div>
  );
}
