export type AccountRole = "ADMIN" | "PHOTOGRAPHER" | "MEMBER" | "CLIENT" | string;

export function getRoleHomePath(roles?: readonly AccountRole[] | null): string {
  if (roles?.includes("ADMIN")) return "/admin/dashboard";
  if (roles?.includes("PHOTOGRAPHER")) return "/photographer";
  if (roles?.includes("ALUMNI")) return "/alumni/workspace";
  if (roles?.includes("COMMITTEE_MEMBER")) return "/committee/dashboard";
  if (roles?.includes("COMMITTEE_PENDING")) return "/committee?pending=1";
  return "/account";
}

export function getRoleHomeLabel(roles?: readonly AccountRole[] | null): string {
  if (roles?.includes("ADMIN")) return "Admin dashboard";
  if (roles?.includes("PHOTOGRAPHER")) return "Photographer workspace";
  if (roles?.includes("ALUMNI")) return "Alumni dashboard";
  if (roles?.includes("COMMITTEE_MEMBER")) return "Committee workspace";
  return "My account";
}
