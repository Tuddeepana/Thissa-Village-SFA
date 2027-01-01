"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Loader2 } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { useDebounce } from "@/hooks/use-debounce"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { productService } from "@/api/services/productService"
import type { Product } from "@/types/product.types"

export interface InvoiceProductComboboxProps {
  value?: string
  selectedProduct?: Product | null
  onValueChange: (productId: string, product?: Product) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  className?: string
  disabled?: boolean
}

export function InvoiceProductCombobox({
  value,
  selectedProduct,
  onValueChange,
  placeholder = "Choose a product",
  searchPlaceholder = "Search product by name, barcode, or unit...",
  emptyText = "No product found.",
  className,
  disabled = false,
}: InvoiceProductComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const debouncedSearch = useDebounce(search, 250)

  const { data: products = [], isLoading, isError } = useQuery({
    queryKey: ["products-combobox", debouncedSearch],
    queryFn: async () => {
      const res = await productService.list({
        search: debouncedSearch.trim() || undefined,
        noPagination: true,
      })
      return res.items
    },
    enabled: open,
    staleTime: 10_000,
  })

  const matchedInList = React.useMemo(
    () => (value ? products.find((p) => p.id === value) : undefined),
    [products, value]
  )
  const activeProduct = matchedInList ?? (selectedProduct?.id === value ? selectedProduct : undefined)

  return (
    <Popover modal={true} open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between font-normal", !value && "text-muted-foreground", className)}
          disabled={disabled}
        >
          <span className="truncate">
            {activeProduct
              ? `${activeProduct.name}${activeProduct.unit_type ? ` (${activeProduct.unit_type})` : ""}`
              : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            className="h-9"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList onWheel={(e) => e.stopPropagation()}>
            {isLoading ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            ) : isError ? (
              <div className="py-6 text-center text-sm text-destructive">
                Failed to load products.
              </div>
            ) : (
              <CommandEmpty>{emptyText}</CommandEmpty>
            )}
            <CommandGroup>
              {!isLoading &&
                !isError &&
                products.map((product) => (
                  <CommandItem
                    key={product.id}
                    value={product.id}
                    onSelect={() => {
                      onValueChange(product.id, product)
                      setOpen(false)
                      setSearch("")
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 shrink-0",
                        value === product.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate">{product.name}</span>
                    {product.unit_type && (
                      <span className="ml-2 text-xs text-muted-foreground shrink-0">
                        ({product.unit_type})
                      </span>
                    )}
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

