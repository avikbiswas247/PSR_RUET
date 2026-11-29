"use client";

import { usePathname } from "next/navigation";

export function useWorkspaceBasePath() {
  const pathname = usePathname();
  return pathname === "/committee" || pathname.startsWith("/committee/")
    ? "/committee"
    : "/photographer";
}
