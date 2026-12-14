import type { GraftTraceEntry } from "@graft/auth-service";

export interface Product {
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  badge: string;
  description: string;
}

export interface StockLineRequest {
  sku: string;
  quantity: number;
}

export interface ReservedLine {
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  remainingStock: number;
}

export interface ReserveStockResponse {
  reservedAt: string;
  subtotal: number;
  items: ReservedLine[];
}

export interface InventoryHealth {
  totalSkus: number;
  totalUnits: number;
  inventoryValue: number;
  lowStockCount: number;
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

export declare class CatalogService {
  static listProducts(category?: string, searchQuery?: string): Promise<Product[]>;
  static getProduct(sku: string): Promise<Product>;
  static reserveStock(items: StockLineRequest[]): Promise<ReserveStockResponse>;
  static releaseStock(
    items: StockLineRequest[]
  ): Promise<{ releasedAt: string; released: Array<{ sku: string; restoredQuantity: number; newStock: number }> }>;
  static restockProduct(sku: string, delta: number): Promise<Product>;
  static getLowStockAlerts(): Promise<Product[]>;
  static getInventoryHealth(): Promise<InventoryHealth>;
  static resetForTests(): Promise<{ reset: boolean; productCount: number }>;
}
