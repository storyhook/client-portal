"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { User } from "@supabase/supabase-js";
import { requireAdmin, requireSuperAdmin } from "@/lib/adminGuard";
import { accessibleAppIds, assertOrgAccess } from "@/lib/adminScope";
import { isLinkedApp, RESERVED_TOP_LEVEL } from "@/lib/routing";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { Organization } from "@/lib/adminData";
import type { ActionResult } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v.trim() : "";
}

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

async function findUserByEmail(email: string): Promise<User | null> {
  const db = getSupabaseAdmin();
  const perPage = 1000;
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < perPage) return null;
  }
}

// Auth emails land on /auth/accept, which turns the link into a session.
async function authRedirect(): Promise<string> {
  return `${await siteOrigin()}/auth/accept`;
}

// Invite creates the auth user and sends the invite email in one call. If the
// user already exists, return their id instead; the caller sends them a
// magic link once it has finished its own writes.
async function inviteOrFindUser(
  email: string,
  redirectTo: string,
): Promise<{ userId: string; isNewUser: boolean } | { error: string }> {
  const invite = await getSupabaseAdmin().auth.admin.inviteUserByEmail(email, {
    redirectTo,
  });
  if (!invite.error) return { userId: invite.data.user.id, isNewUser: true };
  if (invite.error.code !== "email_exists" && invite.error.status !== 422) {
    return { error: invite.error.message };
  }
  try {
    const existing = await findUserByEmail(email);
    return existing
      ? { userId: existing.id, isNewUser: false }
      : { error: invite.error.message };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

async function sendLoginLink(email: string, redirectTo: string): Promise<string | null> {
  const { error } = await getSupabaseAdmin().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
  });
  return error ? error.message : null;
}

export async function createOrganization(
  _prev: ActionResult<Organization>,
  formData: FormData,
): Promise<ActionResult<Organization>> {
  const admin = await requireAdmin();

  const name = field(formData, "name");
  const slug = field(formData, "slug").toLowerCase();
  if (!name) return { ok: false, message: "Name is required." };
  if (name.length > 200) return { ok: false, message: "Name is too long." };
  if (!SLUG_RE.test(slug)) {
    return { ok: false, message: "URL slug must be lowercase letters, numbers and hyphens." };
  }
  if (RESERVED_TOP_LEVEL.has(slug)) {
    return { ok: false, message: `“${slug}” is reserved for the portal; pick another slug.` };
  }

  const { data, error } = await getSupabaseAdmin()
    .from("organizations")
    .insert({ name, slug, owner_admin_id: admin.adminId })
    .select("id, name, slug")
    .single();
  if (error) {
    return {
      ok: false,
      message: error.code === "23505" ? `The slug “${slug}” is already taken.` : error.message,
    };
  }

  revalidatePath("/admin", "layout");
  return { ok: true, message: `Created “${data.name}” at /${data.slug}.`, data };
}

export async function createApp(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const slug = field(formData, "slug").toLowerCase();
  const name = field(formData, "name");
  const description = field(formData, "description");
  const orgId = field(formData, "org_id");
  if (!SLUG_RE.test(slug)) {
    return { ok: false, message: "Slug must be lowercase letters, numbers and hyphens." };
  }
  if (!name) return { ok: false, message: "Name is required." };
  if (!orgId) return { ok: false, message: "Choose the client this app belongs to." };

  // The app's URL lives under this client's folder, so the admin must be
  // allowed to manage that client.
  const org = await assertOrgAccess(admin, orgId);
  if (isLinkedApp(org.slug, slug)) {
    return { ok: false, message: `/${org.slug}/${slug} is already used by a link-only app.` };
  }

  const { error } = await getSupabaseAdmin()
    .from("apps")
    .insert({
      slug,
      name,
      description: description || null,
      org_id: org.id,
      owner_admin_id: admin.adminId,
    });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "23505"
          ? `${org.name} already has an app at /${org.slug}/${slug}.`
          : error.message,
    };
  }

  revalidatePath("/admin", "layout");
  return { ok: true, message: `Added “${name}” at /${org.slug}/${slug}.` };
}

