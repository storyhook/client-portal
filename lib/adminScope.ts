import "server-only";
import { forbidden, notFound } from "next/navigation";
import type { AdminContext } from "@/lib/adminGuard";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// The secret-key client bypasses RLS, so this module is the only thing
// isolating admins from each other. Every admin read or write of
// `organizations` or `apps` must go through scope() or one of the assert*
// helpers below.
//
//   "own"    – rows owned by this admin. Main admin pages, for every role.
//   "access" – what this admin may act on: super → everything, regular → own.
//              Detail routes and mutations.
//   "all"    – every row, super only (403 for regular). The /admin/all view.
export type ScopeMode = "own" | "access" | "all";

type Filterable = { eq(column: string, value: string): unknown };

export function scope<T>(
  query: T,
  admin: AdminContext,
  mode: ScopeMode,
): T {
  if (mode === "all" && admin.role !== "super") forbidden();
  const unfiltered =
    mode === "all" || (mode === "access" && admin.role === "super");
  if (unfiltered) return query;
  return (query as Filterable).eq("owner_admin_id", admin.adminId) as T;
}

export type ScopedOrg = {
  id: string;
  name: string;
  slug: string;
  owner_admin_id: string | null;
};

// 403 for a regular admin on any org they don't own (including ids that
// don't exist, so ownership can't be probed); 404 for super on a missing id.
export async function assertOrgAccess(
  admin: AdminContext,
  orgId: string,
): Promise<ScopedOrg> {
  const { data, error } = await scope(
    getSupabaseAdmin()
      .from("organizations")
      .select("id, name, slug, owner_admin_id")
      .eq("id", orgId),
    admin,
    "access",
  ).maybeSingle();
  if (error) throw error;
  if (!data) {
    if (admin.role === "super") notFound();
    forbidden();
  }
  return data;
}

// Ids of apps this admin may grant or revoke (super → all, regular → own).
export async function accessibleAppIds(admin: AdminContext): Promise<Set<string>> {
  const { data, error } = await scope(
    getSupabaseAdmin().from("apps").select("id"),
    admin,
    "access",
  );
  if (error) throw error;
  return new Set(data.map((a) => a.id as string));
}
