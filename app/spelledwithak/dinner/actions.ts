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
