"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { PhotographerSidebar } from "@/components/photographer/sidebar";
import { NotificationCountProvider, WorkspaceMobileNav } from "@/components/notifications/notification-count";

const sidebarItems = [
  { href: "/alumni/workspace", label: "Dashboard", key: "dashboard", icon: "⌂" },
  { href: "/alumni/workspace/profile", label: "My Profile", key: "profile", icon: "◉" },
  { href: "/alumni/workspace/portfolio", label: "Portfolio", key: "portfolio", icon: "▧" },
  { href: "/alumni/workspace/photos", label: "Photos", key: "photos", icon: "▣" },
  { href: "/alumni/workspace/notifications", label: "Notifications", key: "notifications", icon: "◎" },
  { href: "/alumni/workspace/settings", label: "Settings", key: "settings", icon: "⚙" },
];

export default function AlumniWorkspaceLayoutClient({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="section-pad flex h-[60vh] items-center justify-center"><div className="skeleton h2 w-1/3" /></main>;
  if (!user || !user.roles?.includes("ALUMNI")) return <main className="section-pad mx-auto max-w-[520px] py-20 text-center"><h1 className="mb-4 text-[36px] font-bold tracking-tight">Alumni Workspace</h1><p className="mb-8 text-muted">Sign in with an alumni account to update your PSR profile and share photographs.</p><Link href="/sign-in" className="button button-primary">Sign in</Link></main>;
  return <NotificationCountProvider><div className="account-shell flex h-screen flex-col overflow-hidden lg:flex-row"><PhotographerSidebar active="dashboard" items={sidebarItems} workspaceLabel="PSR Alumni" /><div className="min-h-0 flex-1 overflow-y-auto bg-bg"><header className="sticky top-0 z-10 border-b line-border bg-bg px-3 py-2 sm:px-6 sm:py-3"><WorkspaceMobileNav items={sidebarItems} /></header><main className="section-pad">{children}</main></div></div></NotificationCountProvider>;
}
