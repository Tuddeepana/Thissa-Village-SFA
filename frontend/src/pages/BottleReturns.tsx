import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableLoadingState } from "@/components/common";
import { useGetBottleReturnsQuery } from "@/store/api/billsApi";
import { RotateCcw, Calendar, Banknote, Package, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

const BottleReturns = () => {
  // Default to Today
  const [todayOnly, setTodayOnly] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, isError, refetch } = useGetBottleReturnsQuery({
    today: todayOnly ? true : undefined,
    dateFrom: !todayOnly && dateFrom ? dateFrom : undefined,
    dateTo: !todayOnly && dateTo ? dateTo : undefined,
    search: debouncedSearch || undefined,
    page,
    pageSize,
  });

  const rows = data?.data ?? [];
  const summary = data?.summary ?? {
    totalRecords: 0,
    totalBottles: 0,
    totalRefundAmount: "0.00",
    uniqueProducts: 0,
  };
  const pagination = data?.pagination ?? {
    currentPage: 1,
    pageSize,
    totalRecords: 0,
    totalPages: 1,
  };

  const handleSelectToday = () => {
    setTodayOnly(true);
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleDateFromChange = (val: string) => {
    setTodayOnly(false);
    setDateFrom(val);
    setPage(1);
  };

  const handleDateToChange = (val: string) => {
    setTodayOnly(false);
    setDateTo(val);
    setPage(1);
  };

  const handleShowAllDates = () => {
    setTodayOnly(false);
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Empty Bottle Returns</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Track returned empty bottles and cash deductions/refunds by date
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={todayOnly ? "default" : "outline"}
            size="sm"
            onClick={handleSelectToday}
          >
            <Calendar className="h-4 w-4 mr-1.5" />
            Today
          </Button>
          <Button
            variant={!todayOnly && !dateFrom && !dateTo ? "default" : "outline"}
            size="sm"
            onClick={handleShowAllDates}
          >
            All Dates
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Bottles Returned
            </CardTitle>
            <RotateCcw className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalBottles}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Across {summary.totalRecords} return entries
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Return Amount
            </CardTitle>
            <Banknote className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              Rs. {Number(summary.totalRefundAmount).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Deducted from bills / refunded
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Bottle Types Returned
            </CardTitle>
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.uniqueProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {todayOnly ? "Today" : dateFrom || dateTo ? "Selected range" : "All time"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="bottle-search">Search</Label>
              <Input
                id="bottle-search"
                placeholder="Search by product, bill #, or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="date-from">From Date</Label>
              <Input
                id="date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => handleDateFromChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="date-to">To Date</Label>
              <Input
                id="date-to"
                type="date"
                value={dateTo}
                onChange={(e) => handleDateToChange(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base md:text-lg flex items-center justify-between">
            <span>
              Bottle Return Records ({pagination.totalRecords})
            </span>
            {todayOnly && <Badge variant="secondary">Today</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Bill #</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Size</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Return Price</TableHead>
                <TableHead className="text-right">Total Return</TableHead>
                <TableHead>Cashier</TableHead>
                <TableHead>Customer</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading || isFetching ? (
                <TableLoadingState colSpan={9} message="Loading bottle returns..." />
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <div className="flex flex-col items-center gap-2">
                      <p className="text-sm text-destructive">Failed to load bottle returns</p>
                      <Button variant="outline" size="sm" onClick={() => refetch()}>
                        Retry
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No bottle returns found for the selected date range
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const isEdited = Number(row.unitReturnPrice) !== Number(row.defaultReturnPrice);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap text-xs md:text-sm">
                        {format(new Date(row.billDate), "dd/MM/yyyy HH:mm")}
                      </TableCell>
                      <TableCell className="font-mono text-xs md:text-sm">
                        {row.billNumber}
                      </TableCell>
                      <TableCell className="font-medium">{row.productName}</TableCell>
                      <TableCell>{row.bottleSize ?? "-"}</TableCell>
                      <TableCell className="text-right font-semibold">{row.quantity}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span>Rs. {Number(row.unitReturnPrice).toFixed(2)}</span>
                          {isEdited && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0">
                              Edited
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-bold text-emerald-600">
                        Rs. {Number(row.totalReturn).toFixed(2)}
                      </TableCell>
                      <TableCell>{row.cashierName}</TableCell>
                      <TableCell>{row.customerName || "-"}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-xs md:text-sm text-muted-foreground">
                Page {pagination.currentPage} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.currentPage <= 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={pagination.currentPage >= pagination.totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BottleReturns;
