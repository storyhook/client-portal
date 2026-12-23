"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { setVote, suggestDish } from "./actions";
import type { Menu, Named } from "./data";

const STORAGE_KEY = "dinner-guest";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const save = (value: string) => {
  localStorage.setItem(STORAGE_KEY, value);
  listeners.forEach((cb) => cb());
};

function Ornament() {
  return (
    <div aria-hidden className="flex items-center justify-center gap-3 text-[#a8823a]">
      <span className="h-px w-16 bg-current" />
      <span className="text-xs">◆</span>
      <span className="h-px w-16 bg-current" />
    </div>
  );
}

export function Ballot({ menu, kids }: { menu: Menu; kids: Named[] }) {
  // "<menuId>:<kidId>", so each new dinner asks who is at the table again.
  // undefined until the browser has read it, to avoid flashing the question.
  const stored = useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY),
    () => undefined,
  );
  const [menuId, kidId] = stored?.split(":") ?? [];
  const me = menuId === menu.id ? kids.find((k) => k.id === kidId) : undefined;
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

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

  function suggest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const dish = String(new FormData(form).get("dish") ?? "").trim();
    if (!me || !dish) return;
    setFailed(false);
    startTransition(async () => {
      try {
        await suggestDish(menu.id, me.id, dish);
        form.reset();
      } catch {
        setFailed(true);
      }
    });
  }

  if (menu.isOpen && stored === undefined) return null;

  if (menu.isOpen && !me) {
    return (
      <section className="space-y-6">
        <h2 className="text-3xl italic">Who is dining with us?</h2>
        <div className="space-y-3">
          {kids.map((k) => (
            <button
              key={k.id}
              onClick={() => save(`${menu.id}:${k.id}`)}
              className="block w-full border border-[#a8823a] py-4 text-xl uppercase tracking-[0.25em] transition-colors hover:bg-[#a8823a]/15 active:bg-[#a8823a]/30"
            >
              {k.name}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {menu.isOpen ? (
        <div className="space-y-1">
          <h2 className="text-3xl italic">Good evening, {me?.name}</h2>
          <p className="text-lg">Select as many dishes as you please.</p>
        </div>
      ) : (
        <div className="space-y-1">
          <h2 className="text-3xl italic">The kitchen is closed</h2>
          <p className="text-lg">Here is how the table chose.</p>
        </div>
      )}
      <Ornament />
      <ul className="space-y-2">
        {menu.foods.map((food) => {
          const voters = kids.filter((k) => food.voterIds.includes(k.id));
          const mine = menu.isOpen && !!me && food.voterIds.includes(me.id);
          return (
            <li key={food.id}>
              <button
                onClick={() => toggle(food.id, !mine)}
                disabled={!menu.isOpen || pending}
                aria-pressed={mine}
                className="w-full border border-transparent px-3 py-3 transition-colors enabled:hover:border-[#a8823a]/50 aria-pressed:border-[#a8823a] aria-pressed:bg-[#a8823a]/15"
              >
                <span className="block text-2xl uppercase tracking-[0.15em]">{food.name}</span>
                <span className="block min-h-6 text-base italic text-[#7a5c22]">
                  {voters.length > 0 && `◆ ${voters.map((k) => k.name).join(" · ")}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {menu.isOpen && (
        <form onSubmit={suggest} className="space-y-2 px-3">
          <label htmlFor="dish" className="block text-xl italic">
            Something else? Suggest a dish
          </label>
          <div className="flex gap-2">
            <input
              id="dish"
              name="dish"
              required
              maxLength={60}
              autoComplete="off"
              className="min-w-0 flex-1 border border-[#a8823a] bg-transparent px-3 py-2 text-xl"
            />
            <button
              disabled={pending}
              className="border border-[#a8823a] px-4 py-2 uppercase tracking-[0.2em] active:bg-[#a8823a]/30"
            >
              Add
            </button>
          </div>
        </form>
      )}
      {failed && <p className="text-red-800">That choice didn&apos;t save. Please try again.</p>}
      {menu.isOpen && (
        <>
          <Ornament />
          <button onClick={() => save("")} className="text-base italic underline underline-offset-4">
            Not {me?.name}?
          </button>
        </>
      )}
    </section>
  );
}
