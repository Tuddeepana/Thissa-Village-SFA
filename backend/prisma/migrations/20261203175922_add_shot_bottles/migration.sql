-- CreateEnum
CREATE TYPE "ShotBottleStatus" AS ENUM ('OPEN', 'COMPLETED');

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "is_shot_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shot_selling_price" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "shots_per_bottle" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "shot_bottles" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "shots_per_bottle" INTEGER NOT NULL,
    "shots_sold" INTEGER NOT NULL DEFAULT 0,
    "status" "ShotBottleStatus" NOT NULL DEFAULT 'OPEN',
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "completedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shot_bottles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_shot_items" (
    "id" TEXT NOT NULL,
    "billId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "shotBottleId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "shot_price" DECIMAL(10,2) NOT NULL,
    "total_price" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_shot_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shot_bottles_productId_status_idx" ON "shot_bottles"("productId", "status");

-- CreateIndex
CREATE INDEX "shot_bottles_status_openedAt_idx" ON "shot_bottles"("status", "openedAt" DESC);

-- CreateIndex
CREATE INDEX "bill_shot_items_billId_idx" ON "bill_shot_items"("billId");

-- CreateIndex
CREATE INDEX "bill_shot_items_productId_idx" ON "bill_shot_items"("productId");

-- CreateIndex
CREATE INDEX "bill_shot_items_shotBottleId_idx" ON "bill_shot_items"("shotBottleId");

-- CreateIndex
CREATE INDEX "bills_date_idx" ON "bills"("date");

-- CreateIndex
CREATE INDEX "inventory_productId_createdAt_idx" ON "inventory"("productId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "products_name_idx" ON "products"("name");

-- CreateIndex
CREATE INDEX "products_categoryId_idx" ON "products"("categoryId");

-- AddForeignKey
ALTER TABLE "shot_bottles" ADD CONSTRAINT "shot_bottles_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_shot_items" ADD CONSTRAINT "bill_shot_items_billId_fkey" FOREIGN KEY ("billId") REFERENCES "bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_shot_items" ADD CONSTRAINT "bill_shot_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_shot_items" ADD CONSTRAINT "bill_shot_items_shotBottleId_fkey" FOREIGN KEY ("shotBottleId") REFERENCES "shot_bottles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
