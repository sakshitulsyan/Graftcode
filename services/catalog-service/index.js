/**
 * CatalogService — Independent Graftcode Microservice (Catalog & Atomic Inventory).
 *
 * Exposes public static methods directly via Graftcode Gateway (`gg`).
 * Consumed by the React Frontend (FE-BE) and by OrdersService (BE-BE) for stock reservation/release.
 */

function createSeedProducts() {
  return [
    {
      sku: "GP-EDGE-01",
      name: "Hypertube Edge Node X1",
      category: "Edge Compute",
      price: 499,
      stock: 18,
      lowStockThreshold: 5,
      badge: "Best Seller",
      description: "Compact ARM64 gateway appliance optimized for low-latency binary RPC workloads."
    },
    {
      sku: "GP-MESH-02",
      name: "Zero-API Mesh Router Pro",
      category: "Networking",
      price: 329,
      stock: 12,
      lowStockThreshold: 4,
      badge: "New",
      description: "Dual-10GbE programmable switch with built-in WebSocket & HTTP/2 multiplexing."
    },
    {
      sku: "GP-NVME-03",
      name: "PulseNVMe Cluster Vault 4TB",
      category: "Storage",
      price: 279,
      stock: 7,
      lowStockThreshold: 5,
      badge: "Low Stock",
      description: "High-IOPS enterprise NVMe array designed for stateful microservice snapshots."
    },
    {
      sku: "GP-OBS-04",
      name: "Telemetry Vision Collector",
      category: "Observability",
      price: 189,
      stock: 25,
      lowStockThreshold: 6,
      badge: "Popular",
      description: "Real-time trace aggregator for FE-BE and BE-BE service dependency graphs."
    },
    {
      sku: "GP-SEC-05",
      name: "HSM Token Vault Mini",
      category: "Security",
      price: 399,
      stock: 4,
      lowStockThreshold: 5,
      badge: "Critical Stock",
      description: "Hardware-backed signing module for service-to-service session attestation."
    },
    {
      sku: "GP-KVM-06",
      name: "Studio DevDeck Mechanical",
      category: "Workstation",
      price: 149,
      stock: 30,
      lowStockThreshold: 8,
      badge: "In Stock",
      description: "Programmable tactile console for triggering local gateways and trace inspections."
    }
  ];
}

let products = createSeedProducts();

function cloneProduct(product) {
  return { ...product };
}

class CatalogService {
  /**
   * List catalog items with optional category and search query filtering.
   */
  static async listProducts(category = "All", searchQuery = "") {
    const normalizedCat = String(category || "All").trim();
    const normalizedSearch = String(searchQuery || "").trim().toLowerCase();

    return products
      .filter((item) => {
        const matchesCat =
          !normalizedCat || normalizedCat === "All" || item.category === normalizedCat;
        const matchesSearch =
          !normalizedSearch ||
          item.name.toLowerCase().includes(normalizedSearch) ||
          item.sku.toLowerCase().includes(normalizedSearch) ||
          item.description.toLowerCase().includes(normalizedSearch);
        return matchesCat && matchesSearch;
      })
      .map(cloneProduct);
  }

  /**
   * Retrieve a single product by SKU.
   */
  static async getProduct(sku) {
    const product = products.find((p) => p.sku === sku);
    if (!product) {
      throw new Error(`Product SKU '${sku}' not found.`);
    }
    return cloneProduct(product);
  }

  /**
   * Atomically validate and decrement stock for an array of order line items.
   * Called BE-BE by OrdersService during order placement.
   */
  static async reserveStock(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Cannot reserve stock for an empty item list.");
    }

    // Phase 1: Validate all items before mutating any inventory (all-or-nothing)
    const resolvedLines = items.map((line) => {
      const qty = Number(line.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        throw new Error(`Invalid quantity '${line.quantity}' for SKU '${line.sku}'.`);
      }
      const product = products.find((p) => p.sku === line.sku);
      if (!product) {
        throw new Error(`Product SKU '${line.sku}' does not exist.`);
      }
      if (product.stock < qty) {
        throw new Error(
          `Insufficient stock for ${product.name} (${product.sku}): requested ${qty}, available ${product.stock}.`
        );
      }
      return { product, qty };
    });

    // Phase 2: Commit decrements atomically
    const reserved = resolvedLines.map(({ product, qty }) => {
      product.stock -= qty;
      return {
        sku: product.sku,
        name: product.name,
        category: product.category,
        unitPrice: product.price,
        quantity: qty,
        lineTotal: product.price * qty,
        remainingStock: product.stock
      };
    });

    const subtotal = reserved.reduce((sum, line) => sum + line.lineTotal, 0);

    return {
      reservedAt: new Date().toISOString(),
      subtotal,
      items: reserved
    };
  }

  /**
   * Restore reserved stock back to catalog when an order is cancelled.
   * Called BE-BE by OrdersService.
   */
  static async releaseStock(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return { released: [] };
    }

    const released = [];
    for (const line of items) {
      const qty = Number(line.quantity);
      const product = products.find((p) => p.sku === line.sku);
      if (product && Number.isInteger(qty) && qty > 0) {
        product.stock += qty;
        released.push({
          sku: product.sku,
          restoredQuantity: qty,
          newStock: product.stock
        });
      }
    }

    return {
      releasedAt: new Date().toISOString(),
      released
    };
  }

  /**
   * Replenish inventory for a SKU (Admin action).
   */
  static async restockProduct(sku, delta) {
    const amount = Number(delta);
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new Error("Restock delta must be a positive integer.");
    }
    const product = products.find((p) => p.sku === sku);
    if (!product) {
      throw new Error(`Product SKU '${sku}' not found.`);
    }
    product.stock += amount;
    return cloneProduct(product);
  }

  /**
   * Return all products currently at or below their low-stock threshold.
   */
  static async getLowStockAlerts() {
    return products
      .filter((p) => p.stock <= p.lowStockThreshold)
      .map(cloneProduct);
  }

  /**
   * Summary inventory metrics consumed BE-BE by AnalyticsService.
   */
  static async getInventoryHealth() {
    const totalSkus = products.length;
    const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
    const inventoryValue = products.reduce((sum, p) => sum + p.stock * p.price, 0);
    const lowStockCount = products.filter((p) => p.stock <= p.lowStockThreshold).length;

    return {
      totalSkus,
      totalUnits,
      inventoryValue,
      lowStockCount
    };
  }

  /**
   * Reset catalog back to initial seeded inventory (for tests).
   */
  static async resetForTests() {
    products = createSeedProducts();
    return { reset: true, productCount: products.length };
  }
}

module.exports = { CatalogService };
