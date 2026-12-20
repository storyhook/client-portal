"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

// Landing page for invite and admin-sent magic-link emails. Those links come
// back with tokens in the URL hash (implicit flow), which the portal's PKCE
// browser client won't accept, so store them as a session here.
export default function AcceptPage() {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function accept() {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      const linkError = hash.get("error_description");

      // Strip tokens from the URL before the Supabase client initializes.
      window.history.replaceState(null, "", window.location.pathname);

      if (linkError || !accessToken || !refreshToken) {
        setError(linkError ?? "This link is invalid or has expired.");
        return;
      }

      const { error } = await createClient().auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) setError(error.message);
      else router.replace("/");
    }

    accept();
  }, [router]);

  return (
    <main className="mx-auto max-w-md px-4 py-16 font-sans">
      {error ? (
        <>
          <h1 className="text-xl font-semibold">Couldn’t sign you in</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">{error}</p>
          <Link href="/login" className="mt-4 inline-block text-blue-700 underline dark:text-blue-400">
            Request a new sign-in link
          </Link>
        </>
      ) : (
        <p className="text-zinc-500">Signing you in…</p>
      )}
    </main>
  );
}
