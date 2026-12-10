"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import {
  AtSign,
  ChevronDown,
  ChevronRight,
  Database,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import { AlertsBell } from "@/components/AlertsBell";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/WorkspaceProvider";
import type { UserRole } from "@/lib/auth";

export type NavSection =
  | "dashboard"
  | "scraper"
  | "leads"
  | "history"
  | "users"
  | "audit"
  | "profile"
  | "settings";
export type ScraperSource = "all" | "youtube" | "google_search" | "instagram" | "google_maps";

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof SlidersHorizontal;
  badge?: string;
}

interface AppShellProps {
  activeNav: NavSection;
  onSelectNav?: (nav: NavSection) => void;
  activeScraperSource?: ScraperSource;
  onSelectScraperSource?: (source: ScraperSource) => void;
  role: UserRole;
  leadsCount?: number;
  runsCount?: number;
  headerLeft: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  activeNav,
  onSelectNav,
  activeScraperSource = "all",
  onSelectScraperSource,
  role,
  leadsCount,
  runsCount,
  headerLeft,
  headerRight,
  children,
}: AppShellProps) {
  const router = useRouter();
  const isDemo = role === "demo";
  const {
    isDark,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    scraperMenuOpen,
    setScraperMenuOpen,
    counts,
    setCounts,
  } = useWorkspace();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (activeNav === "scraper") setScraperMenuOpen(true);
  }, [activeNav, setScraperMenuOpen]);

  useEffect(() => {
    if (leadsCount != null || runsCount != null) {
      setCounts({
        leads: leadsCount ?? counts.leads,
        runs: runsCount ?? counts.runs,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadsCount, runsCount]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const resolvedLeadsCount = leadsCount ?? counts.leads;
  const resolvedRunsCount = runsCount ?? counts.runs;

  const coreItems: NavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "scraper", label: "Scraper", icon: SlidersHorizontal },
    { id: "leads", label: "Leads", icon: Database, badge: resolvedLeadsCount != null ? String(resolvedLeadsCount) : undefined },
    { id: "history", label: "History", icon: History, badge: resolvedRunsCount != null ? String(resolvedRunsCount) : undefined },
  ];

  const workspaceItems: NavItem[] = [
    { id: "users", label: "Team", icon: Users },
    { id: "audit", label: "Audit Logs", icon: ScrollText },
    { id: "profile", label: "Profile", icon: User },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const scraperSubItems: { id: Exclude<ScraperSource, "all">; label: string; icon: typeof Video }[] = [
    { id: "youtube", label: "YouTube", icon: Video },
    { id: "google_search", label: "Google Search", icon: Search },
    { id: "instagram", label: "Instagram", icon: AtSign },
    { id: "google_maps", label: "Google Maps", icon: MapPin },
  ];

  function renderScraperSubItems(closeMobile?: boolean) {
    return (
      <div className="ml-4 grid gap-0.5 border-l border-border/70 pl-2.5 py-0.5">
        {scraperSubItems.map((sub) => {
          const SubIcon = sub.icon;
          const subActive = activeNav === "scraper" && activeScraperSource === sub.id;
          if (onSelectNav && onSelectScraperSource) {
            return (
              <Button
                key={sub.id}
                type="button"
                variant={subActive ? "secondary" : "ghost"}
                size="sm"
                className="h-8 justify-start gap-2 px-2.5 text-xs font-medium"
                onClick={() => {
                  onSelectNav("scraper");
                  onSelectScraperSource(sub.id);
                  if (closeMobile) setMobileNavOpen(false);
                }}
              >
                <SubIcon className={`size-3.5 shrink-0 ${subActive ? "text-primary" : "text-muted-foreground"}`} />
                <span className="truncate">{sub.label}</span>
              </Button>
            );
          }
          return (
            <Button
              key={sub.id}
              variant={subActive ? "secondary" : "ghost"}
              size="sm"
              className="h-8 justify-start gap-2 px-2.5 text-xs font-medium"
              asChild
            >
              <Link
                href={`/?tab=scraper&source=${sub.id}`}
                onClick={() => {
                  if (closeMobile) setMobileNavOpen(false);
                }}
              >
                <SubIcon className={`size-3.5 shrink-0 ${subActive ? "text-primary" : "text-muted-foreground"}`} />
                <span className="truncate">{sub.label}</span>
              </Link>
            </Button>
          );
        })}
      </div>
    );
  }

  function renderNavButton(item: NavItem, collapsed: boolean, closeMobile?: boolean) {
    const Icon = item.icon;
    const active = activeNav === item.id;

    const inner = collapsed ? (
      <Icon className={`size-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
    ) : (
      <>
        <span className="flex items-center gap-2.5 truncate">
          <Icon className={`size-4 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
          <span className="truncate">{item.label}</span>
        </span>
        {item.id === "scraper" ? (
          <span
            role="button"
            tabIndex={0}
            aria-label={scraperMenuOpen ? "Collapse scraper sources" : "Expand scraper sources"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setScraperMenuOpen((o) => !o);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                setScraperMenuOpen((o) => !o);
              }
            }}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            {scraperMenuOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </span>
        ) : (
          item.badge && (
            <Badge variant="outline" className="font-mono text-[10px]">
              {item.badge}
            </Badge>
          )
        )}
      </>
    );

    if (onSelectNav) {
      return (
        <Button
          key={item.id}
          type="button"
          variant={active ? "secondary" : "ghost"}
          size={collapsed ? "icon" : "default"}
          className={collapsed ? "mx-auto size-10" : "justify-between font-medium"}
          onClick={() => {
            onSelectNav(item.id);
            if (item.id === "scraper") {
              setScraperMenuOpen(true);
              if (onSelectScraperSource) onSelectScraperSource("all");
            }
            if (closeMobile) setMobileNavOpen(false);
          }}
          title={collapsed ? item.label : undefined}
          aria-label={item.label}
        >
          {inner}
        </Button>
      );
    }

    return (
      <Button
        key={item.id}
        variant={active ? "secondary" : "ghost"}
        size={collapsed ? "icon" : "default"}
        className={collapsed ? "mx-auto size-10" : "justify-between font-medium"}
        asChild
        title={collapsed ? item.label : undefined}
      >
        <Link
          href={item.id === "dashboard" ? "/" : `/?tab=${item.id}`}
          aria-label={item.label}
          onClick={() => {
            if (closeMobile) setMobileNavOpen(false);
          }}
        >
          {inner}
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col justify-between border-r border-border bg-card p-4 shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between px-1">
                <BrandLogo size="sm" showSubtitle />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="size-4" />
                </Button>
              </div>
              <div className="space-y-4">
                <nav className="grid gap-1">
                  <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Pipeline
                  </div>
                  {coreItems.map((item) => (
                    <div key={item.id} className="grid gap-1">
                      {renderNavButton(item, false, true)}
                      {item.id === "scraper" && scraperMenuOpen && renderScraperSubItems(true)}
                    </div>
                  ))}
                </nav>
                <nav className="grid gap-1">
                  <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Workspace
                  </div>
                  {workspaceItems.map((item) => renderNavButton(item, false, true))}
                </nav>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 border-t border-border pt-4">
              <Button variant="outline" size="sm" className="justify-start px-2.5" asChild>
                <Link href="/login">
                  <Lock className="size-3.5 text-primary" />
                  Role
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start px-2.5 text-muted-foreground hover:text-destructive"
                onClick={handleSignOut}
              >
                <LogOut className="size-3.5" />
                Sign Out
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-border bg-card/60 transition-[width] duration-200 ease-in-out md:flex overflow-y-auto overflow-x-hidden ${
          sidebarCollapsed ? "w-[68px] p-2.5" : "w-60 p-3.5"
        }`}
      >
        <div className="space-y-5">
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between px-1.5"}`}>
            <Link href="/" className="min-w-0">
              <BrandLogo size="sm" showSubtitle={!sidebarCollapsed} iconOnly={sidebarCollapsed} />
            </Link>
            {!sidebarCollapsed && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-foreground"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="size-4" />
              </Button>
            )}
          </div>

          <div className="space-y-4">
            <nav className="grid gap-1">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Pipeline
                </div>
              )}
              {coreItems.map((item) => (
                <div key={item.id} className="grid gap-1">
                  {renderNavButton(item, sidebarCollapsed)}
                  {!sidebarCollapsed && item.id === "scraper" && scraperMenuOpen && renderScraperSubItems()}
                </div>
              ))}
            </nav>

            <nav className="grid gap-1 border-t border-border/60 pt-3">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Workspace
                </div>
              )}
              {workspaceItems.map((item) => renderNavButton(item, sidebarCollapsed))}
            </nav>
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          {sidebarCollapsed ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mx-auto flex size-10"
                onClick={toggleSidebar}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="size-4 text-muted-foreground" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mx-auto flex size-10 text-muted-foreground hover:text-destructive"
                onClick={handleSignOut}
                aria-label="Sign Out"
                title="Sign Out"
              >
                <LogOut className="size-4" />
              </Button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <Button variant="outline" size="sm" className="justify-start px-2.5" asChild>
                <Link href="/login">
                  <Lock className="size-3.5 text-primary" />
                  Role
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start px-2.5 text-muted-foreground hover:text-destructive"
                onClick={handleSignOut}
              >
                <LogOut className="size-3.5" />
                Sign Out
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="shrink-0 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 md:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <PanelLeftOpen className="size-4" />
            </Button>

            {sidebarCollapsed && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="hidden size-8 md:inline-flex text-muted-foreground hover:text-foreground"
                onClick={toggleSidebar}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="size-4" />
              </Button>
            )}

            {headerLeft}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerRight}

            <AlertsBell isDemo={isDemo} />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark theme"
              title={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
            >
              {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
            </Button>

            <Link href="/login">
              <Badge variant={isDemo ? "outline" : "emerald"} className="text-[11px] hover:opacity-80">
                {isDemo ? "Demo" : "Admin"}
              </Badge>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
