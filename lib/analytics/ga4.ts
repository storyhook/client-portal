import "server-only";
import { googleApi, NotConfigured } from "./google";

type Report = {
  rows?: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }[];
};

export type Ranked = { label: string; value: number }[];

const METRICS = ["activeUsers", "sessions", "screenPageViews", "keyEvents"];
const LABELS = ["Users", "Sessions", "Page views", "Key events"];

export async function getGa4() {
  const property = process.env.GA4_PROPERTY_ID;
  if (!property) throw new NotConfigured("GA4_PROPERTY_ID");

  const current = { startDate: "28daysAgo", endDate: "yesterday" };
  const previous = { startDate: "56daysAgo", endDate: "29daysAgo" };
  const top = (dimension: string, metric: string) => ({
    dateRanges: [current],
    dimensions: [{ name: dimension }],
    metrics: [{ name: metric }],
    orderBys: [{ metric: { metricName: metric }, desc: true }],
    limit: 8,
  });
  const totals = (range: typeof current) => ({
    dateRanges: [range],
    metrics: METRICS.map((name) => ({ name })),
  });

  const { reports } = await googleApi<{ reports: Report[] }>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(property)}:batchRunReports`,
    {
      requests: [
        totals(current),
        totals(previous),
        {
          dateRanges: [current],
          dimensions: [{ name: "date" }],
          metrics: [{ name: "sessions" }],
          orderBys: [{ dimension: { dimensionName: "date" } }],
          keepEmptyRows: true,
        },
        top("sessionDefaultChannelGroup", "sessions"),
        top("pagePath", "screenPageViews"),
      ],
    },
  );

  const total = (report: Report, i: number) => Number(report.rows?.[0]?.metricValues[i].value ?? 0);
  const ranked = (report: Report): Ranked =>
    (report.rows ?? []).map((row) => ({
      label: row.dimensionValues![0].value,
      value: Number(row.metricValues[0].value),
    }));

  return {
    totals: LABELS.map((label, i) => ({
      label,
      value: total(reports[0], i),
      previous: total(reports[1], i),
    })),
    daily: ranked(reports[2]).map((d) => ({
      // "20261203" → "12/3"
      label: `${Number(d.label.slice(4, 6))}/${Number(d.label.slice(6))}`,
      value: d.value,
    })),
    channels: ranked(reports[3]),
    pages: ranked(reports[4]),
  };
}
