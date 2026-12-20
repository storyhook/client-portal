// Summarises a hand-filled sheet: a "Week Of" column, text columns that describe
// the row, and any number of numeric columns. Columns can be added or renamed
// in the sheet without code changes.

export type WeeklySummary = {
  week: string;
  totals: { label: string; value: number; previous: number | null }[];
  columns: string[];
  rows: string[][];
};

const toNumber = (cell: string) => Number(cell.replace(/[,$%\s]/g, ""));
const isNotes = (name: string) => /^notes?$/i.test(name);

export function summarizeWeekly(values: string[][]): WeeklySummary | null {
  const [header = [], ...body] = values;
  const weekAt = header.findIndex((name) => name.trim().toLowerCase() === "week of");
  if (weekAt < 0) throw new Error('The sheet needs a "Week Of" column.');

  const rows = body
    .map((row) => header.map((_, i) => (row[i] ?? "").trim()))
    .filter((row) => !Number.isNaN(Date.parse(row[weekAt])));
  if (!rows.length) return null;

  const weeks = [...new Set(rows.map((row) => Date.parse(row[weekAt])))].sort((a, b) => b - a);
  const inWeek = (time: number) => rows.filter((row) => Date.parse(row[weekAt]) === time);
  const latest = inWeek(weeks[0]);
  const before = weeks.length > 1 ? inWeek(weeks[1]) : null;

  const numeric = header
    .map((_, i) => i)
    .filter((i) => {
      const filled = rows.map((row) => row[i]).filter(Boolean);
      return i !== weekAt && !isNotes(header[i]) && filled.length > 0 && filled.every((c) => !Number.isNaN(toNumber(c)));
    });
  const sum = (set: string[][], i: number) => set.reduce((total, row) => total + toNumber(row[i]), 0);

  const shown = header.map((_, i) => i).filter((i) => i !== weekAt && rows.some((row) => row[i]));

  return {
    week: latest[0][weekAt],
    totals: numeric.map((i) => ({
      label: header[i],
      value: sum(latest, i),
      previous: before ? sum(before, i) : null,
    })),
    columns: shown.map((i) => header[i]),
    rows: latest.map((row) => shown.map((i) => row[i])),
  };
}
