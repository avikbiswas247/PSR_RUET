import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getRoleHomePath } from "@/lib/auth/role-home";
import AlumniWorkspaceLayoutClient from "./layout.client";

export default async function AlumniWorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user && !user.roles.includes("ALUMNI")) redirect(getRoleHomePath(user.roles));
  return <AlumniWorkspaceLayoutClient>{children}</AlumniWorkspaceLayoutClient>;
}
