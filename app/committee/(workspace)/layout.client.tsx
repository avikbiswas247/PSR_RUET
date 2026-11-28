"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { PhotographerSidebar } from "@/components/photographer/sidebar";
import { NotificationCountProvider, WorkspaceMobileNav } from "@/components/notifications/notification-count";

const sidebarItems = [
  { href: "/committee/dashboard", label: "Dashboard", key: "dashboard", icon: "◫" },
  { href: "/committee/tickets", label: "Tickets", key: "tickets", icon: "▤" },
  { href: "/committee", label: "Committee directory", key: "directory", icon: "◎" },
];

export default function CommitteeWorkspaceLayoutClient({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="section-pad flex h-[60vh] items-center justify-center"><div className="skeleton h2 w-1/3" /></main>;
  if (!user || !user.roles?.includes("COMMITTEE_MEMBER")) return <main className="section-pad mx-auto max-w-[520px] py-20 text-center"><h1 className="mb-4 text-[36px] font-bold tracking-tight">Committee Workspace</h1><p className="mb-8 text-muted">This workspace is for committee members approved by a PSR administrator.</p><Link href="/sign-in" className="button button-primary">Sign in</Link></main>;
  return <NotificationCountProvider><div className="account-shell flex h-screen flex-col overflow-hidden lg:flex-row"><PhotographerSidebar active="dashboard" items={sidebarItems} workspaceLabel="PSR Committee" /><div className="min-h-0 flex-1 overflow-y-auto bg-bg"><header className="sticky top-0 z-10 border-b line-border bg-bg/90 px-3 py-2 backdrop-blur-sm sm:px-6 sm:py-3"><WorkspaceMobileNav items={sidebarItems} /></header><main className="section-pad">{children}</main></div></div></NotificationCountProvider>;
}
