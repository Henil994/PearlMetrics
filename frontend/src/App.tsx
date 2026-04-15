import { FormEvent, useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import {
  clearToken,
  fetchAlerts,
  fetchAnalyticsOverview,
  fetchMapLocations,
  fetchMe,
  fetchSystemSnapshot,
  getToken,
  login,
  logout,
  setToken,
  updateAlertStatus
} from "./api";
import { AlertItem, AnalyticsOverview, AuthUser, MapLocation, SystemSnapshot } from "./types";

type Page = "dashboard" | "daily" | "map" | "analytics" | "alerts";

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [snapshot, setSnapshot] = useState<SystemSnapshot | null>(null);
  const [page, setPage] = useState<Page>("dashboard");
  const [identifier, setIdentifier] = useState("admin@pearlmetrics.local");
  const [password, setPassword] = useState("Admin@123");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function bootstrap() {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const me = await fetchMe();
        setUser(me);
        await refreshProtectedData();
      } catch (err) {
        clearToken();
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }

    void bootstrap();
  }, []);

  const maxValue = useMemo(() => {
    const points = overview?.timeseries ?? [];
    return points.reduce((max, point) => Math.max(max, point.value), 1);
  }, [overview]);

  const mapCenter = useMemo<[number, number]>(() => {
    if (locations.length === 0) {
      return [16.2, 80.4];
    }
    const lat = locations.reduce((sum, item) => sum + item.latitude, 0) / locations.length;
    const lng = locations.reduce((sum, item) => sum + item.longitude, 0) / locations.length;
    return [lat, lng];
  }, [locations]);

  const statCards = useMemo(() => {
    if (!overview) {
      return [];
    }

    const latest = overview.timeseries[overview.timeseries.length - 1]?.value ?? 0;

    return [
      { label: "Biomass", value: latest.toLocaleString(), unit: "kg", tone: "cyan" },
      { label: "Oxygen", value: (latest / 12).toFixed(2), unit: "mg/L", tone: "teal" },
      { label: "Temperature", value: `${(24 + (latest % 6)).toFixed(0)} C`, unit: "stable", tone: "amber" },
      { label: "pH Level", value: (7.8 + (latest % 10) / 40).toFixed(2), unit: "avg", tone: "blue" }
    ];
  }, [overview]);

  const dailyAverage = useMemo(() => {
    if (!overview || overview.timeseries.length === 0) {
      return 0;
    }

    const sum = overview.timeseries.reduce((acc, point) => acc + point.value, 0);
    return Math.round(sum / overview.timeseries.length);
  }, [overview]);

  const dailyChartData = useMemo(
    () => [
      { time: "8AM", biomass: 9600 },
      { time: "9AM", biomass: 11200 },
      { time: "10AM", biomass: 12300 },
      { time: "11AM", biomass: 13600 },
      { time: "12PM", biomass: 14500 }
    ],
    []
  );

  const dailyChart = useMemo(() => {
    const width = 880;
    const height = 250;
    const padX = 30;
    const padY = 18;
    const min = Math.min(...dailyChartData.map((d) => d.biomass));
    const max = Math.max(...dailyChartData.map((d) => d.biomass));
    const range = Math.max(max - min, 1);

    const points = dailyChartData.map((point, index) => {
      const x = padX + (index / (dailyChartData.length - 1)) * (width - padX * 2);
      const y = height - padY - ((point.biomass - min) / range) * (height - padY * 2);
      return { ...point, x, y };
    });

    const path = points
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
      .join(" ");

    return { width, height, points, path, min, max };
  }, [dailyChartData]);

  async function refreshProtectedData() {
    const [overviewData, alertsData, locationsData, snapshotData] = await Promise.all([
      fetchAnalyticsOverview(),
      fetchAlerts(),
      fetchMapLocations(),
      fetchSystemSnapshot()
    ]);
    setOverview(overviewData);
    setAlerts(alertsData);
    setLocations(locationsData);
    setSnapshot(snapshotData);
  }

  async function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const session = await login(identifier, password);
      setToken(session.token);
      setUser(session.user);
      await refreshProtectedData();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(message.includes("401") ? "Invalid login details" : message);
      clearToken();
      setUser(null);
    } finally {
      setSubmitting(false);
      setLoading(false);
    }
  }

  async function onLogout() {
    try {
      await logout();
    } catch (_err) {
      // Ignore logout failures and clear local session anyway.
    }

    clearToken();
    setUser(null);
    setOverview(null);
    setAlerts([]);
    setLocations([]);
    setSnapshot(null);
    setPage("dashboard");
  }

  async function onAlertStatusChange(id: number, status: AlertItem["status"]) {
    if (user?.role !== "admin") {
      setError("Client account has read-only access for alerts");
      return;
    }

    try {
      const updated = await updateAlertStatus(id, status);
      setAlerts((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update alert status");
    }
  }

  function getRiskColor(level: MapLocation["riskLevel"]) {
    if (level === "High") {
      return "#ff5f78";
    }
    if (level === "Medium") {
      return "#ffbe66";
    }
    return "#58f0a3";
  }

  if (loading) {
    return <div className="screen">Loading PearlMetrics Dashboard...</div>;
  }

  if (!user) {
    return (
      <main className="auth-layout">
        <section className="auth-backdrop" />
        <section className="auth-card premium">
          <div className="auth-head">
            <h1>Shrimp AI Control Center</h1>
            <p>Sign in with Admin ID or Client ID credentials.</p>
          </div>

          <form onSubmit={onLogin} className="auth-form premium">
            <label>
              Work Email or ID
              <input
                type="text"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="admin@pearlmetrics.local or ADM-1001"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </label>
            <button type="submit" disabled={submitting} className="cta">
              {submitting ? "Authenticating..." : "Enter Control Room"}
            </button>
          </form>

          <div className="auth-foot auth-foot-grid">
            <span>Admin ID: ADM-1001</span>
            <span>Client ID: CLT-1001</span>
            <span>Admin Email: admin@pearlmetrics.local</span>
            <span>Client Email: client@pearlmetrics.local</span>
          </div>

          {error ? <p className="error-text">{error}</p> : null}
        </section>
      </main>
    );
  }

  return (
    <main className="neon-app">
      <aside className="sidebar">
        <div className="brand">Shrimp AI</div>
        <div className="subtitle">Premium Operations Suite</div>

        <nav>
          <button className={page === "dashboard" ? "active" : ""} onClick={() => setPage("dashboard")}>
            Dashboard
          </button>
          <button className={page === "daily" ? "active" : ""} onClick={() => setPage("daily")}>
            Daily Data
          </button>
          <button className={page === "map" ? "active" : ""} onClick={() => setPage("map")}>
            Map
          </button>
          <button className={page === "analytics" ? "active" : ""} onClick={() => setPage("analytics")}>
            Analytics
          </button>
          <button className={page === "alerts" ? "active" : ""} onClick={() => setPage("alerts")}>
            Alerts
          </button>
        </nav>

        <div className="meta-block">
          <p>User ID: {user.userId}</p>
          <p>Role: {user.role}</p>
          <p>DB: {snapshot?.database ?? "-"}</p>
          <p>Uptime: {snapshot ? `${Math.floor(snapshot.uptimeSeconds / 60)}m` : "-"}</p>
        </div>

        <button className="logout-btn" onClick={() => void onLogout()}>
          Logout
        </button>
      </aside>

      <section className="main-panel">
        <header className="main-head">
          <h1>
            {page === "map"
              ? "Real Location Monitoring"
              : page === "daily"
                ? "Daily Shrimp Dashboard"
              : page === "alerts"
                ? "Alert Command"
                : page === "analytics"
                  ? "Growth Analytics"
                  : "Smart Aquaculture Dashboard"}
          </h1>
          <p>{user.email}</p>
        </header>

        {error ? <p className="error-text">{error}</p> : null}

        {page === "daily" ? (
          <section className="daily-page">
            <section className="daily-metric-grid">
              <article className="daily-metric gold">
                <h3>Model Sampling Time</h3>
                <p>11:00 AM</p>
                <small>Latest sample sync</small>
              </article>
              <article className="daily-metric teal">
                <h3>Biomass</h3>
                <p>13,600 kg</p>
                <small>13.6 t</small>
              </article>
              <article className="daily-metric green">
                <h3>DO</h3>
                <p>5.51 mg/L</p>
                <small>stable</small>
              </article>
              <article className="daily-metric warm">
                <h3>Temperature</h3>
                <p>29 C</p>
                <small>29 C</small>
              </article>
              <article className="daily-metric blue">
                <h3>Feed Ratio</h3>
                <p>1.2%</p>
                <small>22.3 ppt</small>
              </article>
            </section>

            <section className="glass-panel daily-chart-panel">
              <h2>Biomass Trend</h2>
              <svg viewBox={`0 0 ${dailyChart.width} ${dailyChart.height}`} className="daily-chart-svg">
                <defs>
                  <linearGradient id="dailyLine" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#52d5ff" />
                    <stop offset="60%" stopColor="#78f7ce" />
                    <stop offset="100%" stopColor="#7ecbff" />
                  </linearGradient>
                </defs>
                <path d={dailyChart.path} fill="none" stroke="url(#dailyLine)" strokeWidth="4" />
                {dailyChart.points.map((point, index) => (
                  <circle
                    key={point.time}
                    cx={point.x}
                    cy={point.y}
                    r={index === 3 ? 7 : 4}
                    fill={index === 3 ? "#a6fff0" : "#66dfff"}
                  />
                ))}
                <line
                  x1={dailyChart.points[3].x}
                  y1={28}
                  x2={dailyChart.points[3].x}
                  y2={dailyChart.height - 24}
                  stroke="#9cefe4"
                  strokeDasharray="6 6"
                  opacity="0.6"
                />
              </svg>
              <div className="daily-axis">
                {dailyChartData.map((point) => (
                  <span key={point.time}>{point.time}</span>
                ))}
              </div>
              <div className="daily-tooltip">
                <strong>11:00 AM</strong>
                <p>Biomass: 13,600 kg</p>
              </div>
            </section>

            <section className="daily-footer-grid">
              <article className="daily-footer-card">
                <h3>Total Feed</h3>
                <p>16 kg</p>
              </article>
              <article className="daily-footer-card">
                <h3>pH Level</h3>
                <p>8.3</p>
              </article>
              <article className="daily-footer-card">
                <h3>Feeding Efficiency</h3>
                <p>94%</p>
              </article>
              <article className="daily-footer-card">
                <h3>Pond Activity</h3>
                <p>Normal</p>
              </article>
            </section>
          </section>
        ) : null}

        {(page === "dashboard" || page === "analytics") && overview ? (
          <>
            <section className="kpi-grid">
              {statCards.map((card) => (
                <article key={card.label} className={`kpi-card ${card.tone}`}>
                  <h3>{card.label}</h3>
                  <p>{card.value}</p>
                  <small>{card.unit}</small>
                </article>
              ))}
            </section>

            {page === "dashboard" ? (
              <section className="content-grid enhanced-grid">
                <article className="glass-panel">
                  <h2>AI Insights</h2>
                  <p>Harvest Window: 12 Days</p>
                  <p>Yield Projection: 14.2 Tons</p>
                  <p>Current Risk: {overview.summary.riskLevel}</p>
                  <p>Active Alerts: {overview.summary.activeAlerts}</p>
                </article>

                <article className="glass-panel">
                  <h2>System Status</h2>
                  <p>Sensors: Online</p>
                  <p>AI Engine: Online</p>
                  <p>Backend API: Online</p>
                  <p>Version: {snapshot?.version ?? "-"}</p>
                  <p>Server Time: {snapshot ? new Date(snapshot.serverTime).toLocaleTimeString() : "-"}</p>
                </article>

                <article className="glass-panel">
                  <h2>Daily Snapshot</h2>
                  <p>Average Index: {dailyAverage}</p>
                  <p>Efficiency: {overview.summary.efficiency}%</p>
                  <p>Report: {overview.report.status}</p>
                </article>
              </section>
            ) : null}

            <section className="glass-panel">
              <h2>{page === "analytics" ? "Growth Analytics" : "Performance Trend"}</h2>
              <div className="chart">
                {overview.timeseries.map((point) => (
                  <div key={point.date} className="bar-wrap" title={`${point.date}: ${point.value}`}>
                    <div className="bar" style={{ height: `${Math.max((point.value / maxValue) * 100, 8)}%` }} />
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        {page === "map" ? (
          <section className="glass-panel">
            <h2>Real Location Map (OpenStreetMap)</h2>
            <div className="map-wrap">
              <MapContainer center={mapCenter} zoom={7} scrollWheelZoom className="real-map">
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {locations.map((location) => (
                  <CircleMarker
                    key={location.id}
                    center={[location.latitude, location.longitude]}
                    radius={10}
                    pathOptions={{
                      color: getRiskColor(location.riskLevel),
                      fillColor: getRiskColor(location.riskLevel),
                      fillOpacity: 0.55
                    }}
                  >
                    <Popup>
                      <strong>{location.siteName}</strong>
                      <br />
                      Risk: {location.riskLevel}
                      <br />
                      Active Alerts: {location.activeAlerts}
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>

              <div className="map-stat">
                <p>Sites: {locations.length}</p>
                <p>Temp: 28 C</p>
                <p>Oxygen: 5.9</p>
                <p>Density: High</p>
              </div>
            </div>
          </section>
        ) : null}

        {page === "alerts" ? (
          <section className="glass-panel">
            <h2>Alert Feed</h2>
            <div className="alert-list">
              {alerts.map((alert) => (
                <article key={alert.id} className={`alert-row ${alert.severity.toLowerCase()}`}>
                  <div>
                    <strong>{alert.title}</strong>
                    <p>
                      {alert.site} | {new Date(alert.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <select
                    value={alert.status}
                    disabled={user.role !== "admin"}
                    onChange={(event) =>
                      void onAlertStatusChange(alert.id, event.target.value as AlertItem["status"])
                    }
                  >
                    <option value="open">open</option>
                    <option value="acknowledged">acknowledged</option>
                    <option value="resolved">resolved</option>
                  </select>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}

export default App;
