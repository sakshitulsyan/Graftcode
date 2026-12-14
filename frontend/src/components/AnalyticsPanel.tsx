import { AlertTriangle, BarChart3, RefreshCw } from "lucide-react";
import type { AnalyticsSummary } from "@graft/orders-service";

interface AnalyticsPanelProps {
  summary: AnalyticsSummary | null;
  onRefresh: () => void;
}

export function AnalyticsPanel({ summary, onRefresh }: AnalyticsPanelProps) {
  if (!summary) {
    return (
      <div className="card">
        <p className="muted">Loading BE-BE analytics summary...</p>
      </div>
    );
  }

  const maxCategoryRevenue = Math.max(
    1,
    ...summary.revenueByCategory.map((row) => row.revenue)
  );

  return (
    <div>
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <BarChart3 size={17} />
            Cross-Service Intelligence
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="pill pill-indigo">AnalyticsService.getAnalyticsSummary()</span>
            <button type="button" className="btn btn-sm" onClick={onRefresh}>
              <RefreshCw size={13} />
              Recompute
            </button>
          </div>
        </div>

        <p className="muted" style={{ marginTop: 0, marginBottom: 16, fontSize: "0.82rem" }}>
          Computed on-demand via parallel <strong>BE-BE</strong> Graft calls from{" "}
          <code>AnalyticsService</code> → <code>CatalogService</code> + <code>AuthService</code>{" "}
          (trace <span className="mono">{summary.correlationId}</span>).
        </p>

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Active Revenue</div>
            <div className="kpi-value" style={{ color: "#6ee7b7" }}>
              ${summary.kpis.totalRevenue.toFixed(2)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Active / Total Orders</div>
            <div className="kpi-value">
              {summary.kpis.activeOrders} / {summary.kpis.totalOrders}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Avg Order Value</div>
            <div className="kpi-value" style={{ color: "#67e8f9" }}>
              ${summary.kpis.averageOrderValue.toFixed(2)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Catalog Stock Value</div>
            <div className="kpi-value">${summary.kpis.inventoryValue.toLocaleString()}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Registered Accounts</div>
            <div className="kpi-value">{summary.kpis.registeredUsers}</div>
          </div>
        </div>

        <div className="two-col">
          <div className="card" style={{ background: "var(--bg-card)" }}>
            <h4 style={{ marginTop: 0 }}>Revenue by Hardware Category</h4>
            {summary.revenueByCategory.length === 0 ? (
              <p className="muted">No active sales data.</p>
            ) : (
              summary.revenueByCategory.map((row) => (
                <div key={row.category} className="bar-row">
                  <span>{row.category}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.round((row.revenue / maxCategoryRevenue) * 100)}%`
                      }}
                    />
                  </div>
                  <span className="mono" style={{ textAlign: "right" }}>
                    ${row.revenue.toFixed(0)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="card" style={{ background: "var(--bg-card)" }}>
            <h4 style={{ marginTop: 0 }}>Top Performing SKUs</h4>
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Units</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {summary.topProducts.map((p) => (
                  <tr key={p.sku}>
                    <td className="mono">{p.sku}</td>
                    <td>{p.name}</td>
                    <td>{p.unitsSold}</td>
                    <td className="mono" style={{ color: "#6ee7b7" }}>
                      ${p.revenue.toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <AlertTriangle size={17} color="#f59e0b" />
            Low-Stock Alerts (BE-BE from CatalogService)
          </span>
          <span className="pill pill-amber">{summary.lowStockAlerts.length} flagged</span>
        </div>

        {summary.lowStockAlerts.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            All SKUs are above their replenishment thresholds.
          </p>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {summary.lowStockAlerts.map((item) => (
              <div
                key={item.sku}
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "var(--amber-soft)",
                  border: "1px solid rgba(245, 158, 11, 0.35)"
                }}
              >
                <div style={{ fontWeight: 700 }}>{item.name}</div>
                <div className="mono" style={{ fontSize: "0.78rem" }}>
                  {item.sku} · {item.stock} remaining (threshold {item.lowStockThreshold})
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
