const { createGraftConfig } = require("../graft-core");
const { CatalogService: RawCatalogService } = require("../../services/catalog-service");

const GraftConfig = createGraftConfig("catalog-service");

class CatalogService {
  static listProducts(category, searchQuery) {
    return GraftConfig.execute("CatalogService", "listProducts", [category, searchQuery], (...a) =>
      RawCatalogService.listProducts(...a)
    );
  }
  static getProduct(sku) {
    return GraftConfig.execute("CatalogService", "getProduct", [sku], (...a) =>
      RawCatalogService.getProduct(...a)
    );
  }
  static reserveStock(items) {
    return GraftConfig.execute("CatalogService", "reserveStock", [items], (...a) =>
      RawCatalogService.reserveStock(...a)
    );
  }
  static releaseStock(items) {
    return GraftConfig.execute("CatalogService", "releaseStock", [items], (...a) =>
      RawCatalogService.releaseStock(...a)
    );
  }
  static restockProduct(sku, delta) {
    return GraftConfig.execute("CatalogService", "restockProduct", [sku, delta], (...a) =>
      RawCatalogService.restockProduct(...a)
    );
  }
  static getLowStockAlerts() {
    return GraftConfig.execute("CatalogService", "getLowStockAlerts", [], () =>
      RawCatalogService.getLowStockAlerts()
    );
  }
  static getInventoryHealth() {
    return GraftConfig.execute("CatalogService", "getInventoryHealth", [], () =>
      RawCatalogService.getInventoryHealth()
    );
  }
  static resetForTests() {
    return RawCatalogService.resetForTests();
  }
}

module.exports = { GraftConfig, CatalogService };
