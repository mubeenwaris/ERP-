import { Module } from "@nestjs/common";
import { BatchesService } from "./batches.service";
import { BatchesController } from "./batches.controller";
import { MasterPrismaModule } from "../master-prisma/master-prisma.module";
import { UsersModule } from "../users/users.module";
import { CommonServicesModule } from "../common/services/common-services.module";

@Module({
  imports: [MasterPrismaModule, UsersModule, CommonServicesModule],
  controllers: [BatchesController],
  providers: [BatchesService],
  exports: [BatchesService],
})
export class BatchesModule {}
