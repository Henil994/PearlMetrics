import { latestReport } from "../data/mock-data.js";
import { dbQuery, isDatabaseEnabled } from "../db/client.js";
import { generateTimeSeries, summaryMetrics } from "../data/mock-data.js";
import {
  AlertItem,
  AlertStatus,
  AnalyticsOverview,
  MapLocation,
  SystemSnapshot
} from "../types/admin.js";

let dbHealthy = false;

const fallbackAlerts: AlertItem[] = [
  {
    id: 1,
    title: "Water salinity exceeded threshold",
    severity: "High",
    status: "open",
    site: "Pond A-12",
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    title: "Feed delivery delayed",
    severity: "Medium",
    status: "acknowledged",
    site: "Pond C-05",
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 3,
    title: "Sensor battery low",
    severity: "Low",
    status: "open",
    site: "Pond D-03",
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
  }
];

const locations: MapLocation[] = [
  {
    id: 1,
    siteName: "Pond A-12",
    latitude: 16.5062,
    longitude: 80.648,
    riskLevel: "High",
    activeAlerts: 2
  },
  {
    id: 2,
    siteName: "Pond C-05",
    latitude: 13.0827,
    longitude: 80.2707,
    riskLevel: "Medium",
    activeAlerts: 1
  },
  {
    id: 3,
    siteName: "Pond D-03",
    latitude: 17.385,
    longitude: 78.4867,
    riskLevel: "Low",
    activeAlerts: 0
  }
];

type DbAlertRow = {
  id: number;
  title: string;
  severity: "Low" | "Medium" | "High";
  status: AlertStatus;
  site: string;
  created_at: Date;
};

export async function initializeAlertsStore() {
  if (!isDatabaseEnabled) {
    dbHealthy = false;
    return;
  }

  try {
    await dbQuery(`
      CREATE TABLE IF NOT EXISTS alerts (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        severity TEXT NOT NULL CHECK (severity IN ('Low', 'Medium', 'High')),
        status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'resolved')),
        site TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const countResult = await dbQuery<{ count: string }>("SELECT COUNT(*)::TEXT AS count FROM alerts");
    const count = Number.parseInt(countResult.rows[0]?.count ?? "0", 10);

    if (count === 0) {
      for (const alert of fallbackAlerts) {
        await dbQuery(
          `
            INSERT INTO alerts (title, severity, status, site, created_at)
            VALUES ($1, $2, $3, $4, $5);
          `,
          [alert.title, alert.severity, alert.status, alert.site, alert.createdAt]
        );
      }
    }

    dbHealthy = true;
  } catch {
    dbHealthy = false;
    throw new Error("Database unavailable for alerts store");
  }
}

export async function getAlerts(): Promise<AlertItem[]> {
  if (!isDatabaseEnabled || !dbHealthy) {
    return fallbackAlerts;
  }

  try {
    const result = await dbQuery<DbAlertRow>(
      `
        SELECT id, title, severity, status, site, created_at
        FROM alerts
        ORDER BY created_at DESC;
      `
    );

    return result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      severity: row.severity,
      status: row.status,
      site: row.site,
      createdAt: row.created_at.toISOString()
    }));
  } catch {
    dbHealthy = false;
    return fallbackAlerts;
  }
}

export async function updateAlertStatus(id: number, status: AlertStatus): Promise<AlertItem | null> {
  if (!isDatabaseEnabled || !dbHealthy) {
    const target = fallbackAlerts.find((alert) => alert.id === id);
    if (!target) {
      return null;
    }
    target.status = status;
    return target;
  }

  try {
    const updateResult = await dbQuery<DbAlertRow>(
      `
        UPDATE alerts
        SET status = $1
        WHERE id = $2
        RETURNING id, title, severity, status, site, created_at;
      `,
      [status, id]
    );

    const row = updateResult.rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      title: row.title,
      severity: row.severity,
      status: row.status,
      site: row.site,
      createdAt: row.created_at.toISOString()
    };
  } catch {
    dbHealthy = false;
    const target = fallbackAlerts.find((alert) => alert.id === id);
    if (!target) {
      return null;
    }
    target.status = status;
    return target;
  }
}

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const alerts = await getAlerts();
  const activeAlerts = alerts.filter((alert) => alert.status !== "resolved").length;

  return {
    summary: {
      productionIndex: summaryMetrics.qualityScore,
      efficiency: Math.min(summaryMetrics.qualityScore + 6, 99),
      riskLevel: summaryMetrics.riskLevel,
      activeAlerts
    },
    timeseries: generateTimeSeries(30),
    report: {
      title: latestReport.title,
      generatedAt: latestReport.generatedAt,
      status: latestReport.status
    }
  };
}

export function getMapLocations(): MapLocation[] {
  return locations;
}

export function getSystemSnapshot(): SystemSnapshot {
  return {
    uptimeSeconds: Math.floor(process.uptime()),
    database: isDatabaseEnabled && dbHealthy ? "connected" : "mock",
    version: "1.1.0",
    serverTime: new Date().toISOString()
  };
}
