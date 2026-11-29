"use client";

import { usePathname } from "next/navigation";

export function useWorkspaceBasePath() {
  const pathname = usePathname();
  if (pathname === "/committee" || pathname.startsWith("/committee/")) return "/committee";
  if (pathname === "/alumni/workspace" || pathname.startsWith("/alumni/workspace/")) return "/alumni/workspace";
  return "/photographer";
}
