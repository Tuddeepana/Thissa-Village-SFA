export enum OrderStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum OrderType {
  DINE_IN = 'DINE_IN',
  TAKE_AWAY = 'TAKE_AWAY',
}

export interface OrderItem {
  id: string;
  productId: string;
  product_name: string;
  unit_type?: string | null;
  quantity: number;
  unit_price: number;
  total: number;
  kot_sent: boolean;
  createdAt: Date;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_type: string;
  order_type: OrderType;
  table_id?: string;
  table_name?: string;
  table_number?: number;
  steward_name?: string;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  terminal_id: string;
  cashier_name: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItem[];
}

export interface CreateOrderItemInput {
  productId: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  kot_sent?: boolean;
}

export interface CreateOrderInput {
  customer_name: string;
  customer_phone: string;
  customer_type: "local" | "foreigner";
  order_type: OrderType;
  table_id?: string | null;
  table_name?: string | null;
  table_number?: number | null;
  steward_name?: string | null;
  tax?: number;
  discount?: number;
  terminal_id: string;
  cashier_name: string;
  notes?: string;
  items: CreateOrderItemInput[];
  unlinkedKotIds?: string[];
}

export interface UpdateOrderStatusInput {
  status: OrderStatus;
}

export interface AddItemsToOrderInput {
  items: CreateOrderItemInput[];
}

export interface OrderListParams {
  status?: OrderStatus;
  order_type?: OrderType;
  customer_type?: 'local' | 'foreigner';
  customer_name?: string;
  table_number?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  pageSize?: number;
}

export interface OrderStatusSummary {
  count: number;
  amount: number;
}

export type OrderListSummary = Record<OrderStatus, OrderStatusSummary>;

export interface OrderListResponse {
  orders: Order[];
  /** Per-status totals for the current filters, ignoring status and search */
  summary: OrderListSummary;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface OrderStats {
  pending: number;
  completed: number;
  cancelled: number;
  total: number;
}
