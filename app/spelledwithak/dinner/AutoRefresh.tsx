"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Picks up other people's votes without a manual reload.
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 8000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
