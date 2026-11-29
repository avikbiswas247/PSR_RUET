"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { PhotographerSidebar } from "@/components/photographer/sidebar";
import { NotificationCountProvider, WorkspaceMobileNav } from "@/components/notifications/notification-count";

const sidebarItems = [
  { href: "/committee/dashboard", label: "Dashboard", key: "dashboard", icon: "\u25eb" },
  { href: "/committee/profile", label: "My Profile", key: "profile", icon: "\u25c9" },
  { href: "/committee/portfolio", label: "Portfolio", key: "portfolio", icon: "\u25a6" },
  { href: "/committee/photos", label: "Photos", key: "photos", icon: "\u25a7" },
  { href: "/committee/availability", label: "Availability", key: "availability", icon: "\u25f7" },
  { href: "/committee/bookings", label: "Bookings", key: "bookings", icon: "\u25a4" },
  { href: "/committee/messages", label: "Messages", key: "messages", icon: "\u2709" },
  { href: "/committee/notifications", label: "Notifications", key: "notifications", icon: "\u25ce" },
  { href: "/committee/tickets", label: "Tickets", key: "tickets", icon: "\u2637" },
  { href: "/committee/members", label: "Committee directory", key: "directory", icon: "\u2667" },
  { href: "/committee/settings", label: "Settings", key: "settings", icon: "\u2699" },
];

export default function CommitteeWorkspaceLayoutClient({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="section-pad flex h-[60vh] items-center justify-center"><div className="skeleton h2 w-1/3" /></main>;
  if (!user || !user.roles?.includes("COMMITTEE_MEMBER")) return <main className="section-pad mx-auto max-w-[520px] py-20 text-center"><h1 className="mb-4 text-[36px] font-bold tracking-tight">Committee Workspace</h1><p className="mb-8 text-muted">This workspace is for committee members approved by a PSR administrator.</p><Link href="/sign-in" className="button button-primary">Sign in</Link></main>;
  return <NotificationCountProvider><div className="account-shell flex h-screen flex-col overflow-hidden lg:flex-row"><PhotographerSidebar active="dashboard" items={sidebarItems} workspaceLabel="PSR Committee" /><div className="min-h-0 flex-1 overflow-y-auto bg-bg"><header className="sticky top-0 z-10 border-b line-border bg-bg/90 px-3 py-2 backdrop-blur-sm sm:px-6 sm:py-3"><WorkspaceMobileNav items={sidebarItems} /></header><main className="section-pad">{children}</main></div></div></NotificationCountProvider>;
}
