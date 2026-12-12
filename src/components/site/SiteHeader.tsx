"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter, usePathname } from "next/navigation"
import { ChevronDown, ChevronRight, LogOut, User, UserCog, Bell, Star, CalendarCheck, Building2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { fetchPublicEventsAction } from "@/app/actions/events"
import type { CareerEvent } from "@/lib/schema"
import { fetchSessionCheck } from "@/lib/session-client"
import { eventZoneToday } from "@/lib/utils/events"
import { formatDateOnlyBE } from "@/lib/date-utils"
import { useHeaderEvents, type HeaderEvent } from "@/components/site/header-events"
import {
  useHeaderSession,
  type HeaderCompanyRep as CompanyRep,
  type HeaderStudent as Student,
} from "@/components/site/header-session"
import { useStudentTabs } from "@/components/mobile/student-tabs-context"

/**
 * The public site header.
 *
 * There used to be five hand-copied versions of this (the layout, the
 * homepage, the company page, and two inside the event page). They drifted:
 * the Admin button existed in only one, the company page's Events buttons
 * opened nothing at all, and a campaign link added to one was invisible on the
 * rest. Everything shared now lives here; the parts that legitimately differ
 * are props.
 *
 * What is deliberately NOT customisable, because divergence there is exactly
 * what caused the drift: the account cluster (Admin / Company Dashboard /
 * Student login / Contact / the student menu), how it is authorised, and the
 * shell around it.
 */

/**
 * Campaign override for the Events nav item. While one edition is the whole
 * story, the header points straight at it instead of opening the dropdown.
 *
 * `null` = the normal Events dropdown. To feature an edition (January, for
 * Jobfair 2027) set it to the label and its public URL:
 *
 *   const FEATURED_EVENT_LINK: FeaturedEventLink =
 *     { label: "Jobfair 2027", href: "/event/vtk-jobfair" };
 *
 * Setting it back to `null` restores the dropdown. One edit, every page.
 */
type FeaturedEventLink = { label: string; href: string } | null
const FEATURED_EVENT_LINK: FeaturedEventLink = null

export type SiteHeaderNavItem = {
  key: string
  label: string
  /** Shorter label for the cramped mobile strip. Defaults to `label`. */
  mobileLabel?: string
  href?: string
  /** For in-page anchors and anything else that is not a navigation. */
  onSelect?: () => void
  /** Escape hatch for an item that is its own control, e.g. a file download. */
  render?: (ctx: { isMobile: boolean; className: string }) => React.ReactNode
}

export type SiteHeaderProps = {
  /**
   * Replaces the standard nav (Our students / Vacancies). The event page uses
   * this for its Floorplan / Matching / CV Upload buttons. Home is always
   * rendered first. Implies `showEventsMenu={false}` unless set explicitly.
   */
  navItems?: SiteHeaderNavItem[]
  /** Appended to the standard nav. Ignored when `navItems` is given. */
  extraNavItems?: SiteHeaderNavItem[]
  /** The Events dropdown and its mobile list. Defaults to true, or false when `navItems` is given. */
  showEventsMenu?: boolean
  /** Dark treatment, for pages with a dark hero (speaker pages). */
  dark?: boolean
}

const DEFAULT_NAV: SiteHeaderNavItem[] = [
  { key: "our-students", label: "Our students", href: "/our-students" },
  { key: "vacancies", label: "Vacancies", href: "/vacancies" },
]

export function SiteHeader({
  navItems,
  extraNavItems,
  showEventsMenu,
  dark = false,
}: SiteHeaderProps) {
  const eventsMenuEnabled = showEventsMenu ?? navItems === undefined
  const items = navItems ?? [...DEFAULT_NAV, ...(extraNavItems ?? [])]

  const [openMenu, setOpenMenu] = React.useState<null | "events">(null)
  const [menuOpenedViaClick, setMenuOpenedViaClick] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  // Phones: "Log in" asks "student or company?" in a bottom sheet.
  const [loginSheetOpen, setLoginSheetOpen] = React.useState(false)
  // Resolved by the site layout on the server, so the first paint already
  // shows the right buttons; the checks below only keep it current.
  const initialSession = useHeaderSession()
  // A signed-in student's bottom tab bar (phones): what it holds leaves the
  // phone header, so a link is in one place or the other.
  const tabs = useStudentTabs()
  const inTabBar = new Set<string>(tabs.active ? tabs.eventTabs.map((t) => t.key) : [])
  const [companyRep, setCompanyRep] = React.useState<CompanyRep | null>(initialSession?.companyRep ?? null)
  const [student, setStudent] = React.useState<Student | null>(initialSession?.student ?? null)
  // Loaded by the site layout; fetched here only outside it.
  const preloadedEvents = useHeaderEvents()
  const [events, setEvents] = React.useState<HeaderEvent[]>(preloadedEvents ?? [])
  const router = useRouter()
  const pathname = usePathname()
  const menuRef = React.useRef<HTMLElement>(null)
  const mobileMenuRef = React.useRef<HTMLDivElement>(null)
  const eventsMenuRef = React.useRef<HTMLDivElement>(null)

  // Upcoming events for the dropdown. Only fetched when something shows them.
  React.useEffect(() => {
    if (!eventsMenuEnabled || preloadedEvents) return
    const ac = new AbortController()

    const load = async () => {
      try {
        // The API route is cached; the action is the fallback.
        const res = await fetch("/api/homepage", { signal: ac.signal })
        const data = (await res.json()) as { events?: CareerEvent[] }
        if (!ac.signal.aborted) setEvents(data.events ?? [])
      } catch {
        if (ac.signal.aborted) return
        try {
          // Public-only: a draft edition has no page to link to.
          const rows = await fetchPublicEventsAction()
          if (!ac.signal.aborted) setEvents(rows ?? [])
        } catch {
          // Ignore: non-critical header data.
        }
      }
    }

    load()
    return () => ac.abort()
  }, [eventsMenuEnabled, preloadedEvents])

  const checkAuthStatus = React.useCallback(() => {
    fetchSessionCheck()
      .then((data) => {
        // Only an explicit `authenticated: true` counts.
        setCompanyRep(data?.companyRep?.authenticated === true ? data.companyRep : null)
        setStudent(data?.student?.authenticated === true ? data.student : null)
      })
      .catch(() => {
        setCompanyRep(null)
        setStudent(null)
      })
  }, [])

  // Still checked on every navigation: the layout is not re-rendered on a
  // client-side one, so a sign-in or sign-out since would go unnoticed.
  React.useEffect(() => {
    checkAuthStatus()
  }, [pathname, checkAuthStatus])

  React.useEffect(() => {
    // The user may have signed in on another tab.
    window.addEventListener("focus", checkAuthStatus)
    return () => window.removeEventListener("focus", checkAuthStatus)
  }, [checkAuthStatus])

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      // The account dropdown inside the mobile panel renders its menu in a
      // portal on <body>, outside mobileMenuRef. A tap on one of its items
      // must not close the panel: that would unmount the dropdown between
      // mousedown and click, and the item (e.g. Log out) would never fire.
      if (target.closest("[data-radix-popper-content-wrapper]")) return
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        !target.closest("button[aria-expanded]")
      ) {
        setMobileMenuOpen(false)
      }
      if (
        eventsMenuRef.current &&
        !eventsMenuRef.current.contains(event.target as Node) &&
        !target.closest('button[aria-controls="mega-events"]')
      ) {
        setOpenMenu(null)
        setMenuOpenedViaClick(false)
      }
    }

    if (mobileMenuOpen || openMenu === "events") {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [mobileMenuOpen, openMenu])

  // On a phone the link strip scrolls; bring the current page's link into view.
  const mobileNavRef = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    const nav = mobileNavRef.current
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return
    const offset = current.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft
    nav.scrollLeft = offset - (nav.clientWidth - current.offsetWidth) / 2
  }, [pathname])

  /** Whether a link points at the page being viewed (Home only on the homepage). */
  const isCurrent = (href: string | undefined) =>
    !!href && (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`))

  /** A nav link; the current page's is the filled pill (it used to be Home, always). */
  const linkClass = (isMobile: boolean, current = false) =>
    [
      isMobile ? "whitespace-nowrap shrink-0 rounded-full px-3 py-1.5 text-xs font-medium" : "rounded-full px-4 py-2 text-sm font-medium",
      current
        ? dark ? "bg-[#262626] text-white hover:bg-[#333] border-0" : "bg-vtk-blue text-white"
        : dark ? "text-neutral-200 hover:bg-neutral-700/50" : "text-neutral-800 hover:bg-neutral-100",
    ].join(" ")

  const renderNavItem = (item: SiteHeaderNavItem, isMobile: boolean) => {
    const current = isCurrent(item.href)
    const className = linkClass(isMobile, current)
    if (item.render) {
      return <React.Fragment key={item.key}>{item.render({ isMobile, className })}</React.Fragment>
    }
    const label = isMobile ? item.mobileLabel ?? item.label : item.label
    if (item.href) {
      return (
        <Link
          key={item.key}
          href={item.href}
          className={className}
          aria-current={current ? "page" : undefined}
          onClick={() => setMobileMenuOpen(false)}
        >
          {label}
        </Link>
      )
    }
    return (
      <button
        key={item.key}
        type="button"
        className={className}
        onClick={() => {
          setMobileMenuOpen(false)
          item.onSelect?.()
        }}
      >
        {label}
      </button>
    )
  }

  /** Jumps to the homepage's full events list, from any page. */
  const viewAllEvents = () => {
    setOpenMenu(null)
    setMobileMenuOpen(false)
    if (window.location.pathname === "/") {
      window.dispatchEvent(new CustomEvent("viewAllEvents"))
      window.location.hash = "#all-events"
    } else {
      window.location.href = "/#all-events"
    }
  }

  const today = eventZoneToday()
  const upcoming = events
    // Drafts are already gone: this list comes from the public events
    // endpoint / action. Today and future events only, by the date in Belgium
    // (as the homepage decides it).
    .filter((e) => typeof e.date === "string" && e.date.slice(0, 10) >= today)
    .sort((a, b) => {
      try {
        return new Date(a.date).getTime() - new Date(b.date).getTime()
      } catch {
        return 0
      }
    })

  return (
    <header
      ref={menuRef}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpenMenu(null)
          setMenuOpenedViaClick(false)
          setMobileMenuOpen(false)
        }
      }}
      className={`fixed inset-x-0 z-50 w-full px-2 sm:px-0 ${dark ? "top-0 pt-2 sm:pt-4" : "top-2 sm:top-4"}`}
      aria-label="Site navigation"
    >
      <div className="mx-auto max-w-7xl px-2 sm:px-4">
        <div
          className={`flex items-center justify-between gap-2 sm:gap-3 rounded-xl sm:rounded-2xl px-2 sm:px-3 md:px-5 py-1.5 sm:py-2 md:py-3 backdrop-blur-md ${
            dark
              ? "bg-vtk-blue-dark border-0 shadow-none ring-0"
              : "bg-white/85 shadow-[0_12px_40px_rgba(0,0,0,0.10)] ring-1 ring-black/5"
          }`}
        >
          <Link href="/" className="flex shrink-0 items-center gap-1 sm:gap-2 rounded-full px-1 sm:px-2">
            <Image
              src="/career_blue.png"
              alt="VTK Career"
              width={120}
              height={40}
              className={`h-6 sm:h-8 w-auto self-center ${dark ? "brightness-0 invert" : ""}`}
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-2 md:flex">
            <Link href="/" className={linkClass(false, isCurrent("/"))} aria-current={isCurrent("/") ? "page" : undefined}>
              Home
            </Link>

            {eventsMenuEnabled ? (
              FEATURED_EVENT_LINK ? (
                <Link href={FEATURED_EVENT_LINK.href} className={linkClass(false, isCurrent(FEATURED_EVENT_LINK.href))}>
                  {FEATURED_EVENT_LINK.label}
                </Link>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onMouseEnter={() => {
                      if (!menuOpenedViaClick) setOpenMenu("events")
                    }}
                    onFocus={() => setOpenMenu("events")}
                    onClick={() => {
                      setOpenMenu("events")
                      setMenuOpenedViaClick(true)
                    }}
                    className={`inline-flex items-center gap-1 ${linkClass(false, pathname.startsWith("/event"))}`}
                    aria-expanded={openMenu === "events"}
                    aria-controls="mega-events"
                  >
                    Events <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              )
            ) : null}

            {items.map((item) => renderNavItem(item, false))}
          </nav>

          {/* Mobile nav: scrolls sideways when the links don't fit (an event page
              can carry five), so the menu button stays on screen. */}
          <nav ref={mobileNavRef} className="md:hidden flex items-center gap-1.5 overflow-x-auto flex-1 min-w-0 scrollbar-hide">
            {!tabs.active && (
              <Link href="/" className={linkClass(true, isCurrent("/"))} aria-current={isCurrent("/") ? "page" : undefined}>
                Home
              </Link>
            )}

            {eventsMenuEnabled ? (
              FEATURED_EVENT_LINK ? (
                <Link href={FEATURED_EVENT_LINK.href} className={linkClass(true, isCurrent(FEATURED_EVENT_LINK.href))}>
                  {FEATURED_EVENT_LINK.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className={linkClass(true, pathname.startsWith("/event"))}
                  aria-expanded={mobileMenuOpen}
                >
                  Events
                </button>
              )
            ) : null}

            {/* Phones keep Home and Events in the strip (redesign: "the rest
                moves into the menu"); an event page's own buttons stay, they
                are what the page is for. */}
            {(navItems ?? []).filter((item) => !inTabBar.has(item.key)).map((item) => renderNavItem(item, true))}
          </nav>

          <div className="ml-auto flex items-center gap-2 shrink-0">
            <AccountButtons companyRep={companyRep} student={student} router={router} />
            <PhoneAccountButtons
              companyRep={companyRep}
              student={tabs.active ? null : student}
              hideLogin={tabs.active}
              dark={dark}
              onLogin={() => {
                setMobileMenuOpen(false)
                setLoginSheetOpen(true)
              }}
            />

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`md:hidden inline-flex items-center justify-center rounded-md p-2 max-md:-m-1 max-md:p-3 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-vtk-blue ${
                dark
                  ? "text-neutral-200 hover:bg-neutral-700/50"
                  : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
              }`}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu panel. Fades in with CSS (tw-animate-css): framer-motion
          here put a 36 KB chunk on every public page for two menu fades. */}
      {mobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 md:hidden animate-in fade-in-0 slide-in-from-top-2 duration-200"
        >
          <div className="mx-auto max-w-7xl px-2 sm:px-4">
            <div
              className={`rounded-xl sm:rounded-2xl border backdrop-blur-md shadow-xl p-4 max-md:max-h-[calc(100dvh-5rem)] max-md:overflow-y-auto max-md:overscroll-contain ${
                dark ? "bg-neutral-800/95 border-neutral-600/50" : "bg-white/95"
              }`}
            >
              {eventsMenuEnabled && (
                <div className="mb-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className={`text-sm font-semibold ${dark ? "text-neutral-100" : "text-neutral-900"}`}>
                      Upcoming events
                    </h3>
                    <Button
                      size="sm"
                      variant="outline"
                      className={`h-7 rounded-full text-xs px-3 max-md:relative max-md:after:absolute max-md:after:-inset-2 max-md:after:content-[''] ${
                        dark
                          ? "border-white/60 text-white hover:bg-white/20"
                          : "border-vtk-blue text-vtk-blue hover:bg-vtk-blue/5"
                      }`}
                      onClick={viewAllEvents}
                    >
                      View all
                    </Button>
                  </div>
                  <ul className="space-y-2 max-h-[50vh] overflow-y-auto">
                    {upcoming.slice(0, 6).map((event) => (
                      <li key={event.name}>
                        <Link
                          href={event.href ?? "#"}
                          className={`block rounded-lg border p-3 transition ${
                            dark
                              ? "bg-neutral-700/50 border-neutral-600/50 hover:bg-neutral-600/50"
                              : "bg-neutral-50 hover:bg-vtk-light/40"
                          }`}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <div className={`text-sm font-medium ${dark ? "text-neutral-100" : "text-neutral-900"}`}>
                            {event.name}
                          </div>
                          <div className={`mt-1 text-xs ${dark ? "text-neutral-400" : "text-neutral-600"}`}>
                            {formatDateOnlyBE(event.date)} · {event.location}
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div
                className={`space-y-2 ${eventsMenuEnabled ? "border-t pt-4" : ""} ${
                  dark ? "border-neutral-600/50" : ""
                }`}
              >
                <MobileAccountButtons
                  companyRep={companyRep}
                  student={student}
                  router={router}
                  dark={dark}
                  links={(navItems ? DEFAULT_NAV : items).filter((item) => !(tabs.active && tabs.jobs && item.key === "vacancies"))}
                  studentTabs={tabs.active}
                  onSelectItem={(item) => {
                    setMobileMenuOpen(false)
                    item.onSelect?.()
                  }}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {loginSheetOpen && <LoginSheet onClose={() => setLoginSheetOpen(false)} />}
      {/* Desktop events mega menu */}
      {eventsMenuEnabled && openMenu === "events" && (
        <div
          ref={eventsMenuRef}
          id="mega-events"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 hidden md:block animate-in fade-in-0 slide-in-from-top-2 duration-200"
          onMouseEnter={() => setOpenMenu("events")}
          onMouseLeave={() => {
            if (!menuOpenedViaClick) setOpenMenu(null)
          }}
        >
          <div className="mx-auto max-w-7xl px-4">
            <div
              className={`rounded-2xl border backdrop-blur-md shadow-xl -mx-8 ${
                dark ? "bg-neutral-800/90 border-neutral-600/50" : "bg-white/85"
              }`}
            >
              <div className="grid grid-cols-1 gap-8 px-4 py-8 md:grid-cols-3">
                <div className="md:col-span-2">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className={`text-sm font-medium ${dark ? "text-neutral-100" : "text-neutral-900"}`}>
                      Upcoming events
                    </h3>
                    <Button
                      size="sm"
                      variant="outline"
                      className={`rounded-full ${
                        dark
                          ? "border-white/60 text-white hover:bg-white/20"
                          : "border-vtk-blue text-vtk-blue hover:bg-vtk-blue/5"
                      }`}
                      onClick={viewAllEvents}
                    >
                      View all
                    </Button>
                  </div>
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {upcoming.slice(0, 8).map((event) => (
                      <li
                        key={event.name}
                        className={`rounded-xl border p-3 ${
                          dark ? "border-neutral-600/50 hover:bg-neutral-700/50" : "hover:bg-vtk-light/40"
                        }`}
                      >
                        <Link href={event.href ?? "#"} className="block">
                          <div className={`text-sm font-medium ${dark ? "text-neutral-100" : "text-neutral-900"}`}>
                            {event.name}
                          </div>
                          <div className={`mt-0.5 text-xs ${dark ? "text-neutral-400" : "text-neutral-600"}`}>
                            {formatDateOnlyBE(event.date)} · {event.location}
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="hidden md:block">
                  <div
                    className={`h-full rounded-2xl border p-5 ${
                      dark ? "bg-neutral-700/50 border-neutral-600/50" : "bg-vtk-light"
                    }`}
                  >
                    <div className={`text-sm font-medium ${dark ? "text-neutral-100" : "text-neutral-900"}`}>
                      Featured
                    </div>
                    <p className={`mt-1 text-sm ${dark ? "text-neutral-300" : "text-neutral-700"}`}>
                      Meet 200+ companies at our flagship jobfair in Leuven.
                    </p>
                    <div className="mt-4">
                      <Button
                        asChild
                        className={`rounded-full ${
                          dark
                            ? "bg-white/20 text-white hover:bg-white/30 border border-white/40"
                            : "bg-vtk-blue hover:bg-vtk-blueDark"
                        }`}
                      >
                        <Link href="/event/vtk-jobfair">Explore jobfair</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

type AccountProps = {
  companyRep: CompanyRep | null
  student: Student | null
  router: ReturnType<typeof useRouter>
}

const studentLogout = async (router: ReturnType<typeof useRouter>) => {
  await fetch("/api/students/logout", { method: "POST" })
  router.refresh()
  window.location.href = "/"
}

/**
 * The desktop account cluster. Every public page shows exactly this, which is
 * the point: the Admin button appears whenever a staff account is signed in,
 * beside the Company Dashboard button (Company login when signed out), on every page or none.
 */
function AccountButtons({ companyRep, student, router }: AccountProps) {
  return (
    <>
      {companyRep?.admin && (
        <Button asChild className="hidden rounded-full bg-vtk-blue hover:bg-vtk-blueDark md:inline-flex text-white">
          <Link href="/admin">Admin</Link>
        </Button>
      )}
      {!student && (
        <Button
          asChild
          variant="outline"
          className="hidden rounded-full border-vtk-yellow text-vtk-blue hover:bg-vtk-yellow/10 md:inline-flex"
        >
          <Link href={companyRep ? "/dashboard" : "/login"}>{companyRep ? "Company Dashboard" : "Company login"}</Link>
        </Button>
      )}
      {!student && !companyRep && (
        <Button asChild className="hidden rounded-full bg-vtk-blue hover:bg-vtk-blueDark md:inline-flex text-white">
          <Link href="/student-login">Student login</Link>
        </Button>
      )}
      {!student && companyRep && (
        <Button asChild className="hidden rounded-full bg-vtk-blue hover:bg-vtk-blueDark md:inline-flex text-white">
          <Link href="/contact">Contact Us</Link>
        </Button>
      )}
      {student && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="hidden rounded-full border-vtk-yellow text-vtk-blue hover:bg-vtk-yellow/10 md:inline-flex"
              >
                <User className="h-4 w-4 mr-2" />
                {student.firstName} {student.lastName}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {student.is_shifter && (
                <DropdownMenuItem onClick={() => router.push("/dashboard/shifter")}>
                  <Bell className="mr-2 h-4 w-4 text-orange-500" />
                  Shifter Dashboard
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href="/student/account">
                  <UserCog className="mr-2 h-4 w-4" />
                  My account
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/student/liked-companies">
                  <Star className="mr-2 h-4 w-4 fill-amber-300 text-amber-400" />
                  Liked companies
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/student/registrations">
                  <CalendarCheck className="mr-2 h-4 w-4" />
                  My registrations
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => studentLogout(router)}>
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button asChild className="hidden rounded-full bg-vtk-blue hover:bg-vtk-blueDark md:inline-flex text-white">
            <Link href="/contact">Contact Us</Link>
          </Button>
        </>
      )}
    </>
  )
}

/**
 * The account cluster on a phone, beside the menu button (redesign board
 * "Phone: one 'Log in' button"). Signed out it is a single "Log in" that asks
 * who you are; a student gets their initials; a rep gets
 * the way back to their dashboard.
 */
function PhoneAccountButtons({
  companyRep,
  student,
  hideLogin = false,
  dark,
  onLogin,
}: {
  companyRep: CompanyRep | null
  student: Student | null
  /** The student's tab bar is shown: its Me tab is the account button. */
  hideLogin?: boolean
  dark: boolean
  onLogin: () => void
}) {
  const pill = "md:hidden inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap"
  const filled = dark ? "bg-white/15 text-white" : "bg-vtk-blue text-white"
  if (student) {
    const initials = `${student.firstName?.[0] ?? ""}${student.lastName?.[0] ?? ""}`.toUpperCase() || "?"
    return (
      <Link
        href="/student/account"
        aria-label="My account"
        className="md:hidden grid size-9 place-items-center rounded-full bg-vtk-blue text-[13px] font-semibold text-white"
      >
        {initials}
      </Link>
    )
  }
  if (companyRep) {
    return (
      <Link href={companyRep.admin ? "/admin" : "/dashboard"} className={`${pill} ${filled}`}>
        {companyRep.admin ? "Admin" : "Dashboard"}
      </Link>
    )
  }
  if (hideLogin) return null
  return (
    <button type="button" onClick={onLogin} className={`${pill} ${filled}`}>
      Log in
    </button>
  )
}

/** "Log in to VTK Career · Who are you?" -- the phone's one login button opens this. */
function LoginSheet({ onClose }: { onClose: () => void }) {
  const closeRef = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])
  const choice = "flex items-center gap-3.5 rounded-2xl p-4 text-left transition-[filter] active:brightness-95"
  return (
    <div className="md:hidden">
      <div className="fixed inset-0 z-[60] bg-black/45 animate-in fade-in-0" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-sheet-title"
        className="fixed inset-x-0 bottom-0 z-[61] rounded-t-3xl bg-white px-4 pt-2.5 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-neutral-900 shadow-[0_-12px_40px_rgba(0,0,0,0.2)] animate-in slide-in-from-bottom-4 duration-200"
      >
        <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-neutral-300" aria-hidden />
        <h2 id="login-sheet-title" className="text-xl font-bold">
          Log in to VTK Career
        </h2>
        <p className="mb-4 text-sm text-neutral-500">Who are you?</p>
        <Link href="/student-login" onClick={onClose} className={`${choice} bg-vtk-blue text-white`}>
          <span className="flex-1">
            <span className="block text-[17px] font-semibold">I&apos;m a student</span>
            <span className="block text-[13.5px] opacity-80">Your events, saved companies and CV</span>
          </span>
          <ChevronRight className="size-5" aria-hidden />
        </Link>
        <Link href="/login" onClick={onClose} className={`${choice} mt-2.5 bg-[#fff8d6] text-[#1f1a00]`}>
          <span className="flex-1">
            <span className="block text-[17px] font-semibold">I work at a company</span>
            <span className="block text-[13.5px] opacity-80">Dashboard, event forms, scans and the CV book</span>
          </span>
          <ChevronRight className="size-5" aria-hidden />
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-3.5 block w-full py-2 text-center text-sm font-medium text-vtk-blue"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

/**
 * The menu panel on a phone: the site's other pages (they left the link
 * strip), then the account -- as plain rows, so nothing hides behind a second
 * menu.
 */
function MobileAccountButtons({
  companyRep,
  student,
  router,
  dark,
  links,
  studentTabs,
  onNavigate,
  onSelectItem,
}: AccountProps & {
  dark: boolean
  links: SiteHeaderNavItem[]
  /** The student's tab bar is shown: "My account" is its Me tab. */
  studentTabs: boolean
  onNavigate: () => void
  /** For a page's own items that are actions, not links (the company page's "Discovery Stage"). */
  onSelectItem: (item: SiteHeaderNavItem) => void
}) {
  const row = `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium ${
    dark ? "text-neutral-100 hover:bg-neutral-700/50" : "text-neutral-900 hover:bg-neutral-100"
  }`
  const icon = `size-4 shrink-0 ${dark ? "text-neutral-300" : "text-vtk-blue"}`
  return (
    <>
      <nav aria-label="More pages" className="space-y-0.5">
        {links.map((item) =>
          item.href ? (
            <Link key={item.key} href={item.href} className={row} onClick={onNavigate}>
              {item.label}
            </Link>
          ) : item.onSelect ? (
            <button key={item.key} type="button" className={row} onClick={() => onSelectItem(item)}>
              {item.label}
            </button>
          ) : null
        )}
        <Link href="/contact" className={row} onClick={onNavigate}>
          Contact us
        </Link>
      </nav>
      <div className={`space-y-0.5 border-t pt-2 ${dark ? "border-neutral-600/50" : ""}`}>
        {companyRep?.admin && (
          <Link href="/admin" className={row} onClick={onNavigate}>
            <UserCog className={icon} aria-hidden />
            Admin
          </Link>
        )}
        {companyRep && (
          <Link href="/dashboard" className={row} onClick={onNavigate}>
            <User className={icon} aria-hidden />
            Company dashboard
          </Link>
        )}
        {!companyRep && !student && (
          <>
            <Link href="/student-login" className={row} onClick={onNavigate}>
              <User className={icon} aria-hidden />
              Student login
            </Link>
            <Link href="/login" className={row} onClick={onNavigate}>
              <UserCog className={icon} aria-hidden />
              Company login
            </Link>
          </>
        )}
        {student && (
          <>
            {!studentTabs && (
              <Link href="/student/account" className={row} onClick={onNavigate}>
                <UserCog className={icon} aria-hidden />
                My account
              </Link>
            )}
            <Link href="/student/companies" className={row} onClick={onNavigate}>
              <Building2 className={icon} aria-hidden />
              Companies
            </Link>
            <Link href="/student/liked-companies" className={row} onClick={onNavigate}>
              <Star className="size-4 shrink-0 fill-amber-300 text-amber-400" aria-hidden />
              Liked companies
            </Link>
            <Link href="/student/registrations" className={row} onClick={onNavigate}>
              <CalendarCheck className={icon} aria-hidden />
              My registrations
            </Link>
            {student.is_shifter && (
              <button
                type="button"
                className={row}
                onClick={() => {
                  onNavigate()
                  router.push("/dashboard/shifter")
                }}
              >
                <Bell className="size-4 shrink-0 text-orange-500" aria-hidden />
                Shifter dashboard
              </button>
            )}
            <button type="button" className={row} onClick={() => studentLogout(router)}>
              <LogOut className={icon} aria-hidden />
              Log out
            </button>
          </>
        )}
      </div>
    </>
  )
}
