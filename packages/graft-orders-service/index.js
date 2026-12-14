const { createGraftConfig } = require("../graft-core");
const {
  OrdersService: RawOrdersService,
  AnalyticsService: RawAnalyticsService
} = require("../../services/orders-service");

const GraftConfig = createGraftConfig("orders-service");

class OrdersService {
  static placeOrder(sessionToken, items, shippingNote) {
    return GraftConfig.execute(
      "OrdersService",
      "placeOrder",
      [sessionToken, items, shippingNote],
      (...a) => RawOrdersService.placeOrder(...a)
    );
  }
  static listOrders(sessionToken) {
    return GraftConfig.execute("OrdersService", "listOrders", [sessionToken], (...a) =>
      RawOrdersService.listOrders(...a)
    );
  }
  static getOrderById(sessionToken, orderId) {
    return GraftConfig.execute("OrdersService", "getOrderById", [sessionToken, orderId], (...a) =>
      RawOrdersService.getOrderById(...a)
    );
  }
  static updateOrderStatus(sessionToken, orderId, nextStatus) {
    return GraftConfig.execute(
      "OrdersService",
      "updateOrderStatus",
      [sessionToken, orderId, nextStatus],
      (...a) => RawOrdersService.updateOrderStatus(...a)
    );
  }
  static resetForTests() {
    return RawOrdersService.resetForTests();
  }
}

class AnalyticsService {
  static getAnalyticsSummary() {
    return GraftConfig.execute("AnalyticsService", "getAnalyticsSummary", [], () =>
      RawAnalyticsService.getAnalyticsSummary()
    );
  }
}

module.exports = { GraftConfig, OrdersService, AnalyticsService };
