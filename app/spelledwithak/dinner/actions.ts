"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Public on purpose: anyone with the link can vote.
export async function setVote(menuId: string, foodId: string, kidId: string, on: boolean) {
  const db = getSupabaseAdmin();
  const [menu, kid] = await Promise.all([
    db.from("dinner_menus").select("is_open").eq("id", menuId).maybeSingle(),
    db.from("dinner_kids").select("active").eq("id", kidId).maybeSingle(),
  ]);
  if (menu.error) throw menu.error;
  if (kid.error) throw kid.error;

  // A closed menu or removed kid: ignore, and let the refresh show why.
  if (menu.data?.is_open && kid.data?.active) {
    const vote = { menu_id: menuId, food_id: foodId, kid_id: kidId };
    const { error } = on
      ? await db.from("dinner_votes").upsert(vote)
      : await db.from("dinner_votes").delete().match(vote);
    if (error) throw error;
  }
  revalidatePath("/spelledwithak/dinner", "layout");
}

const MAX_DISHES = 30;

// Also public: a guest's own idea goes on the open menu with their vote.
export async function suggestDish(menuId: string, kidId: string, raw: string) {
  const name = String(raw).replace(/\s+/g, " ").trim().slice(0, 60);
  const db = getSupabaseAdmin();
  const [menu, kid, items, foods] = await Promise.all([
    db.from("dinner_menus").select("is_open").eq("id", menuId).maybeSingle(),
    db.from("dinner_kids").select("active").eq("id", kidId).maybeSingle(),
    db.from("dinner_menu_items").select("food_id").eq("menu_id", menuId),
    db.from("dinner_foods").select("id, name"),
  ]);
  for (const r of [menu, kid, items, foods]) if (r.error) throw r.error;

  if (name && menu.data?.is_open && kid.data?.active) {
    let foodId = foods.data?.find((f) => f.name.toLowerCase() === name.toLowerCase())?.id;
    const onMenu = items.data?.some((i) => i.food_id === foodId);
    if (!onMenu && (items.data?.length ?? 0) >= MAX_DISHES) throw new Error("Menu is full");

    if (!foodId) {
      // Inactive: tonight only, so it doesn't join the parent's saved list.
      const added = await db
        .from("dinner_foods")
        .insert({ name, active: false })
        .select("id")
        .single();
      if (added.error) throw added.error;
      foodId = added.data.id;
    }
    const item = { menu_id: menuId, food_id: foodId };
    const listed = await db.from("dinner_menu_items").upsert(item);
    if (listed.error) throw listed.error;
    const voted = await db.from("dinner_votes").upsert({ ...item, kid_id: kidId });
    if (voted.error) throw voted.error;
  }
  revalidatePath("/spelledwithak/dinner", "layout");
}
