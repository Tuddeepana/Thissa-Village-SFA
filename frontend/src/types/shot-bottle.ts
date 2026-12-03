export type ShotBottleStatus = 'OPEN' | 'COMPLETED';

export interface ShotBottle {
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
}

export interface ShotBottleSummary {
  openCount: number;
  overdueCount: number;
  completedCount: number;
  totalShotsOpen: number;
}

export interface ShotBottleListResponse {
  success: boolean;
  data: ShotBottle[];
  summary: ShotBottleSummary;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
