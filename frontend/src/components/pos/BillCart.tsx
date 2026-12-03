import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Minus, Plus, AlertTriangle, RotateCcw } from "lucide-react";
import { BillItem, BottleReturnItem, Product, StockWarning } from "@/types/pos";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DeleteButton } from "@/components/common";

interface BillCartProps {
  items: BillItem[];
  bottleReturns: BottleReturnItem[];
  returnableProducts: Product[];
  subtotal: number;
  tax: number;
  taxRate: number;
  discount: number;
  discountRate: number;
  bottleReturnTotal: number;
  total: number;
  onUpdateQuantity: (itemId: string, newQuantity: number, isShot?: boolean) => void;
  onRemoveItem: (itemId: string, isShot?: boolean) => void;
  onAddBottleReturn: (product: Product) => void;
  onUpdateBottleReturnQuantity: (productId: string, newQuantity: number) => void;
  onUpdateBottleReturnPrice: (productId: string, newPrice: number) => void;
  onRemoveBottleReturn: (productId: string) => void;
  onUpdateTaxRate: (rate: number) => void;
  onUpdateDiscountRate: (rate: number) => void;
  onClearBill: () => void;
  onCompleteBill: () => void;
  stockWarnings: StockWarning[];
}

export function BillCart({
  items,
  bottleReturns,
  returnableProducts,
  subtotal,
  tax,
  taxRate,
  discount,
  discountRate,
  bottleReturnTotal,
  total,
  onUpdateQuantity,
  onRemoveItem,
  onAddBottleReturn,
  onUpdateBottleReturnQuantity,
  onUpdateBottleReturnPrice,
  onRemoveBottleReturn,
  onUpdateTaxRate,
  onUpdateDiscountRate,
  onClearBill,
  onCompleteBill,
  stockWarnings,
}: BillCartProps) {
  const hasAnyEntry = items.length > 0 || bottleReturns.length > 0;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="p-3 md:p-6">
        <CardTitle className="flex justify-between items-center text-base md:text-lg">
          <div className="flex items-center gap-2">
            <span>Current Bill</span>
          </div>
          {hasAnyEntry && (
            <Button variant="ghost" size="sm" onClick={onClearBill} className="text-xs md:text-sm h-7 md:h-9">
              Clear All
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-3 md:p-6 pt-0">
        {/* Stock Warnings */}
        {stockWarnings.length > 0 && (
          <Alert variant="destructive" className="mb-3 md:mb-4">
            <AlertTriangle className="h-3 w-3 md:h-4 md:w-4" />
            <AlertDescription className="text-xs md:text-sm">
              <strong>Low Stock Warning:</strong>
              <ul className="mt-1 md:mt-2 space-y-0.5 md:space-y-1">
                {stockWarnings.map((warning, index) => (
                  <li key={index} className="text-xs md:text-sm">
                    {warning.product.name}: Only {warning.currentStock} units
                    available (Min: {warning.minStock})
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Bill Items */}
        <div className="flex-1 overflow-y-auto space-y-1.5 md:space-y-2 mb-3 md:mb-4 pr-1">
          {items.length === 0 ? (
            <div className="text-center text-muted-foreground py-6 md:py-8 text-xs md:text-sm">
              No items added yet
            </div>
          ) : (
            items.map((item) => {
              const unitPrice = item.isShot
                ? (item.product.shotSellingPrice ?? item.product.price)
                : item.product.price;
              const isMaxBottleStock = !item.isShot && item.quantity >= item.product.stock;
              return (
              <div
                key={`${item.product.id}-${item.isShot ? 'shot' : 'bottle'}`}
                className="border rounded-lg p-2 md:p-3 space-y-1.5 md:space-y-2"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 md:gap-2 mb-0.5 md:mb-1">
                      <h4 className="font-medium text-xs md:text-sm">{item.product.name}</h4>
                      {item.isShot && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          SHOT
                        </Badge>
                      )}
                    </div>
                    <p className="text-[10px] md:text-xs text-muted-foreground">
                      Rs. {unitPrice.toFixed(2)} {item.isShot ? "per shot" : "each"}
                    </p>
                  </div>
                  <DeleteButton
                    onDelete={() => onRemoveItem(item.product.id, item.isShot)}
                    itemName={item.isShot ? `${item.product.name} (Shot)` : item.product.name}
                  />
                </div>

                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        onUpdateQuantity(item.product.id, item.quantity - 1, item.isShot)
                      }
                      disabled={item.quantity <= 1}
                      className="h-6 w-6 md:h-7 md:w-7 p-0"
                    >
                      <Minus className="h-2.5 w-2.5 md:h-3 md:w-3" />
                    </Button>
                    <span className="w-8 md:w-12 text-center font-medium text-xs md:text-sm">
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        onUpdateQuantity(item.product.id, item.quantity + 1, item.isShot)
                      }
                      disabled={isMaxBottleStock}
                      className="h-6 w-6 md:h-7 md:w-7 p-0"
                    >
                      <Plus className="h-2.5 w-2.5 md:h-3 md:w-3" />
                    </Button>
                  </div>
                  <span className="font-bold text-xs md:text-sm">
                    Rs. {item.subtotal.toFixed(2)}
                  </span>
                </div>

                {isMaxBottleStock && (
                  <p className="text-[10px] md:text-xs text-red-500">Max stock reached</p>
                )}

                {!item.isShot && item.product.isReturnable && (
                  <div className="pt-1 flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-6 text-[10px] md:text-xs px-2"
                      onClick={() => onAddBottleReturn(item.product)}
                    >
                      <RotateCcw className="h-3 w-3 mr-1" />
                      Return Empty (Rs. {(item.product.returnBottlePrice ?? 0).toFixed(2)})
                    </Button>
                  </div>
                )}
              </div>
              );
            })
          )}
        </div>

        {/* Empty Bottle Returns Section */}
        <div className="border-t pt-3 mb-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs md:text-sm font-semibold flex items-center gap-1.5">
              <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
              Empty Bottle Returns
            </Label>
            {returnableProducts.length > 0 && (
              <Select
                value=""
                onValueChange={(productId) => {
                  const found = returnableProducts.find((p) => p.id === productId);
                  if (found) onAddBottleReturn(found);
                }}
              >
                <SelectTrigger className="w-[170px] h-7 md:h-8 text-xs">
                  <SelectValue placeholder="+ Add Return Bottle" />
                </SelectTrigger>
                <SelectContent>
                  {returnableProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id} className="text-xs">
                      {p.name} (Rs. {(p.returnBottlePrice ?? 0).toFixed(2)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {bottleReturns.length > 0 && (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {bottleReturns.map((br) => {
                const isModified = br.unitReturnPrice !== br.defaultReturnPrice;
                return (
                  <div
                    key={br.product.id}
                    className="border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-lg p-2 space-y-1.5"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-xs md:text-sm">{br.product.name}</span>
                          {isModified && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0">
                              Edited
                            </Badge>
                          )}
                        </div>
                      </div>
                      <DeleteButton
                        onDelete={() => onRemoveBottleReturn(br.product.id)}
                        itemName={`${br.product.name} bottle return`}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onUpdateBottleReturnQuantity(br.product.id, br.quantity - 1)
                          }
                          disabled={br.quantity <= 1}
                          className="h-6 w-6 p-0"
                        >
                          <Minus className="h-2.5 w-2.5" />
                        </Button>
                        <span className="w-7 text-center font-medium text-xs">
                          {br.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onUpdateBottleReturnQuantity(br.product.id, br.quantity + 1)
                          }
                          className="h-6 w-6 p-0"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-[10px] md:text-xs text-muted-foreground">Rs.</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={br.unitReturnPrice}
                          onChange={(e) =>
                            onUpdateBottleReturnPrice(
                              br.product.id,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-20 h-6 md:h-7 text-xs px-1.5"
                          title="Manually adjust return price per bottle"
                        />
                        {isModified && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 px-1 text-[10px]"
                            title={`Reset to default Rs. ${br.defaultReturnPrice.toFixed(2)}`}
                            onClick={() =>
                              onUpdateBottleReturnPrice(br.product.id, br.defaultReturnPrice)
                            }
                          >
                            Reset
                          </Button>
                        )}
                      </div>

                      <span className="font-bold text-xs md:text-sm text-emerald-600">
                        - Rs. {br.subtotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Calculation Section */}
        {hasAnyEntry && (
          <div className="space-y-2.5 md:space-y-4 border-t pt-3 md:pt-4">
            {/* Tax Rate */}
            <div className="flex items-center gap-1.5 md:gap-2">
              <Label htmlFor="taxRate" className="text-xs md:text-sm w-16 md:w-20">
                Tax %:
              </Label>
              <Input
                id="taxRate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={taxRate}
                onChange={(e) =>
                  onUpdateTaxRate(parseFloat(e.target.value) || 0)
                }
                className="w-16 md:w-20 text-xs md:text-sm h-7 md:h-9"
              />
              <span className="text-xs md:text-sm text-muted-foreground flex-1 text-right">
                Rs. {tax.toFixed(2)}
              </span>
            </div>

            {/* Discount Rate */}
            <div className="flex items-center gap-1.5 md:gap-2">
              <Label htmlFor="discountRate" className="text-xs md:text-sm w-16 md:w-20">
                Discount %:
              </Label>
              <Input
                id="discountRate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={discountRate}
                onChange={(e) =>
                  onUpdateDiscountRate(parseFloat(e.target.value) || 0)
                }
                className="w-16 md:w-20 text-xs md:text-sm h-7 md:h-9"
              />
              <span className="text-xs md:text-sm text-muted-foreground flex-1 text-right">
                Rs. {discount.toFixed(2)}
              </span>
            </div>

            <Separator />

            {/* Totals */}
            <div className="space-y-1.5 md:space-y-2">
              <div className="flex justify-between text-xs md:text-sm">
                <span className="text-muted-foreground">Subtotal:</span>
                <span>Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs md:text-sm">
                <span className="text-muted-foreground">Tax:</span>
                <span>Rs. {tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs md:text-sm">
                <span className="text-muted-foreground">Discount:</span>
                <span className="text-green-600">- Rs. {discount.toFixed(2)}</span>
              </div>
              {bottleReturnTotal > 0 && (
                <div className="flex justify-between text-xs md:text-sm">
                  <span className="text-muted-foreground">Empty Bottle Return:</span>
                  <span className="text-emerald-600 font-medium">
                    - Rs. {bottleReturnTotal.toFixed(2)}
                  </span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-base md:text-lg font-bold">
                <span>{total < 0 ? "Cash Refund Due:" : "Total:"}</span>
                <span className={total < 0 ? "text-amber-600" : "text-primary"}>
                  Rs. {Math.abs(total).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Complete Bill Button */}
            <Button
              className="w-full text-xs md:text-sm h-9 md:h-10"
              size="lg"
              onClick={onCompleteBill}
              disabled={!hasAnyEntry}
            >
              {total < 0 ? "Complete Refund" : "Complete Bill"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
