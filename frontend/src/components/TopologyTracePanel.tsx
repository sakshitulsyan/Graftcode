import { Activity, ArrowRightLeft, Cpu, Trash2 } from "lucide-react";
import type { GraftTraceEntry } from "@graft/auth-service";
import type { GatewayEndpointConfig } from "../graft/config";

interface TopologyTracePanelProps {
  endpointConfig: GatewayEndpointConfig;
  traces: GraftTraceEntry[];
  onClearTraces: () => void;
}

export function TopologyTracePanel({
  endpointConfig,
  traces,
  onClearTraces
}: TopologyTracePanelProps) {
  return (
    <div>
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Cpu size={17} />
            GraftPulse Mesh Topology (FE-BE &amp; BE-BE)
          </span>
          <span
            className={`pill ${
              endpointConfig.mode === "gateway" ? "pill-cyan" : "pill-green"
            }`}
          >
            Mode: {endpointConfig.mode.toUpperCase()}
          </span>
        </div>

        <div className="mesh-diagram">
          <div className="mesh-node">
            <div className="pill pill-indigo" style={{ marginBottom: 8 }}>
              Frontend (React + TS)
            </div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>GraftPulse UI</div>
            <div className="muted" style={{ fontSize: "0.78rem", marginTop: 4 }}>
              Zero <code>fetch()</code> / <code>axios</code>. Calls Graft static classes directly
              via <code>GraftConfig</code>.
            </div>
          </div>

          <div className="mesh-services">
            <div className="mesh-node">
              <div className="pill pill-green" style={{ marginBottom: 6 }}>
                Microservice 1
              </div>
              <div style={{ fontWeight: 700 }}>AuthService</div>
              <div className="mono muted" style={{ marginTop: 4 }}>
                host: {endpointConfig.authHost}
              </div>
              <div className="muted" style={{ fontSize: "0.75rem", marginTop: 6 }}>
                FE-BE: login, register, logout
                <br />
                BE-BE: verifySession, listUsers
              </div>
            </div>

            <div className="mesh-node">
              <div className="pill pill-cyan" style={{ marginBottom: 6 }}>
                Microservice 2
              </div>
              <div style={{ fontWeight: 700 }}>CatalogService</div>
              <div className="mono muted" style={{ marginTop: 4 }}>
                host: {endpointConfig.catalogHost}
              </div>
              <div className="muted" style={{ fontSize: "0.75rem", marginTop: 6 }}>
                FE-BE: listProducts, restockProduct
                <br />
                BE-BE: reserveStock, releaseStock
              </div>
            </div>

            <div className="mesh-node">
              <div className="pill pill-amber" style={{ marginBottom: 6 }}>
                Microservice 3 (Orchestrator)
              </div>
              <div style={{ fontWeight: 700 }}>Orders &amp; Analytics</div>
              <div className="mono muted" style={{ marginTop: 4 }}>
                host: {endpointConfig.ordersHost}
              </div>
              <div className="muted" style={{ fontSize: "0.75rem", marginTop: 6 }}>
                FE-BE: placeOrder, listOrders, summary
                <br />
                BE-BE → AuthService &amp; CatalogService
              </div>
            </div>
          </div>
        </div>

        <div className="card-title" style={{ marginTop: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Activity size={17} />
            Live Graft RPC Invocation Trace ({traces.length})
          </span>
          <button type="button" className="btn btn-sm" onClick={onClearTraces}>
            <Trash2 size={13} />
            Clear Trace Log
          </button>
        </div>

        {traces.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Interact with the Storefront, Orders, or Analytics tabs to observe FE-BE and BE-BE
            method calls.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Boundary</th>
                  <th>Caller → Target Method</th>
                  <th>GraftConfig.host</th>
                  <th>Correlation ID</th>
                  <th>Latency</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {traces.map((entry) => {
                  const isBeBe = entry.caller !== "frontend-web";
                  return (
                    <tr key={entry.id}>
                      <td>
                        <span className={`pill ${isBeBe ? "pill-amber" : "pill-cyan"}`}>
                          <ArrowRightLeft size={12} />
                          {isBeBe ? "BE → BE" : "FE → BE"}
                        </span>
                      </td>
                      <td>
                        <span className="mono">{entry.caller}</span> →{" "}
                        <strong className="mono">{entry.target}()</strong>
                      </td>
                      <td className="mono muted">{entry.host}</td>
                      <td className="mono muted">{entry.correlationId || "—"}</td>
                      <td className="mono">{entry.durationMs} ms</td>
                      <td>
                        <span
                          className={`pill ${
                            entry.status === "ok" ? "pill-green" : "pill-rose"
                          }`}
                        >
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
