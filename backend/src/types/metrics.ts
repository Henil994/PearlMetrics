export type SummaryMetrics = {
  projectName: string;
  dataPoints: number;
  lastUpdated: string;
  qualityScore: number;
  riskLevel: "Low" | "Medium" | "High";
};

export type TimeSeriesPoint = {
  date: string;
  value: number;
};

