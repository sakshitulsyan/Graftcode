import { useState } from "react";
import { ShoppingCart, Trash2, Zap } from "lucide-react";
import type { Product } from "@graft/catalog-service";

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  items: CartEntry[];
  signedIn: boolean;
  placing: boolean;
  onUpdateQty: (sku: string, delta: number) => void;
  onClear: () => void;
  onPlaceOrder: (shippingNote: string) => void;
}

export function CartDrawer({
  items,
  signedIn,
  placing,
  onUpdateQty,
  onClear,
  onPlaceOrder
}: CartDrawerProps) {
  const [shippingNote, setShippingNote] = useState("Edge Rack 2 — Express");

  const subtotal = items.reduce((s, e) => s + e.product.price * e.quantity, 0);
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;

  return (
    <aside className="card">
      <div className="card-title">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <ShoppingCart size={17} />
          Order Builder
        </span>
        {items.length > 0 && (
          <button type="button" className="btn btn-sm" onClick={onClear}>
            <Trash2 size={13} />
            Clear
          </button>
        )}
      </div>

      <p className="muted" style={{ marginTop: 0, fontSize: "0.8rem" }}>
        Submitting invokes <code>OrdersService.placeOrder()</code>, which orchestrates{" "}
        <strong>BE-BE</strong> Graft calls to <code>AuthService</code> &amp;{" "}
        <code>CatalogService</code>.
      </p>

      {items.length === 0 ? (
        <div
          style={{
            padding: "24px 12px",
            textAlign: "center",
            border: "1px dashed var(--border)",
            borderRadius: 10
          }}
        >
          <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
            Select hardware SKUs from the catalog to build an order.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
            {items.map(({ product, quantity }) => (
              <div
                key={product.sku}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: 8
                }}
              >
                <div>
                  <div style={{ fontSize: "0.86rem", fontWeight: 600 }}>{product.name}</div>
                  <div className="mono muted">
                    ${product.price} × {quantity} = ${product.price * quantity}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onUpdateQty(product.sku, -1)}
                  >
                    −
                  </button>
                  <span className="mono">{quantity}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={quantity >= product.stock}
                    onClick={() => onUpdateQty(product.sku, 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="form-stack" style={{ marginBottom: 14 }}>
            <label className="muted" style={{ fontSize: "0.78rem" }}>
              Dispatch Note
            </label>
            <input
              className="input"
              value={shippingNote}
              onChange={(e) => setShippingNote(e.target.value)}
              placeholder="Cluster / delivery note"
            />
          </div>

          <div
            style={{
              borderTop: "1px solid var(--border)",
              paddingTop: 12,
              marginBottom: 14,
              fontSize: "0.86rem"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span className="muted">Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span className="muted">Tax (8%)</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 700,
                fontSize: "1rem",
                marginTop: 6
              }}
            >
              <span>Total</span>
              <span style={{ color: "#6ee7b7" }}>${total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: "100%" }}
            disabled={!signedIn || placing}
            onClick={() => onPlaceOrder(shippingNote)}
          >
            <Zap size={16} />
            {placing
              ? "Executing BE-BE Grafts..."
              : signedIn
              ? "Place Order via Grafts"
              : "Sign In to Place Order"}
          </button>
        </>
      )}
    </aside>
  );
}
