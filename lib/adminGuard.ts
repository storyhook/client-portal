import "server-only";
import { cache } from "react";
import { forbidden, redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabaseServer";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type AdminRole = "super" | "regular";

export type AdminContext = {
  adminId: string;
  role: AdminRole;
  userId: string;
  email: string;
};

// Bootstrap only: an ADMIN_EMAILS user with no `admins` row gets a `super`
// row created on first visit. After that the `admins` table is the source of
// truth, and ADMIN_EMAILS can be emptied.
function bootstrapEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

function isRole(role: unknown): role is AdminRole {
  return role === "super" || role === "regular";
}

// Call at the top of every admin page, data loader and server action.
// Redirects to /login when signed out; renders the 403 page for non-admins.
export const requireAdmin = cache(async (): Promise<AdminContext> => {
  const supabase = await createSessionClient();
  // getUser() verifies the JWT with Supabase Auth rather than trusting the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const email = user.email?.toLowerCase() ?? "";
  const db = getSupabaseAdmin();

  const { data: row, error } = await db
    .from("admins")
    .select("id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;

  if (row) {
    if (!isRole(row.role)) forbidden();
    return { adminId: row.id, role: row.role, userId: user.id, email };
  }

  if (email && bootstrapEmails().has(email)) {
    const { data: created, error: insertError } = await db
      .from("admins")
      .insert({ user_id: user.id, email, role: "super" })
      .select("id, role")
      .single();
    if (insertError) throw insertError;
    return { adminId: created.id, role: "super", userId: user.id, email };
  }

  forbidden();
});

export async function requireSuperAdmin(): Promise<AdminContext> {
  const admin = await requireAdmin();
  if (admin.role !== "super") forbidden();
  return admin;
}
