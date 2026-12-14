import { PackagePlus, PlusCircle, Search } from "lucide-react";
import type { Product } from "@graft/catalog-service";

interface CatalogGridProps {
  products: Product[];
  category: string;
  search: string;
  isAdmin: boolean;
  onCategoryChange: (cat: string) => void;
  onSearchChange: (q: string) => void;
  onAddToCart: (product: Product) => void;
  onRestock: (sku: string) => void;
}

const CATEGORIES = [
  "All",
  "Edge Compute",
  "Networking",
  "Storage",
  "Observability",
  "Security",
  "Workstation"
];

export function CatalogGrid({
  products,
  category,
  search,
  isAdmin,
  onCategoryChange,
  onSearchChange,
  onAddToCart,
  onRestock
}: CatalogGridProps) {
  return (
    <div className="card">
      <div className="card-title">
        <span>Hardware & Mesh Catalog</span>
        <span className="pill pill-cyan">CatalogService.listProducts()</span>
      </div>

      <div className="filter-row">
        <div className="chip-group">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? "active" : ""}`}
              onClick={() => onCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ position: "relative", minWidth: 220 }}>
          <Search
            size={15}
            style={{ position: "absolute", left: 10, top: 10, color: "#93a4c3" }}
          />
          <input
            className="input"
            style={{ paddingLeft: 32, width: "100%" }}
            placeholder="Search SKU or product..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      {products.length === 0 ? (
        <p className="muted">No products match your filter criteria.</p>
      ) : (
        <div className="product-grid">
          {products.map((product) => {
            const isLow = product.stock <= product.lowStockThreshold;
            const outOfStock = product.stock === 0;
            return (
              <div key={product.sku} className="product-card">
                <div>
                  <div className="product-head">
                    <span className="mono muted">{product.sku}</span>
                    <span
                      className={`pill ${
                        outOfStock ? "pill-rose" : isLow ? "pill-amber" : "pill-green"
                      }`}
                    >
                      {outOfStock ? "Out of stock" : `${product.stock} in stock`}
                    </span>
                  </div>
                  <h4 style={{ margin: "8px 0 4px", fontSize: "1rem" }}>{product.name}</h4>
                  <p className="muted" style={{ margin: 0, fontSize: "0.82rem" }}>
                    {product.description}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 10
                    }}
                  >
                    <span className="price">${product.price}</span>
                    <span className="pill">{product.category}</span>
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={outOfStock}
                      onClick={() => onAddToCart(product)}
                    >
                      <PlusCircle size={15} />
                      Add to Order
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        title="Admin: Restock +5 units"
                        onClick={() => onRestock(product.sku)}
                      >
                        <PackagePlus size={14} />
                        +5
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
