import { generateTimeSeries, latestReport, summaryMetrics } from "../data/mock-data.js";

export function getSummary() {
  return summaryMetrics;
}

export function getTimeSeries(days: number) {
  return generateTimeSeries(days);
}

export function getLatestReport() {
  return latestReport;
}

