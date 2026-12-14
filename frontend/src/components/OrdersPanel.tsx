import { ArrowRight, Ban, RefreshCw } from "lucide-react";
import type { OrderRecord, OrderStatus } from "@graft/orders-service";

interface OrdersPanelProps {
  orders: OrderRecord[];
  isAdmin: boolean;
  busyOrderId: string | null;
  onRefresh: () => void;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const NEXT_ADMIN_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: "PAID",
  PAID: "SHIPPED",
  SHIPPED: "DELIVERED"
};

function statusPillClass(status: OrderStatus): string {
  switch (status) {
    case "DELIVERED":
      return "pill-green";
    case "SHIPPED":
      return "pill-cyan";
    case "PAID":
      return "pill-indigo";
    case "PENDING":
      return "pill-amber";
    case "CANCELLED":
      return "pill-rose";
  }
}

export function OrdersPanel({
  orders,
  isAdmin,
  busyOrderId,
  onRefresh,
  onAdvanceStatus
}: OrdersPanelProps) {
  return (
    <div className="card">
      <div className="card-title">
        <span>Orders &amp; Fulfillment Pipeline</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="pill pill-cyan">OrdersService.listOrders()</span>
          <button type="button" className="btn btn-sm" onClick={onRefresh}>
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>
      </div>

      <p className="muted" style={{ marginTop: 0, fontSize: "0.82rem" }}>
        Every mutation checks authorization via <code>AuthService.verifySession()</code> (BE-BE).
        Cancelling an order triggers <code>CatalogService.releaseStock()</code> (BE-BE) to restore
        inventory automatically.
      </p>

      {orders.length === 0 ? (
        <p className="muted">No orders visible for this account yet.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order / Trace</th>
                <th>Customer</th>
                <th>Line Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const nextStatus = NEXT_ADMIN_STATUS[order.status];
                const canCancel = order.status === "PENDING" || order.status === "PAID";
                const busy = busyOrderId === order.id;

                return (
                  <tr key={order.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{order.id}</div>
                      <div className="mono muted">{order.correlationId}</div>
                    </td>
                    <td>
                      <div>{order.customerName}</div>
                      <div className="muted" style={{ fontSize: "0.78rem" }}>
                        {order.shippingNote}
                      </div>
                    </td>
                    <td>
                      {order.items.map((line) => (
                        <div key={line.sku} style={{ fontSize: "0.82rem" }}>
                          <span className="mono muted">{line.sku}</span> · {line.name} ×{" "}
                          <strong>{line.quantity}</strong>
                        </div>
                      ))}
                    </td>
                    <td style={{ fontWeight: 700, color: "#6ee7b7" }}>
                      ${order.total.toFixed(2)}
                    </td>
                    <td>
                      <span className={`pill ${statusPillClass(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {isAdmin && nextStatus && (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busy}
                            onClick={() => onAdvanceStatus(order.id, nextStatus)}
                          >
                            <ArrowRight size={13} />
                            Mark {nextStatus}
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={busy}
                            onClick={() => onAdvanceStatus(order.id, "CANCELLED")}
                          >
                            <Ban size={13} />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
