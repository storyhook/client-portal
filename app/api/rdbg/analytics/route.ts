import { NextResponse } from "next/server";
import { getGa4 } from "@/lib/analytics/ga4";
import { NotConfigured } from "@/lib/analytics/google";
import { getSheetSource, SHEET_SOURCES } from "@/lib/analytics/sheets";

// Public on purpose: anyone with the dashboard link can see these numbers.
// Cached briefly so visitors can't run up Google API quotas.
const TTL_MS = 10 * 60 * 1000;
let cached: { at: number; body: unknown } | undefined;

// One failing source reports its own message instead of failing the response.
async function load<T>(source: Promise<T>): Promise<{ data: T } | { error: string }> {
  try {
    return { data: await source };
  } catch (error) {
    if (error instanceof NotConfigured) return { error: "This source isn't set up yet." };
    console.error(error);
    return { error: "This source couldn't be loaded right now." };
  }
}

export async function GET() {
  if (!cached || Date.now() - cached.at > TTL_MS) {
    const [ga4, ...sheets] = await Promise.all([
      load(getGa4()),
      ...SHEET_SOURCES.map((source) => load(getSheetSource(source.env))),
    ]);
    cached = {
      at: Date.now(),
      body: { ga4, sources: SHEET_SOURCES.map((source, i) => ({ title: source.title, ...sheets[i] })) },
    };
  }
  return NextResponse.json(cached.body, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=600" },
  });
}
