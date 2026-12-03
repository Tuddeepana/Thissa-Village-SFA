-- AlterTable
ALTER TABLE "products" ADD COLUMN "is_returnable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "return_bottle_price" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "bills" ADD COLUMN "bottle_return_total" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "bottle_returns" (
    "id" TEXT NOT NULL,
    "billId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_return_price" DECIMAL(10,2) NOT NULL,
    "total_return" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bottle_returns_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bottle_returns_billId_idx" ON "bottle_returns"("billId");

-- CreateIndex
CREATE INDEX "bottle_returns_productId_idx" ON "bottle_returns"("productId");

-- AddForeignKey
ALTER TABLE "bottle_returns" ADD CONSTRAINT "bottle_returns_billId_fkey" FOREIGN KEY ("billId") REFERENCES "bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bottle_returns" ADD CONSTRAINT "bottle_returns_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
