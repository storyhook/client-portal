import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AutoRefresh } from "../../AutoRefresh";
import { isManageKey, latestMenu, listFoods, listKids } from "../../data";
import { addFood, addKid, closeVoting, removeFood, removeKid, startVote } from "./actions";

export const metadata: Metadata = {
  title: "Dinner menu (parent)",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

const button = "rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white";
const input = "min-w-0 flex-1 rounded-lg border border-neutral-400 bg-transparent px-3 py-2";

export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!(await isManageKey(key))) notFound();
  const [menu, kids, foods] = await Promise.all([latestMenu(), listKids(), listFoods()]);
  const nameOf = new Map(kids.map((k) => [k.id, k.name]));

  return (
    <main className="mx-auto w-full max-w-md space-y-8 p-5">
      <h1 className="text-2xl font-bold">Dinner menu</h1>

      {menu && (
        <section className="space-y-2">
          <h2 className="font-semibold">{menu.isOpen ? "Voting now" : "Last vote"}</h2>
          <ul className="space-y-1">
            {[...menu.foods]
              .sort((a, b) => b.voterIds.length - a.voterIds.length)
              .map((f) => (
                <li key={f.id}>
                  <strong>{f.name}</strong>:{" "}
                  {f.voterIds.map((id) => nameOf.get(id)).filter(Boolean).join(", ") || "no votes"}
                </li>
              ))}
          </ul>
          {menu.isOpen && (
            <form action={closeVoting.bind(null, key)}>
              <button className={button}>Close voting</button>
            </form>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Tonight&apos;s choices</h2>
        <form action={addFood.bind(null, key)} className="flex gap-2">
          <input name="name" required maxLength={60} placeholder="Add a food" className={input} />
          <button className={button}>Add</button>
        </form>
        <form id="vote" action={startVote.bind(null, key)} />
        {foods.map((f) => (
          <div key={f.id} className="flex items-center justify-between gap-3">
            <label className="flex flex-1 items-center gap-3 py-1">
              <input form="vote" type="checkbox" name="food" value={f.id} className="size-5" />
              {f.name}
            </label>
            <form action={removeFood.bind(null, key, f.id)}>
              <button className="text-sm underline opacity-60">remove</button>
            </form>
          </div>
        ))}
        {foods.length > 0 && (
          <button form="vote" className={button}>
            Start new vote with checked foods
          </button>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Kids</h2>
        {kids.map((k) => (
          <div key={k.id} className="flex items-center justify-between">
            {k.name}
            <form action={removeKid.bind(null, key, k.id)}>
              <button className="text-sm underline opacity-60">remove</button>
            </form>
          </div>
        ))}
        <form action={addKid.bind(null, key)} className="flex gap-2">
          <input name="name" required maxLength={30} placeholder="Add a kid" className={input} />
          <button className={button}>Add</button>
        </form>
      </section>
      <AutoRefresh />
    </main>
  );
}
