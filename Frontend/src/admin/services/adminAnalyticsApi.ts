import api from "../../utils/axios";

export interface AnalyticsOverview {
  totalRevenue: number;
  revenueThisMonth: number;
  revenueGrowthPct: number;
  totalOrders: number;
  ordersThisMonth: number;
  orderGrowthPct: number;
  averageOrderValue: number;
  totalCustomers: number;
  newCustomersThisMonth: number;
  pendingOrders: number;
  activeSchemes: number;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  imageUrl: string | null;
  totalSold: number;
  totalRevenue: number;
}

export interface OrderFunnel {
  stage: string;
  count: number;
}

export const getAnalyticsOverview = (): Promise<AnalyticsOverview> =>
  api.get("/admin/analytics/overview").then((r) => r.data);

export const getRevenueChart = (days?: number): Promise<RevenuePoint[]> =>
  api.get("/admin/analytics/revenue", { params: { days: days ?? 30 } }).then((r) => r.data);

export const getTopProducts = (limit?: number): Promise<TopProduct[]> =>
  api.get("/admin/analytics/top-products", { params: { limit: limit ?? 10 } }).then((r) => r.data);

export const getOrderFunnel = (): Promise<OrderFunnel[]> =>
  api.get("/admin/analytics/funnel").then((r) => r.data);
