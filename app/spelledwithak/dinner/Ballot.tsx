"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { setVote } from "./actions";
import type { Menu, Named } from "./data";

const STORAGE_KEY = "dinner-kid";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

export function Ballot({ menu, kids }: { menu: Menu; kids: Named[] }) {
  // Remember who is using this device.
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY),
    () => null,
  );
  const me = kids.find((k) => k.id === stored);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function pick(id: string) {
    localStorage.setItem(STORAGE_KEY, id);
    listeners.forEach((cb) => cb());
  }

  function toggle(foodId: string, on: boolean) {
    if (!me) return;
    setFailed(false);
    startTransition(async () => {
      try {
        await setVote(menu.id, foodId, me.id, on);
      } catch {
        setFailed(true);
      }
    });
  }

  const names = (ids: string[]) =>
    kids.filter((k) => ids.includes(k.id)).map((k) => k.name).join(", ");

  return (
    <>
      {menu.isOpen ? (
        <section className="space-y-2">
          <h2 className="font-semibold">Who are you?</h2>
          <div className="flex flex-wrap gap-2">
            {kids.map((k) => (
              <button
                key={k.id}
                onClick={() => pick(k.id)}
                aria-pressed={k.id === me?.id}
                className="rounded-full border border-neutral-400 px-5 py-2 aria-pressed:border-orange-600 aria-pressed:bg-orange-600 aria-pressed:text-white"
              >
                {k.name}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <p className="font-semibold">Voting is closed. Here&apos;s how it went.</p>
      )}

      <section className="space-y-2">
        {menu.isOpen && (
          <h2 className="font-semibold">
            {me ? "Tap everything you'd like" : "Tap your name first"}
          </h2>
        )}
        {menu.foods.map((food) => {
          const mine = !!me && food.voterIds.includes(me.id);
          return (
            <button
              key={food.id}
              onClick={() => toggle(food.id, !mine)}
              disabled={!menu.isOpen || !me || pending}
              aria-pressed={mine}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-neutral-400 p-4 text-left aria-pressed:border-orange-600 aria-pressed:bg-orange-600/15"
            >
              <span>
                <span className="block text-lg">
                  {mine ? "✓ " : ""}
                  {food.name}
                </span>
                <span className="block text-sm opacity-70">
                  {names(food.voterIds) || "No votes yet"}
                </span>
              </span>
              <span className="text-2xl font-bold">
                {kids.filter((k) => food.voterIds.includes(k.id)).length}
              </span>
            </button>
          );
        })}
        {failed && <p className="text-red-600">That vote didn&apos;t save. Try again.</p>}
      </section>
    </>
  );
}
