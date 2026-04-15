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

export type LatestReport = {
  title: string;
  generatedAt: string;
  status: string;
  notes: string;
};

export type AuthUser = {
  userId: string;
  email: string;
  role: "admin" | "client";
  permissions: string[];
};

export type LoginResponse = {
  token: string;
  user: AuthUser;
  expiresAt: string;
};

export type AlertItem = {
  id: number;
  title: string;
  severity: "Low" | "Medium" | "High";
  status: "open" | "acknowledged" | "resolved";
  site: string;
  createdAt: string;
};

export type MapLocation = {
  id: number;
  siteName: string;
  latitude: number;
  longitude: number;
  riskLevel: "Low" | "Medium" | "High";
  activeAlerts: number;
};

export type AnalyticsOverview = {
  summary: {
    productionIndex: number;
    efficiency: number;
    riskLevel: "Low" | "Medium" | "High";
    activeAlerts: number;
  };
  timeseries: TimeSeriesPoint[];
  report: {
    title: string;
    generatedAt: string;
    status: string;
  };
};

export type SystemSnapshot = {
  uptimeSeconds: number;
  database: "connected" | "mock";
  version: string;
  serverTime: string;
};
