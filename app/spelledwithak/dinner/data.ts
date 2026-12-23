import "server-only";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type Named = { id: string; name: string };
export type Menu = {
  id: string;
  isOpen: boolean;
  foods: (Named & { voterIds: string[] })[];
};

function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export async function listKids(): Promise<Named[]> {
  return unwrap(
    await getSupabaseAdmin()
      .from("dinner_kids")
      .select("id, name")
      .eq("active", true)
      .order("created_at"),
  ) as Named[];
}

export async function listFoods(): Promise<Named[]> {
  return unwrap(
    await getSupabaseAdmin()
      .from("dinner_foods")
      .select("id, name")
      .eq("active", true)
      .order("name"),
  ) as Named[];
}

export async function latestMenu(): Promise<Menu | null> {
  const db = getSupabaseAdmin();
  const menu = unwrap(
    await db
      .from("dinner_menus")
      .select("id, is_open")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  if (!menu) return null;

  const items = unwrap(
    await db.from("dinner_menu_items").select("food_id, dinner_foods(name)").eq("menu_id", menu.id),
  ) as unknown as { food_id: string; dinner_foods: { name: string } }[];
  const votes = unwrap(
    await db.from("dinner_votes").select("food_id, kid_id").eq("menu_id", menu.id),
  ) as { food_id: string; kid_id: string }[];

  return {
    id: menu.id,
    isOpen: menu.is_open,
    foods: items
      .map((item) => ({
        id: item.food_id,
        name: item.dinner_foods.name,
        voterIds: votes.filter((v) => v.food_id === item.food_id).map((v) => v.kid_id),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export async function isManageKey(key: string): Promise<boolean> {
  const settings = unwrap(
    await getSupabaseAdmin().from("dinner_settings").select("manage_key_hash").maybeSingle(),
  );
  return !!settings && createHash("sha256").update(key).digest("hex") === settings.manage_key_hash;
}
