import { useState, useEffect, useCallback } from "react";
import api from "@/api/client";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Wine, CheckCircle2, AlertTriangle, Search, Plus, RefreshCw } from "lucide-react";
import type { ShotBottle, ShotBottleListResponse, ShotBottleSummary } from "@/types/shot-bottle";
import type { Product } from "@/types/product.types";

const ShotBottles = () => {
  const [bottles, setBottles] = useState<ShotBottle[]>([]);
  const [summary, setSummary] = useState<ShotBottleSummary>({
    openCount: 0,
    overdueCount: 0,
    completedCount: 0,
    totalShotsOpen: 0,
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "COMPLETED">("OPEN");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Complete bottle dialog state
  const [completeTarget, setCompleteTarget] = useState<ShotBottle | null>(null);
  const [completeNotes, setCompleteNotes] = useState("");
  const [isCompleting, setIsCompleting] = useState(false);

  // Open bottle dialog state
  const [openDialog, setOpenDialog] = useState(false);
  const [shotProducts, setShotProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [openNotes, setOpenNotes] = useState("");
  const [isOpening, setIsOpening] = useState(false);

  const fetchShotBottles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ShotBottleListResponse>("/shot-bottles", {
        params: {
          page,
          pageSize: 20,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          search: search.trim() || undefined,
        },
      });
      setBottles(res.data.data ?? []);
      if (res.data.summary) setSummary(res.data.summary);
      setTotalPages(res.data.pagination?.totalPages ?? 1);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Failed to load shot bottles");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetchShotBottles();
  }, [fetchShotBottles]);

  const loadShotEnabledProducts = async () => {
    try {
      const res = await api.get("/products", { params: { page: 1, limit: 200 } });
      const items: Product[] = res.data?.data?.items ?? res.data?.data ?? [];
      setShotProducts(items.filter((p) => p.is_shot_enabled));
    } catch {
      toast.error("Failed to load shot-enabled products");
    }
  };

  const handleOpenDialog = () => {
    setSelectedProductId("");
    setOpenNotes("");
    loadShotEnabledProducts();
    setOpenDialog(true);
  };

  const handleOpenBottleSubmit = async () => {
    if (!selectedProductId) {
      toast.error("Please select a product");
      return;
    }
    setIsOpening(true);
    try {
      await api.post("/shot-bottles/open", {
        productId: selectedProductId,
        notes: openNotes.trim() || undefined,
      });
      toast.success("Shot bottle opened");
      setOpenDialog(false);
      fetchShotBottles();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Failed to open shot bottle");
    } finally {
      setIsOpening(false);
    }
  };

  const handleConfirmComplete = async () => {
    if (!completeTarget) return;
    setIsCompleting(true);
    try {
      await api.post(`/shot-bottles/${completeTarget.id}/complete`, {
        notes: completeNotes.trim() || undefined,
      });
      toast.success(`Completed ${completeTarget.productName} and reduced stock by 1 bottle`);
      setCompleteTarget(null);
      setCompleteNotes("");
      fetchShotBottles();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Failed to complete shot bottle");
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Shot Bottles</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Track open shot-wise bottles and complete them to deduct whole bottles from inventory
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchShotBottles} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Open Shot Bottle
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Open Bottles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.openCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Overdue / Ready to Complete
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{summary.overdueCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Shots Poured (Open)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalShotsOpen}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Completed Bottles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{summary.completedCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by product name or barcode..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as "ALL" | "OPEN" | "COMPLETED");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OPEN">Open Bottles</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="ALL">All</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Stock (Bottles)</TableHead>
                <TableHead>Shots Progress</TableHead>
                <TableHead>Shot Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Opened</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Loading shot bottles...
                  </TableCell>
                </TableRow>
              ) : bottles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No shot bottles found
                  </TableCell>
                </TableRow>
              ) : (
                bottles.map((b) => {
                  const pct =
                    b.shots_per_bottle > 0
                      ? Math.min(100, Math.round((b.shots_sold / b.shots_per_bottle) * 100))
                      : 0;
                  return (
                    <TableRow key={b.id}>
                      <TableCell>
                        <div className="font-medium flex items-center gap-2">
                          <Wine className="h-4 w-4 text-amber-600" />
                          <span>{b.productName}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {b.categoryName ? `${b.categoryName} · ` : ""}
                          {b.litres} {b.bottle_volume.toLowerCase()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={b.available_bottles > 0 ? "outline" : "destructive"}>
                          {b.available_bottles} bottles
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="w-40 space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span>
                              {b.shots_sold} / {b.shots_per_bottle} shots
                            </span>
                            {b.status === "OPEN" && b.is_overdue && (
                              <span className="text-amber-600 flex items-center gap-0.5">
                                <AlertTriangle className="h-3 w-3" />
                                Over
                              </span>
                            )}
                          </div>
                          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                b.is_overdue ? "bg-amber-500" : "bg-primary"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>Rs. {Number(b.shot_selling_price).toFixed(2)}</TableCell>
                      <TableCell>
                        {b.status === "OPEN" ? (
                          <Badge variant="secondary">OPEN</Badge>
                        ) : (
                          <Badge className="bg-green-600 text-white">COMPLETED</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>{new Date(b.openedAt).toLocaleString()}</div>
                        {b.completedAt && (
                          <div className="text-green-600">
                            Done: {new Date(b.completedAt).toLocaleString()}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {b.status === "OPEN" ? (
                          <Button
                            size="sm"
                            variant={b.is_overdue ? "default" : "outline"}
                            onClick={() => {
                              setCompleteTarget(b);
                              setCompleteNotes(b.notes ?? "");
                            }}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Complete Bottle
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {b.completedBy ? `By ${b.completedBy}` : "Completed"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </Button>
          <span className="text-sm self-center">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* Complete Bottle Dialog */}
      <Dialog open={!!completeTarget} onOpenChange={(o) => !o && setCompleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Shot Bottle</DialogTitle>
            <DialogDescription>
              Mark <strong>{completeTarget?.productName}</strong> ({completeTarget?.shots_sold} /{" "}
              {completeTarget?.shots_per_bottle} shots sold) as finished? This will{" "}
              <strong>reduce 1 bottle</strong> from main inventory.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="completeNotes">Notes (optional)</Label>
            <Input
              id="completeNotes"
              placeholder="e.g., Bottle finished, slight spillage..."
              value={completeNotes}
              onChange={(e) => setCompleteNotes(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmComplete} disabled={isCompleting}>
              {isCompleting ? "Completing..." : "Confirm & Reduce 1 Bottle"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Open Bottle Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open New Shot Bottle</DialogTitle>
            <DialogDescription>
              Select a shot-enabled product to start tracking an open bottle.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Product</Label>
              <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select shot-enabled product" />
                </SelectTrigger>
                <SelectContent>
                  {shotProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.shots_per_bottle ?? 0} shots @ Rs.{" "}
                      {Number(p.shot_selling_price ?? 0).toFixed(2)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="openNotes">Notes (optional)</Label>
              <Input
                id="openNotes"
                placeholder="Optional note..."
                value={openNotes}
                onChange={(e) => setOpenNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleOpenBottleSubmit} disabled={isOpening}>
              {isOpening ? "Opening..." : "Open Bottle"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ShotBottles;
