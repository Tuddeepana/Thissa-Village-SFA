import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { ProductSearch } from "@/components/pos/ProductSearch";
import { BillCart } from "@/components/pos/BillCart";
import { PaymentDialog } from "@/components/pos/PaymentDialog";
import api from "@/api/client";
import { Product, BillItem, BottleReturnItem, Bill, StockWarning } from "@/types/pos";
import { printBillNewWindow } from "@/lib/billPrinter";
import { toast } from "sonner";
import type { MyStockResponse, MyStockTableRow } from '@/types/mystock';
import { Button } from "@/components/ui/button";
import LocalLoader from "@/components/common/LocalLoader";
import { Keyboard } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

const PAGE_SIZE = 50;

const POS = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [bottleReturns, setBottleReturns] = useState<BottleReturnItem[]>([]);
  const [taxRate, setTaxRate] = useState(0);
  const [discountRate, setDiscountRate] = useState(0);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(1); // Reset to first page when searching
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch products from /api/mystock and map to POS Product shape
  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      setLoadingProducts(true);
      try {
        // Detect if search query looks like a barcode (numeric, >= 8 digits)
        const isBarcode = debouncedSearchQuery && /^\d{8,}$/.test(debouncedSearchQuery.trim());

        const res = await api.get<MyStockResponse>('/mystock', {
          params: {
            page,
            pageSize: PAGE_SIZE,
            // Use barcode param if it looks like a barcode, otherwise use productName
            ...(isBarcode
              ? { barcode: debouncedSearchQuery }
              : { productName: debouncedSearchQuery || undefined }
            )
          },
          meta: { showLoader: 'local', loaderKey: 'pos-products' }
        });
        if (cancelled) return;
        const rows: MyStockTableRow[] = res.data.tableResponse?.data ?? [];
        const mapped: Product[] = rows.map((r) => ({
          id: r.productId,
          name: r.productName,
          category: r.category?.name ?? '',
          price: r.sellingPrice ?? 0,
          cost: r.sellingPrice ?? 0,
          stock: r.availableQuantity,
          minStock: r.minStock ?? 0,
          bottleVolume: r.bottle_size ?? undefined,
          isReturnable: Boolean(r.isReturnable),
          returnBottlePrice: r.returnBottlePrice ?? 0,
          isShotEnabled: Boolean(r.isShotEnabled),
          shotsPerBottle: r.shotsPerBottle ?? 0,
          shotSellingPrice: r.shotSellingPrice ?? 0,
          barcode: r.barcode ?? undefined,
          image: undefined,
          description: undefined,
          createdAt: r.lastUpdatedAt ? new Date(r.lastUpdatedAt) : new Date(),
          updatedAt: r.lastUpdatedAt ? new Date(r.lastUpdatedAt) : new Date(),
          source: 'bar',
        }));
        setProducts(mapped);
        const pagination = res.data.tableResponse?.pagination;
        setTotalPages(pagination?.totalPages ?? 1);
      } catch (err) {
        console.error('Failed to load products for POS', err);
        toast.error('Failed to load bar items');
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    };
    fetchProducts();
    return () => { cancelled = true; };
  }, [page, debouncedSearchQuery]);

  // Get the current list of products to display
  const displayProducts = useMemo(() => {
    return products;
  }, [products]);

  // Calculate totals
  const subtotal = useMemo(() => {
    return billItems.reduce((sum, item) => sum + item.subtotal, 0);
  }, [billItems]);

  const tax = useMemo(() => {
    return (subtotal * taxRate) / 100;
  }, [subtotal, taxRate]);

  const discount = useMemo(() => {
    return (subtotal * discountRate) / 100;
  }, [subtotal, discountRate]);

  const bottleReturnTotal = useMemo(() => {
    return bottleReturns.reduce((sum, item) => sum + item.subtotal, 0);
  }, [bottleReturns]);

  const total = useMemo(() => {
    return subtotal + tax - discount - bottleReturnTotal;
  }, [subtotal, tax, discount, bottleReturnTotal]);

  // Check for stock warnings
  const stockWarnings = useMemo(() => {
    const warnings: StockWarning[] = [];
    for (const item of billItems) {
      if (item.product.stock <= item.product.minStock) {
        warnings.push({
          product: item.product,
          currentStock: item.product.stock,
          minStock: item.product.minStock,
          requestedQuantity: item.quantity,
        });
      }
    }
    return warnings;
  }, [billItems]);

  // Show low stock warning on mount
  useEffect(() => {
    if (stockWarnings.length > 0) {
      toast.warning(`${stockWarnings.length} item(s) have low stock!`, {
        description: stockWarnings
          .map((w) => `${w.product.name}: ${w.currentStock} units`)
          .join(", "),
      });
    }
  }, [stockWarnings]);

  // Handler functions
  const handleCompleteBill = useCallback(() => {
    if (billItems.length === 0 && bottleReturns.length === 0) {
      toast.error("Add items or bottle returns to the bill first!");
      return;
    }
    setIsPaymentDialogOpen(true);
  }, [billItems.length, bottleReturns.length]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input, textarea, or select
      const target = e.target as HTMLElement;
      const isInputField = target.tagName === 'INPUT' ||
                          target.tagName === 'TEXTAREA' ||
                          target.tagName === 'SELECT' ||
                          target.isContentEditable;

      // Allow shortcuts only if not in payment dialog and not typing in input fields
      if (isPaymentDialogOpen || isInputField) return;

      const key = e.key.toLowerCase();

      switch (key) {
        case 'b':
          // Navigate to Bills page
          e.preventDefault();
          navigate('/bills');
          toast.info('Navigating to Bills page...');
          break;

        case 's':
          // Focus on search bar
          e.preventDefault();
          searchInputRef.current?.focus();
          toast.info('Search bar focused');
          break;

        case 't':
          // Toggle tax (cycle through 0%, 5%, 10%, 15%)
          e.preventDefault();
          setTaxRate((prev) => {
            const rates = [0, 5, 10, 15];
            const currentIndex = rates.indexOf(prev);
            const nextIndex = (currentIndex + 1) % rates.length;
            const newRate = rates[nextIndex];
            toast.info(`Tax rate set to ${newRate}%`);
            return newRate;
          });
          break;

        case 'c':
          // Complete bill (open payment dialog)
          e.preventDefault();
          handleCompleteBill();
          break;

        case 'm':
          // Open payment dialog for payment method selection
          e.preventDefault();
          if (billItems.length > 0 || bottleReturns.length > 0) {
            setIsPaymentDialogOpen(true);
            toast.info('Payment dialog opened');
          } else {
            toast.error('Add items or bottle returns to the bill first!');
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [navigate, isPaymentDialogOpen, billItems.length, bottleReturns.length, handleCompleteBill]);

  const handleAddProduct = (product: Product) => {
    // Only check stock for bar items
    if (product.stock === 0) {
      toast.error("Product is out of stock!");
      return;
    }

    const existingItem = billItems.find((item) => item.product.id === product.id && !item.isShot);

    if (existingItem) {
      // Check if we can add more
      if (existingItem.quantity >= product.stock) {
        toast.error("Cannot add more than available stock!");
        return;
      }
      handleUpdateQuantity(product.id, existingItem.quantity + 1, false);
    } else {
      // Add new item
      const newItem: BillItem = {
        product,
        quantity: 1,
        subtotal: product.price,
        isShot: false,
      };
      setBillItems([...billItems, newItem]);
      toast.success(`${product.name} added to bill`);
    }
  };

  const handleAddShot = (product: Product) => {
    if (!product.isShotEnabled || !product.shotSellingPrice) {
      toast.error("Shot selling is not configured for this product");
      return;
    }

    const shotPrice = Number(product.shotSellingPrice);
    const existingShot = billItems.find((item) => item.product.id === product.id && item.isShot);

    if (existingShot) {
      handleUpdateQuantity(product.id, existingShot.quantity + 1, true);
    } else {
      const newItem: BillItem = {
        product,
        quantity: 1,
        subtotal: shotPrice,
        isShot: true,
      };
      setBillItems([...billItems, newItem]);
      toast.success(`${product.name} (Shot) added to bill`);
    }
  };

  const handleUpdateQuantity = (productId: string, newQuantity: number, isShot = false) => {
    if (newQuantity < 1) return;

    const item = billItems.find((item) => item.product.id === productId && Boolean(item.isShot) === isShot);
    if (!item) return;

    // Only check stock for whole-bottle bar items (shots are tracked via open shot bottles)
    if (!isShot && item.product.source === 'bar' && newQuantity > item.product.stock) {
      toast.error("Cannot exceed available stock!");
      return;
    }

    const unitPrice = isShot ? Number(item.product.shotSellingPrice ?? item.product.price) : item.product.price;

    setBillItems(
      billItems.map((item) =>
        item.product.id === productId && Boolean(item.isShot) === isShot
          ? {
              ...item,
              quantity: newQuantity,
              subtotal: unitPrice * newQuantity,
            }
          : item
      )
    );
  };

  const handleRemoveItem = (productId: string, isShot = false) => {
    setBillItems(billItems.filter((item) => !(item.product.id === productId && Boolean(item.isShot) === isShot)));
    toast.info("Item removed from bill");
  };

  const handleAddBottleReturn = (product: Product) => {
    const defaultPrice = Number(product.returnBottlePrice ?? 0);
    const existing = bottleReturns.find((br) => br.product.id === product.id);
    if (existing) {
      handleUpdateBottleReturnQuantity(product.id, existing.quantity + 1);
    } else {
      const newReturn: BottleReturnItem = {
        product,
        quantity: 1,
        unitReturnPrice: defaultPrice,
        defaultReturnPrice: defaultPrice,
        subtotal: defaultPrice,
      };
      setBottleReturns([...bottleReturns, newReturn]);
      toast.success(`Added empty bottle return: ${product.name}`);
    }
  };

  const handleUpdateBottleReturnQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setBottleReturns(
      bottleReturns.map((br) =>
        br.product.id === productId
          ? {
              ...br,
              quantity: newQuantity,
              subtotal: br.unitReturnPrice * newQuantity,
            }
          : br
      )
    );
  };

  const handleUpdateBottleReturnPrice = (productId: string, newPrice: number) => {
    const safePrice = Number.isNaN(newPrice) || newPrice < 0 ? 0 : newPrice;
    setBottleReturns(
      bottleReturns.map((br) =>
        br.product.id === productId
          ? {
              ...br,
              unitReturnPrice: safePrice,
              subtotal: safePrice * br.quantity,
            }
          : br
      )
    );
  };

  const handleRemoveBottleReturn = (productId: string) => {
    setBottleReturns(bottleReturns.filter((br) => br.product.id !== productId));
    toast.info("Bottle return removed");
  };

  const handleClearBill = () => {
    if (billItems.length === 0 && bottleReturns.length === 0) return;
    setBillItems([]);
    setBottleReturns([]);
    setDiscountRate(0);
    toast.info("Bill cleared");
  };

  const handleConfirmPayment = (
    paymentMethod: 'cash' | 'card' | 'credit' | 'other',
    amountPaid: number,
    customerName?: string,
    customerPhone?: string,
    creditDescription?: string
  ) => {
    // Set loading state
    setIsProcessingPayment(true);

    const now = new Date();
    const change = paymentMethod === 'credit' ? 0 : amountPaid - total;
    // Bill number is generated by backend (B-000000000001 style)
    const billNumber = '';
    const cashierName = (() => {
      try {
        const raw = localStorage.getItem('authUser');
        if (!raw) return 'Cashier';
        const user = JSON.parse(raw);
        return user?.name ?? 'Cashier';
      } catch {
        return 'Cashier';
      }
    })();

    // Build payload for backend
    const payload = {
      date: now.toISOString(),
      payment_method: paymentMethod.toUpperCase(),
      customer_name: customerName ?? null,
      total: Number(total.toFixed(2)),
      cashier_name: cashierName,
      item_count: billItems.length,
      credit_note: creditDescription ?? null,
      cash_given: Number(amountPaid.toFixed(2)),
      balance_given: Number(change.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      bottle_return_total: Number(bottleReturnTotal.toFixed(2)),
      items: billItems
        .filter((bi) => !bi.isShot)
        .map((bi) => ({
          productId: bi.product.id,
          quantityMoved: bi.quantity,
        })),
      shotItems: billItems
        .filter((bi) => bi.isShot)
        .map((bi) => ({
          productId: bi.product.id,
          quantity: bi.quantity,
          shotPrice: Number((bi.product.shotSellingPrice ?? bi.product.price).toFixed(2)),
        })),
      bottleReturns: bottleReturns.map((br) => ({
        productId: br.product.id,
        quantity: br.quantity,
        unitReturnPrice: Number(br.unitReturnPrice.toFixed(2)),
      })),
    };

    // Call backend to persist bill and create inventory movements
    api
      .post('/bills', payload)
      .then((res) => {
        const createdBillNumber = res?.data?.data?.bill?.bill_number || res?.data?.data?.billNumber || res?.data?.data?.bill_number || billNumber;
        // Update stock levels locally
        const updatedProducts = products.map((product) => {
          const billItem = billItems.find((item) => item.product.id === product.id && !item.isShot);
          if (billItem) {
            const newStock = product.stock - billItem.quantity;
            return {
              ...product,
              stock: newStock,
              updatedAt: now,
            };
          }
          return product;
        });
        setProducts(updatedProducts);

        completeBillProcess(createdBillNumber, now, paymentMethod, amountPaid, change, customerName, customerPhone, creditDescription, updatedProducts);
      })
      .catch((err) => {
        console.error('Failed to complete bill', err);
        const msg = err?.response?.data?.message ?? 'Failed to complete bill';
        toast.error(msg);
        // Reset loading state on error
        setIsProcessingPayment(false);
      });
  };

  const completeBillProcess = (
    billNumber: string,
    now: Date,
    paymentMethod: 'cash' | 'card' | 'credit' | 'other',
    amountPaid: number,
    change: number,
    customerName?: string,
    customerPhone?: string,
    creditDescription?: string,
    updatedProducts?: Product[]
  ) => {
    // Prepare printable bill object
    const bill: Bill = {
      id: billNumber,
      items: billItems,
      subtotal,
      tax,
      taxRate,
      discount,
      discountRate,
      bottleReturns,
      bottleReturnTotal,
      total,
      customerName,
      customerPhone,
      paymentMethod,
      amountPaid,
      change,
      creditDescription,
      createdAt: now,
    };
    printBillNewWindow(bill);

    // Clear bill & close dialog
    setBillItems([]);
    setBottleReturns([]);
    setDiscountRate(0);
    setIsPaymentDialogOpen(false);
    // Reset loading state after bill preview opens
    setIsProcessingPayment(false);

    toast.success('Bill completed successfully!', {
      description: `Bill #${billNumber} - Total: Rs. ${total.toFixed(2)}`,
    });

    // Show low stock warnings after completing bill
    if (updatedProducts) {
      setTimeout(() => {
        const lowStockProducts = updatedProducts.filter(
          (p) => p.stock > 0 && p.stock <= p.minStock
        );
        if (lowStockProducts.length > 0) {
          toast.warning(`${lowStockProducts.length} product(s) are now low in stock!`, {
            description: lowStockProducts
              .slice(0, 3)
              .map((p) => `${p.name}: ${p.stock} units`)
              .join(', '),
          });
        }
      }, 1000);
    }
  };

  return (
    <div className="space-y-2 md:space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-foreground">POS System</h1>
          <p className="text-xs md:text-sm lg:text-base text-muted-foreground">
            Fast and efficient point of sale
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-xs md:text-sm">
              <Keyboard className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2" />
              Shortcuts
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Keyboard Shortcuts</DialogTitle>
              <DialogDescription>
                Use these keyboard shortcuts to navigate and work faster in the POS system
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">B</Badge>
                <p className="text-sm">Navigate to <strong>Bills</strong> page</p>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">S</Badge>
                <p className="text-sm">Focus on <strong>Search</strong> bar</p>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">↑ ↓ ← →</Badge>
                <p className="text-sm">Navigate through <strong>products</strong> in all directions (2D grid navigation)</p>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">Enter</Badge>
                <p className="text-sm">Add selected <strong>product to cart</strong> (when product is highlighted)</p>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">T</Badge>
                <p className="text-sm">Toggle <strong>Tax</strong> rate (cycles: 0%, 5%, 10%, 15%)</p>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">C</Badge>
                <p className="text-sm"><strong>Complete</strong> bill (open payment dialog)</p>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                <Badge variant="secondary" className="justify-center text-lg font-mono">M</Badge>
                <p className="text-sm">Open payment <strong>Method</strong> selection dialog</p>
              </div>
            </div>
            <div className="text-xs text-muted-foreground pt-2 border-t">
              <p>💡 Tip: Use arrow keys (↑↓←→) after focusing search bar (press S) to navigate products like a 2D grid. Press Enter to add highlighted product to cart.</p>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 md:gap-4">
        {/* Product Search - Takes 2 columns on large screens */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-2 md:p-4">
              <div className="flex items-center justify-between mb-2 md:mb-3">
                <div className="text-xs md:text-sm text-muted-foreground">
                  Showing Bar items - Page {page} of {totalPages}
                </div>
                <div className="flex items-center gap-1 md:gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="text-xs md:text-sm h-7 md:h-9 px-2 md:px-4">Prev</Button>
                  <Button size="sm" variant="outline" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="text-xs md:text-sm h-7 md:h-9 px-2 md:px-4">Next</Button>
                </div>
              </div>
              <LocalLoader loaderKey="pos-products">
                <ProductSearch
                  ref={searchInputRef}
                  products={displayProducts}
                  onAddProduct={handleAddProduct}
                  onAddShot={handleAddShot}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                />
              </LocalLoader>
              {loadingProducts && <p className="text-xs text-muted-foreground mt-2">Loading products...</p>}
            </CardContent>
          </Card>
        </div>

        {/* Bill Cart - Takes 1 column on large screens */}
        <div className="lg:col-span-1">
          <BillCart
            items={billItems}
            bottleReturns={bottleReturns}
            returnableProducts={products.filter((p) => p.isReturnable)}
            subtotal={subtotal}
            tax={tax}
            taxRate={taxRate}
            discount={discount}
            discountRate={discountRate}
            bottleReturnTotal={bottleReturnTotal}
            total={total}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onAddBottleReturn={handleAddBottleReturn}
            onUpdateBottleReturnQuantity={handleUpdateBottleReturnQuantity}
            onUpdateBottleReturnPrice={handleUpdateBottleReturnPrice}
            onRemoveBottleReturn={handleRemoveBottleReturn}
            onUpdateTaxRate={setTaxRate}
            onUpdateDiscountRate={setDiscountRate}
            onClearBill={handleClearBill}
            onCompleteBill={handleCompleteBill}
            stockWarnings={stockWarnings}
          />
        </div>
      </div>

      {/* Payment Dialog */}
      <PaymentDialog
        open={isPaymentDialogOpen}
        onOpenChange={setIsPaymentDialogOpen}
        total={total}
        isLoading={isProcessingPayment}
        onConfirmPayment={handleConfirmPayment}
      />
    </div>
  );
};

export default POS;
