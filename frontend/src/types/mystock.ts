export type MyStockCardResponse = {
  totalItems: number;
  totalQuantity: number;
  lowStockItems: number;
  outOfStockItems: number;
};

export type MyStockTableRow = {
  productId: string;
  productName: string;
  category: { id: string; name: string } | null;
  availableQuantity: number;
  minStock: number;
  sellingPrice: number | undefined;
  bottle_size?: string | null;
  barcode?: string | null;
  isReturnable?: boolean;
  returnBottlePrice?: number;
  isShotEnabled?: boolean;
  shotsPerBottle?: number;
  shotSellingPrice?: number;
  status: 'InStock' | 'LowStock' | 'OutOfStock';
  lastUpdatedAt: string | null;
};

export type MyStockTableResponse = {
  data: MyStockTableRow[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalPages: number;
    totalRecords: number;
  };
};

export type MyStockResponse = {
  cardResponse: MyStockCardResponse;
  tableResponse: MyStockTableResponse;
};
