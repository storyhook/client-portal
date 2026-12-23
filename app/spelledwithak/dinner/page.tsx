import type { Metadata } from "next";
import { AutoRefresh } from "./AutoRefresh";
import { Ballot } from "./Ballot";
import { latestMenu, listKids } from "./data";

export const metadata: Metadata = {
  title: "What's for dinner?",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function Page() {
  const [menu, kids] = await Promise.all([latestMenu(), listKids()]);
  return (
    <main className="mx-auto w-full max-w-md space-y-6 p-5">
      <h1 className="text-2xl font-bold">What&apos;s for dinner?</h1>
      {menu ? <Ballot menu={menu} kids={kids} /> : <p>No menu yet. Check back soon.</p>}
      <AutoRefresh />
    </main>
  );
}
