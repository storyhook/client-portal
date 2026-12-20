import "server-only";
import { requireAdmin, requireSuperAdmin, type AdminRole } from "@/lib/adminGuard";
import { accessibleAppIds, assertOrgAccess, scope } from "@/lib/adminScope";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type Organization = { id: string; name: string; slug: string };
export type AppRow = {
  id: string;
  slug: string;
  name: string | null;
  description: string | null;
  owner_admin_id: string | null;
  org_id: string;
  // The app's client folder: the app lives at /<organizations.slug>/<slug>.
  organizations: { slug: string } | null;
  ownerEmail?: string | null;
};
export type OrgSummary = Organization & {
  owner_admin_id: string | null;
  ownerEmail?: string | null;
  memberCount: number;
  apps: AppRow[];
};
export type AdminRow = {
  id: string;
  user_id: string;
  email: string;
  role: AdminRole;
  created_at: string;
};

const APP_COLUMNS =
  "id, slug, name, description, owner_admin_id, org_id, organizations(slug)";

async function adminEmailsById(): Promise<Map<string, string>> {
  const { data, error } = await getSupabaseAdmin().from("admins").select("id, email");
  if (error) throw error;
  return new Map(data.map((a) => [a.id as string, a.email as string]));
}

// mode "own": the caller's orgs (main page). mode "all": every org, super only.
export async function listOrganizations(mode: "own" | "all"): Promise<OrgSummary[]> {
  const admin = await requireAdmin();
  const db = getSupabaseAdmin();

  const [orgsRes, appsRes, owners] = await Promise.all([
    scope(
      db.from("organizations").select("id, name, slug, owner_admin_id").order("name"),
      admin,
      mode,
    ),
    // Only show granted apps the caller is allowed to see.
    scope(db.from("apps").select(APP_COLUMNS), admin, "access"),
    mode === "all" ? adminEmailsById() : Promise.resolve(null),
  ]);
  if (orgsRes.error) throw orgsRes.error;
  if (appsRes.error) throw appsRes.error;

  const appsById = new Map((appsRes.data as unknown as AppRow[]).map((a) => [a.id, a]));

  // Per-org queries so counts stay exact past PostgREST's row limit.
  return Promise.all(
    orgsRes.data.map(async (org) => {
      const [members, access] = await Promise.all([
        db
          .from("memberships")
          .select("id", { count: "exact", head: true })
          .eq("org_id", org.id),
        db.from("org_app_access").select("app_id").eq("org_id", org.id),
      ]);
      if (members.error) throw members.error;
      if (access.error) throw access.error;

      return {
        ...(org as Organization & { owner_admin_id: string | null }),
        ownerEmail: owners ? (owners.get(org.owner_admin_id) ?? null) : undefined,
        memberCount: members.count ?? 0,
        apps: access.data
          .map((r) => appsById.get(r.app_id))
          .filter((a): a is AppRow => a !== undefined),
      };
    }),
  );
}

export async function listApps(mode: "own" | "all"): Promise<AppRow[]> {
  const admin = await requireAdmin();
  const [res, owners] = await Promise.all([
    scope(getSupabaseAdmin().from("apps").select(APP_COLUMNS).order("slug"), admin, mode),
    mode === "all" ? adminEmailsById() : Promise.resolve(null),
  ]);
  if (res.error) throw res.error;
  return (res.data as unknown as AppRow[]).map((a) => ({
    ...a,
    ownerEmail: owners ? (owners.get(a.owner_admin_id ?? "") ?? null) : undefined,
  }));
}

export async function getOrganization(
  id: string,
): Promise<Organization & { ownerEmail: string | null; ownedByMe: boolean }> {
  const admin = await requireAdmin();
  const org = await assertOrgAccess(admin, id);
  const ownedByMe = org.owner_admin_id === admin.adminId;
  const ownerEmail = ownedByMe
    ? admin.email
    : ((await adminEmailsById()).get(org.owner_admin_id ?? "") ?? null);
  return { id: org.id, name: org.name, slug: org.slug, ownerEmail, ownedByMe };
}

export async function listOrgMembers(
  orgId: string,
): Promise<{ userId: string; email: string | null }[]> {
  const admin = await requireAdmin();
  await assertOrgAccess(admin, orgId);
  const db = getSupabaseAdmin();

  const { data, error } = await db
    .from("memberships")
    .select("user_id")
    .eq("org_id", orgId);
  if (error) throw error;

  const members = await Promise.all(
    data.map(async ({ user_id }) => {
      const { data: u } = await db.auth.admin.getUserById(user_id);
      return { userId: user_id as string, email: u.user?.email ?? null };
    }),
  );
  return members.sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""));
}

// Apps the caller may grant/revoke for this org, and which are granted.
export async function listAppsWithAccess(
  orgId: string,
): Promise<{ apps: AppRow[]; grantedIds: string[] }> {
  const admin = await requireAdmin();
  await assertOrgAccess(admin, orgId);
  const db = getSupabaseAdmin();

  const [appsRes, accessRes, allowed, owners] = await Promise.all([
    scope(db.from("apps").select(APP_COLUMNS).order("slug"), admin, "access"),
    db.from("org_app_access").select("app_id").eq("org_id", orgId),
    accessibleAppIds(admin),
    admin.role === "super" ? adminEmailsById() : Promise.resolve(null),
  ]);
  if (appsRes.error) throw appsRes.error;
  if (accessRes.error) throw accessRes.error;

  return {
    apps: (appsRes.data as unknown as AppRow[]).map((a) => ({
      ...a,
      // Super admins see every app here; label ones they don't own.
      ownerEmail:
        owners && a.owner_admin_id !== admin.adminId
          ? (owners.get(a.owner_admin_id ?? "") ?? null)
          : undefined,
    })),
    grantedIds: accessRes.data
      .map((r) => r.app_id as string)
      .filter((id) => allowed.has(id)),
  };
}

export async function listAdmins(): Promise<AdminRow[]> {
  await requireSuperAdmin();
  const { data, error } = await getSupabaseAdmin()
    .from("admins")
    .select("id, user_id, email, role, created_at")
    .order("created_at");
  if (error) throw error;
  return data as AdminRow[];
}
