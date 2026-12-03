export type ShotBottleStatus = 'OPEN' | 'COMPLETED';

export interface ShotBottleDTO {
  id: string;
  productId: string;
  productName: string;
  categoryName?: string | null;
  litres: string;
  bottle_volume: string;
  shot_selling_price: string;
  shots_per_bottle: number;
  shots_sold: number;
  shots_remaining: number;
  is_overdue: boolean;
  available_bottles: number;
  status: ShotBottleStatus;
  openedAt: string;
  completedAt?: string | null;
  completedBy?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShotBottleListQuery {
  status?: ShotBottleStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ShotBottleSummary {
  openCount: number;
  overdueCount: number;
  completedCount: number;
  totalShotsOpen: number;
}

export interface BillShotItemInput {
  productId: string;
  quantity: number;
  shotPrice?: number | string;
}
