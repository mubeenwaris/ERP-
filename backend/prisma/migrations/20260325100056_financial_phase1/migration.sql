-- AlterTable
ALTER TABLE "_FactoryReceivingToPlant" ADD CONSTRAINT "_FactoryReceivingToPlant_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_FactoryReceivingToPlant_AB_unique";

-- AlterTable
ALTER TABLE "_MaterialTransferToPlant" ADD CONSTRAINT "_MaterialTransferToPlant_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_MaterialTransferToPlant_AB_unique";
