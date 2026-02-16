import { Module } from "@nestjs/common";
import { BOMController } from "./bom.controller";
import { BOMService } from "./bom.service";
import { BOMRepository } from "./bom.repository";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [BOMController],
  providers: [BOMService, BOMRepository],
  exports: [BOMService],
})
export class BOMModule {}
