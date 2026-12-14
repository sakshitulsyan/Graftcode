import type { GraftTraceEntry } from "@graft/auth-service";
import type { Product, StockLineRequest } from "@graft/catalog-service";

export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export interface OrderLineItem {
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  items: OrderLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  shippingNote: string;
  correlationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsSummary {
  generatedAt: string;
  correlationId: string;
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    activeOrders: number;
    averageOrderValue: number;
    registeredUsers: number;
    totalSkus: number;
    totalInventoryUnits: number;
    inventoryValue: number;
    lowStockCount: number;
  };
  statusBreakdown: Record<OrderStatus, number>;
  revenueByCategory: Array<{ category: string; revenue: number }>;
  topProducts: Array<{ sku: string; name: string; unitsSold: number; revenue: number }>;
  lowStockAlerts: Product[];
}

export declare const GraftConfig: {
  host: string;
  Host: string;
  stateless: boolean;
  Stateless: boolean;
  setHost(value: string): void;
  setHeaders(headers: Record<string, string>): void;
  getHeaders(): Record<string, string>;
  invokeWithHeaders<T>(headers: Record<string, string>, fn: () => Promise<T>): Promise<T>;
  onTrace(listener: (entry: GraftTraceEntry) => void): () => void;
};

export declare class OrdersService {
  static placeOrder(
    sessionToken: string,
    items: StockLineRequest[],
    shippingNote?: string
  ): Promise<OrderRecord>;
  static listOrders(sessionToken: string): Promise<OrderRecord[]>;
  static getOrderById(sessionToken: string, orderId: string): Promise<OrderRecord>;
  static updateOrderStatus(
    sessionToken: string,
    orderId: string,
    nextStatus: OrderStatus
  ): Promise<OrderRecord>;
  static resetForTests(): Promise<{ reset: boolean; orderCount: number }>;
}

export declare class AnalyticsService {
  static getAnalyticsSummary(): Promise<AnalyticsSummary>;
}
