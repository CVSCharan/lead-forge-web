"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

export interface LeadsFilterState {
  search: string;
  status: string;
  sortBy: "score_desc" | "score_asc" | "subs_desc" | "newest";
  page: number;
}

interface WorkspaceContextValue {
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  scraperMenuOpen: boolean;
  setScraperMenuOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  counts: { leads?: number; runs?: number };
  setCounts: (counts: { leads?: number; runs?: number }) => void;
  leadsFilters: LeadsFilterState;
  setLeadsFilters: (patch: Partial<LeadsFilterState>) => void;
  resetLeadsFilters: () => void;
}

const DEFAULT_FILTERS: LeadsFilterState = {
  search: "",
  status: "all",
  sortBy: "score_desc",
  page: 1,
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [scraperMenuOpen, setScraperMenuOpen] = useState(false);
  const [counts, setCounts] = useState<{ leads?: number; runs?: number }>({});
  const [leadsFilters, setLeadsFiltersState] = useState<LeadsFilterState>(DEFAULT_FILTERS);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("lf_theme");
    const savedCollapsed = window.localStorage.getItem("lf_sidebar_collapsed");
    queueMicrotask(() => {
      if (savedTheme === "light") setIsDark(false);
      if (savedCollapsed === "true") setSidebarCollapsed(true);
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    window.localStorage.setItem("lf_theme", isDark ? "dark" : "light");
  }, [isDark]);

  function toggleTheme() {
    setIsDark((prev) => !prev);
  }

  function toggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("lf_sidebar_collapsed", String(next));
      return next;
    });
  }

  function setLeadsFilters(patch: Partial<LeadsFilterState>) {
    setLeadsFiltersState((prev) => ({ ...prev, ...patch }));
  }

  function resetLeadsFilters() {
    setLeadsFiltersState(DEFAULT_FILTERS);
  }

  return (
    <WorkspaceContext.Provider
      value={{
        isDark,
        setIsDark,
        toggleTheme,
        sidebarCollapsed,
        toggleSidebar,
        scraperMenuOpen,
        setScraperMenuOpen,
        counts,
        setCounts,
        leadsFilters,
        setLeadsFilters,
        resetLeadsFilters,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside <WorkspaceProvider>");
  }
  return ctx;
}
