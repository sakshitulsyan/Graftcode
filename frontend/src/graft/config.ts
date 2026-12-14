/// <reference types="vite/client" />
import {
  GraftConfig as AuthGraftConfig,
  AuthService,
  type GraftTraceEntry
} from "@graft/auth-service";
import {
  GraftConfig as CatalogGraftConfig,
  CatalogService
} from "@graft/catalog-service";
import {
  GraftConfig as OrdersGraftConfig,
  OrdersService,
  AnalyticsService
} from "@graft/orders-service";

export type GraftExecutionMode = "inmemory" | "gateway";

export interface GatewayEndpointConfig {
  mode: GraftExecutionMode;
  authHost: string;
  catalogHost: string;
  ordersHost: string;
}

const initialMode: GraftExecutionMode =
  import.meta.env.VITE_GRAFT_MODE === "gateway" ? "gateway" : "inmemory";

export const GATEWAY_URLS = {
  auth: import.meta.env.VITE_AUTH_GATEWAY_WS || "ws://localhost:8080/ws",
  catalog: import.meta.env.VITE_CATALOG_GATEWAY_WS || "ws://localhost:8082/ws",
  orders: import.meta.env.VITE_ORDERS_GATEWAY_WS || "ws://localhost:8084/ws"
};

/**
 * Configure GraftConfig.host across all 3 microservice Grafts.
 * Switching between local inmemory execution and remote Graftcode Gateway WebSockets
 * requires zero changes to React components or business logic.
 */
export function configureGraftEndpoints(mode: GraftExecutionMode): GatewayEndpointConfig {
  if (mode === "gateway") {
    AuthGraftConfig.host = GATEWAY_URLS.auth;
    CatalogGraftConfig.host = GATEWAY_URLS.catalog;
    OrdersGraftConfig.host = GATEWAY_URLS.orders;
  } else {
    AuthGraftConfig.host = "inmemory";
    CatalogGraftConfig.host = "inmemory";
    OrdersGraftConfig.host = "inmemory";
  }

  return {
    mode,
    authHost: AuthGraftConfig.host,
    catalogHost: CatalogGraftConfig.host,
    ordersHost: OrdersGraftConfig.host
  };
}

configureGraftEndpoints(initialMode);

/**
 * Propagate session token headers across all FE-BE Graft clients using GraftConfig.setHeaders().
 */
export function syncGraftAuthHeaders(token: string | null) {
  const headers: Record<string, string> = token
    ? {
        Authorization: `Bearer ${token}`,
        "X-Caller-Service": "frontend-web"
      }
    : {
        "X-Caller-Service": "frontend-web"
      };

  AuthGraftConfig.setHeaders(headers);
  CatalogGraftConfig.setHeaders(headers);
  OrdersGraftConfig.setHeaders(headers);
}

/**
 * Subscribe to live FE-BE and BE-BE Graft RPC trace events across all three services.
 */
export function subscribeGraftTraces(listener: (entry: GraftTraceEntry) => void): () => void {
  const unsubAuth = AuthGraftConfig.onTrace(listener);
  const unsubCatalog = CatalogGraftConfig.onTrace(listener);
  const unsubOrders = OrdersGraftConfig.onTrace(listener);
  return () => {
    unsubAuth();
    unsubCatalog();
    unsubOrders();
  };
}

export {
  AuthService,
  CatalogService,
  OrdersService,
  AnalyticsService,
  AuthGraftConfig,
  CatalogGraftConfig,
  OrdersGraftConfig
};
