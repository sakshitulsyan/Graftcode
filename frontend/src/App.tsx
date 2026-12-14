import { useCallback, useEffect, useState } from "react";
import { BarChart3, Cpu, Layers, PackageCheck, Store } from "lucide-react";
import type { AuthSessionResponse, GraftTraceEntry } from "@graft/auth-service";
import type { Product } from "@graft/catalog-service";
import type { AnalyticsSummary, OrderRecord, OrderStatus } from "@graft/orders-service";
import {
  AnalyticsService,
  AuthService,
  CatalogService,
  OrdersService,
  configureGraftEndpoints,
  subscribeGraftTraces,
  syncGraftAuthHeaders,
  type GatewayEndpointConfig,
  type GraftExecutionMode
} from "./graft/config";
import { AuthBar } from "./components/AuthBar";
import { CatalogGrid } from "./components/CatalogGrid";
import { CartDrawer, type CartEntry } from "./components/CartDrawer";
import { OrdersPanel } from "./components/OrdersPanel";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { TopologyTracePanel } from "./components/TopologyTracePanel";

type TabId = "store" | "orders" | "analytics" | "mesh";

export default function App() {
  const [tab, setTab] = useState<TabId>("store");
  const [endpointConfig, setEndpointConfig] = useState<GatewayEndpointConfig>(() =>
    configureGraftEndpoints(
      import.meta.env.VITE_GRAFT_MODE === "gateway" ? "gateway" : "inmemory"
    )
  );
  const [session, setSession] = useState<AuthSessionResponse | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [traces, setTraces] = useState<GraftTraceEntry[]>([]);
  const [placing, setPlacing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const notify = useCallback((type: "success" | "error", text: string) => {
    setBanner({ type, text });
  }, []);

  useEffect(() => {
    return subscribeGraftTraces((entry) => {
      setTraces((prev) => [entry, ...prev].slice(0, 60));
    });
  }, []);

  // Auto-sign in as Maya Lin (Admin) on startup so all tabs are immediately interactive
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const auth = await AuthService.login("maya@graftpulse.dev", "graftpulse123");
        if (!active) return;
        syncGraftAuthHeaders(auth.token);
        setSession(auth);
      } catch (err) {
        if (active) {
          notify("error", err instanceof Error ? err.message : "Failed to initialize session");
        }
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [notify]);

  const loadCatalog = useCallback(async () => {
    try {
      const list = await CatalogService.listProducts(category, search);
      setProducts(list);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to load catalog");
    }
  }, [category, search, notify]);

  const loadOrders = useCallback(async () => {
    if (!session) {
      setOrders([]);
      return;
    }
    try {
      const list = await OrdersService.listOrders(session.token);
      setOrders(list);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to load orders");
    }
  }, [session, notify]);

  const loadAnalytics = useCallback(async () => {
    try {
      const summary = await AnalyticsService.getAnalyticsSummary();
      setAnalytics(summary);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to load analytics");
    }
  }, [notify]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    syncGraftAuthHeaders(session?.token ?? null);
    loadOrders();
    loadAnalytics();
  }, [session, loadOrders, loadAnalytics]);

  function handleModeSwitch(nextMode: GraftExecutionMode) {
    const updated = configureGraftEndpoints(nextMode);
    setEndpointConfig(updated);
    notify(
      "success",
      nextMode === "gateway"
        ? "Switched GraftConfig.host to remote Graftcode Gateway WebSockets (ws://localhost:808x/ws)."
        : "Switched GraftConfig.host to local inmemory execution."
    );
  }

  function handleAddToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.sku === product.sku);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.product.sku === product.sku
            ? { ...item, product, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function handleUpdateCartQty(sku: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.sku === sku ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  async function handleRestock(sku: string) {
    try {
      const updated = await CatalogService.restockProduct(sku, 5);
      notify("success", `Restocked ${updated.name} (+5). Available: ${updated.stock}.`);
      await Promise.all([loadCatalog(), loadAnalytics()]);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Restock failed");
    }
  }

  async function handlePlaceOrder(shippingNote: string) {
    if (!session || cart.length === 0) return;
    setPlacing(true);
    try {
      const created = await OrdersService.placeOrder(
        session.token,
        cart.map((c) => ({ sku: c.product.sku, quantity: c.quantity })),
        shippingNote
      );
      setCart([]);
      notify(
        "success",
        `Order ${created.id} placed ($${created.total.toFixed(
          2
        )}). BE-BE AuthService & CatalogService completed cleanly.`
      );
      await Promise.all([loadCatalog(), loadOrders(), loadAnalytics()]);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Order failed");
    } finally {
      setPlacing(false);
    }
  }

  async function handleAdvanceStatus(orderId: string, nextStatus: OrderStatus) {
    if (!session) return;
    setBusyOrderId(orderId);
    try {
      const updated = await OrdersService.updateOrderStatus(session.token, orderId, nextStatus);
      notify(
        "success",
        nextStatus === "CANCELLED"
          ? `Order ${updated.id} cancelled; stock released via BE-BE CatalogService.releaseStock().`
          : `Order ${updated.id} moved to ${updated.status}.`
      );
      await Promise.all([loadCatalog(), loadOrders(), loadAnalytics()]);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Status update failed");
    } finally {
      setBusyOrderId(null);
    }
  }

  const isAdmin = session?.user.role === "admin";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">GP</div>
          <div>
            <h1 className="brand-title">GraftPulse Commerce Mesh</h1>
            <p className="brand-sub">
              Track 2 (PS21) · Zero-API FE-BE &amp; BE-BE Microservices via Graftcode
            </p>
          </div>
        </div>

        <div className="topbar-controls">
          <span className="pill pill-green">
            <Layers size={13} />3 Independent Microservices
          </span>
          <button
            type="button"
            className={`btn btn-sm ${endpointConfig.mode === "inmemory" ? "btn-primary" : ""}`}
            onClick={() => handleModeSwitch("inmemory")}
          >
            In-Memory Mode
          </button>
          <button
            type="button"
            className={`btn btn-sm ${endpointConfig.mode === "gateway" ? "btn-primary" : ""}`}
            onClick={() => handleModeSwitch("gateway")}
          >
            Gateway Mode (ws://)
          </button>
        </div>
      </header>

      <AuthBar session={session} onSessionChange={setSession} onNotify={notify} />

      {banner && (
        <div className={`banner ${banner.type === "success" ? "banner-success" : "banner-error"}`}>
          <span>{banner.text}</span>
          <button type="button" className="btn btn-sm" onClick={() => setBanner(null)}>
            Dismiss
          </button>
        </div>
      )}

      <nav className="nav-tabs">
        <button
          type="button"
          className={`nav-tab ${tab === "store" ? "active" : ""}`}
          onClick={() => setTab("store")}
        >
          <Store size={16} />
          Storefront &amp; Order Builder
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === "orders" ? "active" : ""}`}
          onClick={() => setTab("orders")}
        >
          <PackageCheck size={16} />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === "analytics" ? "active" : ""}`}
          onClick={() => setTab("analytics")}
        >
          <BarChart3 size={16} />
          BE-BE Analytics
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === "mesh" ? "active" : ""}`}
          onClick={() => setTab("mesh")}
        >
          <Cpu size={16} />
          Mesh Topology &amp; RPC Trace ({traces.length})
        </button>
      </nav>

      {tab === "store" && (
        <div className="store-layout">
          <CatalogGrid
            products={products}
            category={category}
            search={search}
            isAdmin={isAdmin}
            onCategoryChange={setCategory}
            onSearchChange={setSearch}
            onAddToCart={handleAddToCart}
            onRestock={handleRestock}
          />
          <CartDrawer
            items={cart}
            signedIn={Boolean(session)}
            placing={placing}
            onUpdateQty={handleUpdateCartQty}
            onClear={() => setCart([])}
            onPlaceOrder={handlePlaceOrder}
          />
        </div>
      )}

      {tab === "orders" && (
        <OrdersPanel
          orders={orders}
          isAdmin={isAdmin}
          busyOrderId={busyOrderId}
          onRefresh={loadOrders}
          onAdvanceStatus={handleAdvanceStatus}
        />
      )}

      {tab === "analytics" && <AnalyticsPanel summary={analytics} onRefresh={loadAnalytics} />}

      {tab === "mesh" && (
        <TopologyTracePanel
          endpointConfig={endpointConfig}
          traces={traces}
          onClearTraces={() => setTraces([])}
        />
      )}
    </div>
  );
}
