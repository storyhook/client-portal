import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond } from "next/font/google";
import { AutoRefresh } from "./AutoRefresh";
import { Ballot } from "./Ballot";
import { latestMenu, listKids } from "./data";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "The Family Table",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#14261f" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const [menu, kids] = await Promise.all([latestMenu(), listKids()]);
  // Fixed colours: the dining room looks the same in light and dark mode.
  return (
    <main className={`${serif.className} flex flex-1 justify-center bg-[#14261f] p-4 sm:p-8`}>
      <div className="w-full max-w-md self-start border border-[#a8823a] bg-[#f7f1e3] p-2 text-[#2b241a] shadow-2xl">
        <div className="space-y-8 border-4 border-double border-[#a8823a] px-4 py-10 text-center">
          <header className="space-y-2">
            <p aria-label="Five stars" className="tracking-[0.5em] text-[#a8823a]">
              ★★★★★
            </p>
            <h1 className="text-4xl font-semibold uppercase tracking-[0.12em]">
              The Family Table
            </h1>
            <p className="text-sm uppercase tracking-[0.35em] text-[#7a5c22]">Tonight&apos;s Dinner</p>
          </header>
          {menu ? (
            <Ballot menu={menu} kids={kids} />
          ) : (
            <p className="text-xl italic">The chef is still composing tonight&apos;s menu.</p>
          )}
        </div>
      </div>
      <AutoRefresh />
    </main>
  );
}
