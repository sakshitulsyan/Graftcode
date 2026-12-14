/**
 * BE-BE Graft Bridge inside OrdersService.
 *
 * Configures GraftConfig.host for AuthService and CatalogService so that
 * OrdersService & AnalyticsService invoke sibling microservices over
 * Graftcode Gateway WebSockets in gateway mode, or inmemory locally.
 */
const { GraftConfig: AuthGraftConfig, AuthService } = require("@graft/auth-service");
const { GraftConfig: CatalogGraftConfig, CatalogService } = require("@graft/catalog-service");

function readEnv(key) {
  if (typeof process !== "undefined" && process.env && process.env[key]) {
    return process.env[key];
  }
  return null;
}

function configureBackendToBackendGrafts() {
  const mode = readEnv("GRAFT_MODE") || "inmemory";
  if (mode === "gateway") {
    AuthGraftConfig.host = readEnv("AUTH_GATEWAY_WS") || "ws://localhost:8080/ws";
    CatalogGraftConfig.host = readEnv("CATALOG_GATEWAY_WS") || "ws://localhost:8082/ws";
  } else {
    AuthGraftConfig.host = "inmemory";
    CatalogGraftConfig.host = "inmemory";
  }
}

configureBackendToBackendGrafts();

function callAuthWithTrace(correlationId, fn) {
  return AuthGraftConfig.invokeWithHeaders(
    {
      "X-Caller-Service": "orders-service",
      "X-Correlation-Id": correlationId
    },
    fn
  );
}

function callCatalogWithTrace(correlationId, fn) {
  return CatalogGraftConfig.invokeWithHeaders(
    {
      "X-Caller-Service": "orders-service",
      "X-Correlation-Id": correlationId
    },
    fn
  );
}

module.exports = {
  AuthGraftConfig,
  CatalogGraftConfig,
  AuthService,
  CatalogService,
  configureBackendToBackendGrafts,
  callAuthWithTrace,
  callCatalogWithTrace
};
