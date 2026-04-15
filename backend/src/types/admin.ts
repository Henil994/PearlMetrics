export type AlertSeverity = "Low" | "Medium" | "High";
export type AlertStatus = "open" | "acknowledged" | "resolved";

export type AlertItem = {
  id: number;
  title: string;
  severity: AlertSeverity;
  status: AlertStatus;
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
  timeseries: Array<{ date: string; value: number }>;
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

export type AuthUser = {
  userId: string;
  email: string;
  role: "admin" | "client";
  permissions: string[];
};
