import "server-only";
import { googleApi, NotConfigured } from "./google";
import { summarizeWeekly } from "./weekly";

// Hand-filled sources. To add one: add an entry here, set its env var to the
// spreadsheet ID, and share the sheet with the service account.
export const SHEET_SOURCES = [{ title: "Crexi", env: "CREXI_SHEET_ID" }];

export async function getSheetSource(env: string) {
  const id = process.env[env];
  if (!id) throw new NotConfigured(env);
  // No sheet name in the range, so this reads the first tab.
  const { values = [] } = await googleApi<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/A:Z`,
  );
  return summarizeWeekly(values);
}