export async function addUserToOrg(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const db = getSupabaseAdmin();

  const email = field(formData, "email").toLowerCase();
  const orgId = field(formData, "org_id");
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email." };
  if (!orgId) return { ok: false, message: "Missing organization." };

  await assertOrgAccess(admin, orgId);

  const redirectTo = await authRedirect();
  const found = await inviteOrFindUser(email, redirectTo);
  if ("error" in found) return { ok: false, message: found.error };
  const { userId, isNewUser } = found;

  const { data: existingMembership, error: lookupError } = await db
    .from("memberships")
    .select("id")
    .eq("user_id", userId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (lookupError) return { ok: false, message: lookupError.message };
  if (existingMembership) {
    return { ok: true, message: `${email} is already a member.` };
  }

  const { error: insertError } = await db
    .from("memberships")
    .insert({ user_id: userId, org_id: orgId });
  if (insertError) {
    return {
      ok: false,
      message: `Adding the membership failed: ${insertError.message}. Retrying is safe.`,
    };
  }

  revalidatePath("/admin", "layout");

  // Same wording for new and existing users, so a regular admin can't use
  // this form to discover who already has an account.
  const emailError = isNewUser ? null : await sendLoginLink(email, redirectTo);
  return emailError
    ? {
        ok: true,
        message: `Added ${email}, but the sign-in email failed (${emailError}). They can sign in at /login.`,
      }
    : { ok: true, message: `Added ${email} and emailed them a sign-in link.` };
}

export async function setAppAccess(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const db = getSupabaseAdmin();

  const orgId = field(formData, "org_id");
  if (!orgId) return { ok: false, message: "Missing organization." };

  await assertOrgAccess(admin, orgId);

  const requested = new Set(
    formData.getAll("app_id").filter((v): v is string => typeof v === "string"),
  );

  const [allowed, accessRes] = await Promise.all([
    accessibleAppIds(admin),
    db.from("org_app_access").select("app_id").eq("org_id", orgId),
  ]);
  if (accessRes.error) return { ok: false, message: accessRes.error.message };

  const current = new Set(accessRes.data.map((r) => r.app_id as string));

  // Only touch apps this admin may manage; grants of other admins' apps are
  // invisible here and must survive the diff.
  const toGrant = [...requested].filter((id) => allowed.has(id) && !current.has(id));
  const toRevoke = [...current].filter((id) => allowed.has(id) && !requested.has(id));

  if (toGrant.length) {
    const { error } = await db
      .from("org_app_access")
      .insert(toGrant.map((app_id) => ({ org_id: orgId, app_id })));
    if (error) return { ok: false, message: error.message };
  }
  if (toRevoke.length) {
    const { error } = await db
      .from("org_app_access")
      .delete()
      .eq("org_id", orgId)
      .in("app_id", toRevoke);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath("/admin", "layout");

  if (!toGrant.length && !toRevoke.length) {
    return { ok: true, message: "No changes." };
  }
  return {
    ok: true,
    message: `Saved: ${toGrant.length} granted, ${toRevoke.length} revoked.`,
  };
}

export async function createRegularAdmin(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireSuperAdmin();
  const db = getSupabaseAdmin();

  const email = field(formData, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email." };

  const redirectTo = await authRedirect();
  const found = await inviteOrFindUser(email, redirectTo);
  if ("error" in found) return { ok: false, message: found.error };
  const { userId, isNewUser } = found;

  const { data: existing, error: lookupError } = await db
    .from("admins")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  if (lookupError) return { ok: false, message: lookupError.message };
  if (existing) {
    return { ok: true, message: `${email} is already a ${existing.role} admin.` };
  }

  const { error: insertError } = await db
    .from("admins")
    .insert({ user_id: userId, email, role: "regular" });
  if (insertError) {
    return {
      ok: false,
      message: `Creating the admin failed: ${insertError.message}. Retrying is safe.`,
    };
  }

  revalidatePath("/admin/admins");

  if (isNewUser) {
    return { ok: true, message: `Invited ${email} as a regular admin.` };
  }
  const emailError = await sendLoginLink(email, redirectTo);
  return emailError
    ? {
        ok: true,
        message: `Made ${email} a regular admin, but the sign-in email failed (${emailError}).`,
      }
    : { ok: true, message: `Made existing user ${email} a regular admin and emailed them a sign-in link.` };
}
