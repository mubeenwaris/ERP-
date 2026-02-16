import { Module } from "@nestjs/common";
import { BrokersService } from "./brokers.service";
import { BrokersController } from "./brokers.controller";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [UsersModule],
  controllers: [BrokersController],
  providers: [BrokersService],
  exports: [BrokersService],
})
export class BrokersModule {}
