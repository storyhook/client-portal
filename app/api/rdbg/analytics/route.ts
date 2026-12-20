import { NextResponse } from "next/server";
import { getGa4 } from "@/lib/analytics/ga4";
import { NotConfigured } from "@/lib/analytics/google";
import { getSheetSource, SHEET_SOURCES } from "@/lib/analytics/sheets";
import { canAccessApp } from "@/lib/appAccess";
import { createSessionClient } from "@/lib/supabaseServer";

const CLIENT = "rdbg";
const APP = "marketing-projects";
const headers = { "Cache-Control": "private, no-store" };

// One failing source reports its own message instead of failing the response.
async function load<T>(source: Promise<T>): Promise<{ data: T } | { error: string }> {
  try {
    return { data: await source };
  } catch (error) {
    if (!(error instanceof NotConfigured)) console.error(error);
    return { error: error instanceof Error ? error.message : "Could not load this source." };
  }
}

// Read by the Marketing Projects dashboard's Analytics tab. The dashboard is
// open to anyone with the link, so this is where access is enforced.
export async function GET() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "signed-out" }, { status: 401, headers });
  if (!(await canAccessApp(user.id, CLIENT, APP))) {
    return NextResponse.json({ error: "no-access" }, { status: 403, headers });
  }

  const [ga4, ...sheets] = await Promise.all([
    load(getGa4()),
    ...SHEET_SOURCES.map((source) => load(getSheetSource(source.env))),
  ]);
  return NextResponse.json(
    { ga4, sources: SHEET_SOURCES.map((source, i) => ({ title: source.title, ...sheets[i] })) },
    { headers },
  );
}
