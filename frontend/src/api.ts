import {
  AlertItem,
  AnalyticsOverview,
  AuthUser,
  LatestReport,
  LoginResponse,
  MapLocation,
  SummaryMetrics,
  SystemSnapshot,
  TimeSeriesPoint
} from "./types";

const TOKEN_STORAGE_KEY = "pearlmetrics_admin_token";
const API_BASES = ["http://127.0.0.1:8080", "http://localhost:8080"] as const;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let lastError: unknown;

  for (const base of API_BASES) {
    const url = `${base}${path}`;

    try {
      const response = await fetch(url, init);

      if (!response.ok) {
        let detail = "";
        try {
          const payload = (await response.json()) as { message?: string; error?: string };
          detail = payload.message ?? payload.error ?? "";
        } catch {
          detail = "";
        }
        const message = detail
          ? `Request failed: ${response.status} - ${detail}`
          : `Request failed: ${response.status}`;

        throw new Error(message);
      }

      return response.json() as Promise<T>;
    } catch (error) {
      lastError = error;
      const isNetworkError = error instanceof TypeError;
      if (!isNetworkError) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}

export function fetchSummary() {
  return request<SummaryMetrics>("/api/v1/metrics/summary");
}

export function fetchTimeSeries(days = 30) {
  return request<TimeSeriesPoint[]>(`/api/v1/metrics/timeseries?days=${days}`);
}

export function fetchLatestReport() {
  return request<LatestReport>("/api/v1/metrics/reports/latest");
}

export function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

function authHeaders() {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function login(identifier: string, password: string) {
  const normalized = identifier.trim();
  const email = normalized.includes("@") ? normalized : undefined;

  return request<LoginResponse>("/api/v1/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ identifier: normalized, email, password })
  });
}

export function fetchMe() {
  return request<AuthUser>("/api/v1/auth/me", {
    headers: authHeaders()
  });
}

export function logout() {
  return request<{ ok: boolean }>("/api/v1/auth/logout", {
    method: "POST",
    headers: authHeaders()
  });
}

export function fetchAnalyticsOverview() {
  return request<AnalyticsOverview>("/api/v1/admin/analytics/overview", {
    headers: authHeaders()
  });
}

export function fetchAlerts() {
  return request<AlertItem[]>("/api/v1/admin/alerts", {
    headers: authHeaders()
  });
}

export function updateAlertStatus(id: number, status: AlertItem["status"]) {
  return request<AlertItem>(`/api/v1/admin/alerts/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders()
    },
    body: JSON.stringify({ status })
  });
}

export function fetchMapLocations() {
  return request<MapLocation[]>("/api/v1/admin/map/locations", {
    headers: authHeaders()
  });
}

export function fetchSystemSnapshot() {
  return request<SystemSnapshot>("/api/v1/admin/system/snapshot", {
    headers: authHeaders()
  });
}
