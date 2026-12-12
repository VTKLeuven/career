"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { EventTab } from "@/lib/event-features";

/**
 * What the signed-in student's bottom tab bar holds, shared with the site
 * header so a link is in one of the two, never both: whatever is in the tab
 * bar leaves the header on a phone.
 */
type StudentTabs = {
  /** The tab bar is shown (a signed-in student; phones only). */
  active: boolean;
  /** The Jobs tab is there (vacancies are gated to the dev environment). */
  jobs: boolean;
  /** The event features in the two event slots (at most two). */
  eventTabs: EventTab[];
  /** Every feature the event page registered; the slots take the first two. */
  setEventTabs: React.Dispatch<React.SetStateAction<EventTab[]>>;
};

const StudentTabsContext = createContext<StudentTabs>({
  active: false,
  jobs: false,
  eventTabs: [],
  setEventTabs: () => {},
});

export const useStudentTabs = () => useContext(StudentTabsContext);

export function StudentTabsProvider({
  active,
  jobs,
  children,
}: {
  active: boolean;
  jobs: boolean;
  children: React.ReactNode;
}) {
  const [registered, setEventTabs] = useState<EventTab[]>([]);
  const value = useMemo(
    () => ({ active, jobs, eventTabs: registered.slice(0, 2), setEventTabs }),
    [active, jobs, registered]
  );
  return <StudentTabsContext.Provider value={value}>{children}</StudentTabsContext.Provider>;
}

/**
 * Rendered by an event page and its sub-pages: while the student is "in" the
 * event, its features fill the tab bar's event slots. Leaving the event
 * empties them again.
 */
export function RegisterEventTabs({ tabs }: { tabs: EventTab[] }) {
  const { setEventTabs } = useStudentTabs();
  const key = JSON.stringify(tabs);
  useEffect(() => {
    setEventTabs(JSON.parse(key) as EventTab[]);
    // Only clear what this page set: if the next page has already
    // registered its own tabs, they stay.
    return () => setEventTabs((current) => (JSON.stringify(current) === key ? [] : current));
  }, [key, setEventTabs]);
  return null;
}
