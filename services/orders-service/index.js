/**
 * OrdersService & AnalyticsService — Independent Graftcode Microservice.
 *
 * Demonstrates Backend-to-Backend (BE-BE) communication via `@graft/auth-service`
 * and `@graft/catalog-service` with zero manual REST/GraphQL endpoints or DTO mappers.
 */
const {
  AuthService,
  CatalogService,
  callAuthWithTrace,
  callCatalogWithTrace
} = require("./graft-bridge");

const VALID_TRANSITIONS = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: []
};

function createSeedOrders() {
  return [
    {
      id: "ORD-1041",
      userId: "usr_cust_02",
      customerName: "Alex Rivera",
      customerEmail: "alex@graftpulse.dev",
      status: "DELIVERED",
      items: [
        {
          sku: "GP-EDGE-01",
          name: "Hypertube Edge Node X1",
          category: "Edge Compute",
          unitPrice: 499,
          quantity: 2,
          lineTotal: 998
        },
        {
          sku: "GP-OBS-04",
          name: "Telemetry Vision Collector",
          category: "Observability",
          unitPrice: 189,
          quantity: 1,
          lineTotal: 189
        }
      ],
      subtotal: 1187,
      tax: 94.96,
      total: 1281.96,
      shippingNote: "Rack 4B — Austin Edge Lab",
      correlationId: "corr_seed_1041",
      createdAt: "2026-12-10T10:20:00.000Z",
      updatedAt: "2026-12-12T16:40:00.000Z"
    },
    {
      id: "ORD-1042",
      userId: "usr_cust_03",
      customerName: "Priya Nair",
      customerEmail: "priya@graftpulse.dev",
      status: "SHIPPED",
      items: [
        {
          sku: "GP-MESH-02",
          name: "Zero-API Mesh Router Pro",
          category: "Networking",
          unitPrice: 329,
          quantity: 1,
          lineTotal: 329
        },
        {
          sku: "GP-NVME-03",
          name: "PulseNVMe Cluster Vault 4TB",
          category: "Storage",
          unitPrice: 279,
          quantity: 1,
          lineTotal: 279
        }
      ],
      subtotal: 608,
      tax: 48.64,
      total: 656.64,
      shippingNote: "Bengaluru Staging Cluster",
      correlationId: "corr_seed_1042",
      createdAt: "2026-12-12T08:10:00.000Z",
      updatedAt: "2026-12-13T11:05:00.000Z"
    },
    {
      id: "ORD-1043",
      userId: "usr_admin_01",
      customerName: "Maya Lin",
      customerEmail: "maya@graftpulse.dev",
      status: "PAID",
      items: [
        {
          sku: "GP-SEC-05",
          name: "HSM Token Vault Mini",
          category: "Security",
          unitPrice: 399,
          quantity: 1,
          lineTotal: 399
        }
      ],
      subtotal: 399,
      tax: 31.92,
      total: 430.92,
      shippingNote: "Core Gateway Signing Rack",
      correlationId: "corr_seed_1043",
      createdAt: "2026-12-14T15:45:00.000Z",
      updatedAt: "2026-12-14T15:50:00.000Z"
    }
  ];
}

let orders = createSeedOrders();
let orderSeq = 1044;

function roundCurrency(n) {
  return Math.round(n * 100) / 100;
}

function cloneOrder(order) {
  return {
    ...order,
    items: order.items.map((line) => ({ ...line }))
  };
}

class OrdersService {
  /**
   * Place a new order:
   * 1) BE-BE call -> AuthService.verifySession(token)
   * 2) BE-BE call -> CatalogService.reserveStock(items)
   * 3) Persist order & return full order summary
   */
  static async placeOrder(sessionToken, items, shippingNote = "") {
    const correlationId = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // BE-BE Call 1: Verify caller identity via AuthService Graft
    const verification = await callAuthWithTrace(correlationId, () =>
      AuthService.verifySession(sessionToken)
    );
    if (!verification.valid || !verification.user) {
      throw new Error(verification.reason || "Authentication required to place an order.");
    }

    // BE-BE Call 2: Atomically reserve inventory via CatalogService Graft
    const reservation = await callCatalogWithTrace(correlationId, () =>
      CatalogService.reserveStock(items)
    );

    const subtotal = roundCurrency(reservation.subtotal);
    const tax = roundCurrency(subtotal * 0.08);
    const total = roundCurrency(subtotal + tax);
    const now = new Date().toISOString();

    const order = {
      id: `ORD-${orderSeq++}`,
      userId: verification.user.id,
      customerName: verification.user.name,
      customerEmail: verification.user.email,
      status: "PENDING",
      items: reservation.items.map((line) => ({
        sku: line.sku,
        name: line.name,
        category: line.category,
        unitPrice: line.unitPrice,
        quantity: line.quantity,
        lineTotal: line.lineTotal
      })),
      subtotal,
      tax,
      total,
      shippingNote: String(shippingNote || "").trim() || "Standard Edge Dispatch",
      correlationId,
      createdAt: now,
      updatedAt: now
    };

    orders.unshift(order);
    return cloneOrder(order);
  }

