import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { GraftConfig: AuthGraftConfig, AuthService } = require("@graft/auth-service");
const { GraftConfig: CatalogGraftConfig, CatalogService } = require("@graft/catalog-service");
const {
  GraftConfig: OrdersGraftConfig,
  OrdersService,
  AnalyticsService
} = require("@graft/orders-service");

describe("GraftPulse Multi-Service Architecture (PS21)", () => {
  beforeEach(async () => {
    AuthGraftConfig.host = "inmemory";
    CatalogGraftConfig.host = "inmemory";
    OrdersGraftConfig.host = "inmemory";
    await AuthService.resetForTests();
    await CatalogService.resetForTests();
    await OrdersService.resetForTests();
  });

  it("authenticates users and verifies sessions via AuthService", async () => {
    const loginRes = await AuthService.login("alex@graftpulse.dev", "graftpulse123");
    assert.ok(loginRes.token.startsWith("gp_"));
    assert.equal(loginRes.user.role, "customer");

    const verified = await AuthService.verifySession(loginRes.token);
    assert.equal(verified.valid, true);
    assert.equal(verified.user.email, "alex@graftpulse.dev");

    await AuthService.logout(loginRes.token);
    const afterLogout = await AuthService.verifySession(loginRes.token);
    assert.equal(afterLogout.valid, false);
  });

  it("registers a new user and prevents duplicate emails", async () => {
    const reg = await AuthService.register("Samira Patel", "samira@graftpulse.dev", "secret99");
    assert.equal(reg.user.name, "Samira Patel");
    assert.equal(reg.user.role, "customer");

    await assert.rejects(
      () => AuthService.register("Samira Clone", "samira@graftpulse.dev", "secret99"),
      /already exists/
    );
  });

  it("executes BE-BE order placement: AuthService.verifySession + CatalogService.reserveStock", async () => {
    const traces = [];
    const unsubAuth = AuthGraftConfig.onTrace((t) => traces.push(t));
    const unsubCat = CatalogGraftConfig.onTrace((t) => traces.push(t));

    const session = await AuthService.login("alex@graftpulse.dev", "graftpulse123");
    const beforeProduct = await CatalogService.getProduct("GP-EDGE-01");

    const order = await OrdersService.placeOrder(
      session.token,
      [{ sku: "GP-EDGE-01", quantity: 2 }],
      "Austin Rack 9"
    );

    unsubAuth();
    unsubCat();

    assert.equal(order.status, "PENDING");
    assert.equal(order.subtotal, 998);
    assert.equal(order.tax, 79.84);
    assert.equal(order.total, 1077.84);
    assert.equal(order.customerEmail, "alex@graftpulse.dev");

    const afterProduct = await CatalogService.getProduct("GP-EDGE-01");
    assert.equal(afterProduct.stock, beforeProduct.stock - 2);

    // Verify BE-BE trace propagation with X-Caller-Service = orders-service
    const beBeAuthTrace = traces.find(
      (t) => t.caller === "orders-service" && t.target === "AuthService.verifySession"
    );
    const beBeCatalogTrace = traces.find(
      (t) => t.caller === "orders-service" && t.target === "CatalogService.reserveStock"
    );
    assert.ok(beBeAuthTrace, "Expected BE-BE trace from orders-service to AuthService");
    assert.ok(beBeCatalogTrace, "Expected BE-BE trace from orders-service to CatalogService");
  });

  it("restores reserved stock BE-BE when an order is cancelled", async () => {
    const session = await AuthService.login("alex@graftpulse.dev", "graftpulse123");
    const initial = await CatalogService.getProduct("GP-MESH-02");

    const order = await OrdersService.placeOrder(session.token, [
      { sku: "GP-MESH-02", quantity: 3 }
    ]);
    const duringOrder = await CatalogService.getProduct("GP-MESH-02");
    assert.equal(duringOrder.stock, initial.stock - 3);

    const cancelled = await OrdersService.updateOrderStatus(session.token, order.id, "CANCELLED");
    assert.equal(cancelled.status, "CANCELLED");

    const afterCancel = await CatalogService.getProduct("GP-MESH-02");
    assert.equal(afterCancel.stock, initial.stock);
  });

  it("enforces atomic stock reservation (no partial decrement on failure)", async () => {
    const session = await AuthService.login("alex@graftpulse.dev", "graftpulse123");
    const edgeBefore = await CatalogService.getProduct("GP-EDGE-01");

    await assert.rejects(
      () =>
        OrdersService.placeOrder(session.token, [
          { sku: "GP-EDGE-01", quantity: 2 },
          { sku: "GP-SEC-05", quantity: 999 }
        ]),
      /Insufficient stock/
    );

    const edgeAfter = await CatalogService.getProduct("GP-EDGE-01");
    assert.equal(edgeAfter.stock, edgeBefore.stock);
  });

  it("restricts fulfillment advancement to admin role", async () => {
    const customer = await AuthService.login("alex@graftpulse.dev", "graftpulse123");
    const admin = await AuthService.login("maya@graftpulse.dev", "graftpulse123");

    const order = await OrdersService.placeOrder(customer.token, [
      { sku: "GP-KVM-06", quantity: 1 }
    ]);

    await assert.rejects(
      () => OrdersService.updateOrderStatus(customer.token, order.id, "PAID"),
      /Only admin operators/
    );

    const paid = await OrdersService.updateOrderStatus(admin.token, order.id, "PAID");
    assert.equal(paid.status, "PAID");
  });

  it("aggregates cross-service metrics via AnalyticsService BE-BE calls", async () => {
    const summary = await AnalyticsService.getAnalyticsSummary();
    assert.equal(summary.kpis.totalOrders, 3);
    assert.equal(summary.kpis.totalSkus, 6);
    assert.ok(summary.kpis.totalRevenue > 0);
    assert.ok(summary.revenueByCategory.length > 0);
    assert.ok(summary.lowStockAlerts.some((p) => p.sku === "GP-SEC-05"));
  });

  it("propagates GraftConfig headers via invokeWithHeaders", async () => {
    await AuthGraftConfig.invokeWithHeaders({ "X-Custom-Audit": "audit-42" }, async () => {
      assert.equal(AuthGraftConfig.getHeaders()["X-Custom-Audit"], "audit-42");
    });
    assert.equal(AuthGraftConfig.getHeaders()["X-Custom-Audit"], undefined);
  });
});
