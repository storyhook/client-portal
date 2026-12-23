"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isManageKey } from "../../data";

async function db(key: string) {
  if (!(await isManageKey(key))) throw new Error("Not allowed");
  return getSupabaseAdmin();
}

function check({ error }: { error: unknown }) {
  if (error) throw error;
}

function done() {
  revalidatePath("/spelledwithak/dinner", "layout");
}

function text(formData: FormData, max: number): string {
  const v = formData.get("name");
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function addKid(key: string, formData: FormData) {
  const client = await db(key);
  const name = text(formData, 30);
  if (name) check(await client.from("dinner_kids").insert({ name }));
  done();
}

export async function addFood(key: string, formData: FormData) {
  const client = await db(key);
  const name = text(formData, 60);
  // Re-adding a removed food brings it back.
  if (name) {
    check(await client.from("dinner_foods").upsert({ name, active: true }, { onConflict: "name" }));
  }
  done();
}

export async function removeKid(key: string, id: string) {
  const client = await db(key);
  check(await client.from("dinner_kids").update({ active: false }).eq("id", id));
  done();
}

export async function removeFood(key: string, id: string) {
  const client = await db(key);
  check(await client.from("dinner_foods").update({ active: false }).eq("id", id));
  done();
}

export async function closeVoting(key: string) {
  const client = await db(key);
  check(await client.from("dinner_menus").update({ is_open: false }).eq("is_open", true));
  done();
}

function checkedFoods(formData: FormData): string[] {
  return formData.getAll("food").filter((v): v is string => typeof v === "string");
}

// Adds to the open menu; votes already cast stay as they are.
export async function addToVote(key: string, formData: FormData) {
  const client = await db(key);
  const foodIds = checkedFoods(formData);
  const menu = await client.from("dinner_menus").select("id").eq("is_open", true).maybeSingle();
  if (menu.error) throw menu.error;
  const menuId = menu.data?.id;
  if (menuId && foodIds.length > 0) {
    check(
      await client
        .from("dinner_menu_items")
        .upsert(foodIds.map((food_id) => ({ menu_id: menuId, food_id }))),
    );
  }
  done();
}

export async function startVote(key: string, formData: FormData) {
  const client = await db(key);
  const foodIds = checkedFoods(formData);
  if (foodIds.length === 0) return;

  check(await client.from("dinner_menus").update({ is_open: false }).eq("is_open", true));
  const menu = await client.from("dinner_menus").insert({}).select("id").single();
  if (menu.error) throw menu.error;
  check(
    await client
      .from("dinner_menu_items")
      .insert(foodIds.map((food_id) => ({ menu_id: menu.data.id, food_id }))),
  );
  done();
}
