import { SummaryMetrics, TimeSeriesPoint } from "../types/metrics.js";

const now = new Date();

export const summaryMetrics: SummaryMetrics = {
  projectName: "PearlMetrics",
  dataPoints: 1248,
  lastUpdated: now.toISOString(),
  qualityScore: 87,
  riskLevel: "Low"
};

export function generateTimeSeries(days = 30): TimeSeriesPoint[] {
  const result: TimeSeriesPoint[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const seasonalWave = Math.sin((days - i) / 4) * 8;
    const base = 70;
    const value = Math.round(base + seasonalWave + Math.random() * 6);

    result.push({
      date: date.toISOString().split("T")[0],
      value
    });
  }

  return result;
}

export const latestReport = {
  title: "Final Report (No Shrimp Nature)",
  generatedAt: now.toISOString(),
  status: "ready",
  notes: "Connect this endpoint to your real report pipeline."
};