  /**
   * List orders visible to the authenticated user (admins see all orders; customers see their own).
   */
  static async listOrders(sessionToken) {
    const correlationId = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const verification = await callAuthWithTrace(correlationId, () =>
      AuthService.verifySession(sessionToken)
    );
    if (!verification.valid || !verification.user) {
      throw new Error(verification.reason || "Authentication required to view orders.");
    }

    const visible =
      verification.user.role === "admin"
        ? orders
        : orders.filter((o) => o.userId === verification.user.id);

    return visible.map(cloneOrder);
  }

  /**
   * Fetch a single order by ID with authorization check via AuthService (BE-BE).
   */
  static async getOrderById(sessionToken, orderId) {
    const correlationId = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const verification = await callAuthWithTrace(correlationId, () =>
      AuthService.verifySession(sessionToken)
    );
    if (!verification.valid || !verification.user) {
      throw new Error(verification.reason || "Authentication required.");
    }

    const order = orders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error(`Order '${orderId}' not found.`);
    }
    if (verification.user.role !== "admin" && order.userId !== verification.user.id) {
      throw new Error("Forbidden: cannot access another user's order.");
    }
    return cloneOrder(order);
  }

  /**
   * Advance or cancel an order status.
   * Cancelling automatically triggers a BE-BE call to CatalogService.releaseStock().
   */
  static async updateOrderStatus(sessionToken, orderId, nextStatus) {
    const correlationId = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const verification = await callAuthWithTrace(correlationId, () =>
      AuthService.verifySession(sessionToken)
    );
    if (!verification.valid || !verification.user) {
      throw new Error(verification.reason || "Authentication required.");
    }

    const order = orders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error(`Order '${orderId}' not found.`);
    }

    const normalizedTarget = String(nextStatus || "").toUpperCase();
    const isOwner = order.userId === verification.user.id;
    const isAdmin = verification.user.role === "admin";

    if (normalizedTarget !== "CANCELLED" && !isAdmin) {
      throw new Error("Only admin operators can advance fulfillment status.");
    }
    if (normalizedTarget === "CANCELLED" && !isAdmin && !isOwner) {
      throw new Error("Forbidden: cannot cancel another user's order.");
    }

    const allowed = VALID_TRANSITIONS[order.status] || [];
    if (!allowed.includes(normalizedTarget)) {
      throw new Error(`Invalid status transition from ${order.status} to ${normalizedTarget}.`);
    }

    // BE-BE compensation call: restore reserved stock upon cancellation
    if (normalizedTarget === "CANCELLED") {
      await callCatalogWithTrace(correlationId, () =>
        CatalogService.releaseStock(
          order.items.map((line) => ({ sku: line.sku, quantity: line.quantity }))
        )
      );
    }

    order.status = normalizedTarget;
    order.updatedAt = new Date().toISOString();
    return cloneOrder(order);
  }

  /**
   * Reset orders back to initial seeded state (for tests).
   */
  static async resetForTests() {
    orders = createSeedOrders();
    orderSeq = 1044;
    return { reset: true, orderCount: orders.length };
  }
}

class AnalyticsService {
  /**
   * Compute live revenue, fulfillment, customer, and inventory KPIs using BE-BE Graft calls.
   */
  static async getAnalyticsSummary() {
    const correlationId = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // Parallel BE-BE calls to CatalogService & AuthService via Grafts
    const [inventoryHealth, lowStockAlerts, users] = await Promise.all([
      callCatalogWithTrace(correlationId, () => CatalogService.getInventoryHealth()),
      callCatalogWithTrace(correlationId, () => CatalogService.getLowStockAlerts()),
      callAuthWithTrace(correlationId, () => AuthService.listUsers())
    ]);

    const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
    const totalRevenue = roundCurrency(
      activeOrders.reduce((sum, o) => sum + o.total, 0)
    );
    const averageOrderValue =
      activeOrders.length > 0 ? roundCurrency(totalRevenue / activeOrders.length) : 0;

    const statusBreakdown = {
      PENDING: 0,
      PAID: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0
    };
    for (const order of orders) {
      statusBreakdown[order.status] = (statusBreakdown[order.status] || 0) + 1;
    }

    const categoryRevenueMap = new Map();
    const productSalesMap = new Map();

    for (const order of activeOrders) {
      for (const line of order.items) {
        categoryRevenueMap.set(
          line.category,
          roundCurrency((categoryRevenueMap.get(line.category) || 0) + line.lineTotal)
        );
        const prev = productSalesMap.get(line.sku) || {
          sku: line.sku,
          name: line.name,
          unitsSold: 0,
          revenue: 0
        };
        prev.unitsSold += line.quantity;
        prev.revenue = roundCurrency(prev.revenue + line.lineTotal);
        productSalesMap.set(line.sku, prev);
      }
    }

    const revenueByCategory = Array.from(categoryRevenueMap.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      generatedAt: new Date().toISOString(),
      correlationId,
      kpis: {
        totalRevenue,
        totalOrders: orders.length,
        activeOrders: activeOrders.length,
        averageOrderValue,
        registeredUsers: users.length,
        totalSkus: inventoryHealth.totalSkus,
        totalInventoryUnits: inventoryHealth.totalUnits,
        inventoryValue: inventoryHealth.inventoryValue,
        lowStockCount: inventoryHealth.lowStockCount
      },
      statusBreakdown,
      revenueByCategory,
      topProducts,
      lowStockAlerts
    };
  }
}

module.exports = { OrdersService, AnalyticsService };
