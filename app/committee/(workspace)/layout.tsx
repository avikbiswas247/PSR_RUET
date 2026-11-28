import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getRoleHomePath } from "@/lib/auth/role-home";
import CommitteeWorkspaceLayoutClient from "./layout.client";

export default async function CommitteeWorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user && !user.roles.includes("COMMITTEE_MEMBER")) redirect(getRoleHomePath(user.roles));
  return <CommitteeWorkspaceLayoutClient>{children}</CommitteeWorkspaceLayoutClient>;
}
