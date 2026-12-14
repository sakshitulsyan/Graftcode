import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { GraftConfig: AuthGraftConfig, AuthService } = require("@graft/auth-service");
const { GraftConfig: CatalogGraftConfig } = require("@graft/catalog-service");
const {
  GraftConfig: OrdersGraftConfig,
  OrdersService,
  AnalyticsService
} = require("@graft/orders-service");

const traceLog = [];
AuthGraftConfig.onTrace((t) => traceLog.push(t));
CatalogGraftConfig.onTrace((t) => traceLog.push(t));
OrdersGraftConfig.onTrace((t) => traceLog.push(t));

async function main() {
  console.log("=== GraftPulse End-to-End FE-BE & BE-BE Verification ===\n");

  const session = await AuthService.login("alex@graftpulse.dev", "graftpulse123");
  console.log(`1. Logged in as ${session.user.name} (${session.user.role})`);

  const order = await OrdersService.placeOrder(
    session.token,
    [
      { sku: "GP-EDGE-01", quantity: 1 },
      { sku: "GP-OBS-04", quantity: 2 }
    ],
    "Verification Rack 1"
  );
  console.log(`2. Placed order ${order.id} · Total $${order.total} · Correlation ${order.correlationId}`);

  const summary = await AnalyticsService.getAnalyticsSummary();
  console.log(
    `3. Analytics BE-BE KPIs: Active Revenue=$${summary.kpis.totalRevenue}, Active Orders=${summary.kpis.activeOrders}, LowStock=${summary.kpis.lowStockCount}`
  );

  console.log("\n=== Captured Graft RPC Call Trace ===");
  for (const t of traceLog) {
    const boundary = t.caller === "frontend-web" ? "FE -> BE" : "BE -> BE";
    console.log(
      `[${boundary}] ${t.caller} -> ${t.target}() | host=${t.host} | corr=${t.correlationId || "-"} | ${t.durationMs}ms`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
