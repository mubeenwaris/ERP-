import { Module } from "@nestjs/common";
import { MultiTenantPrismaModule } from "../prisma/multi-tenant-prisma.module";
import { CommonServicesModule } from "../common/services/common-services.module";
import { UsersModule } from "../users/users.module";
import { LeaveTypeController } from "./controllers/leave-type.controller";
import { LeaveBalanceController } from "./controllers/leave-balance.controller";
import { LeaveRequestController } from "./controllers/leave-request.controller";
import { LeaveApprovalController } from "./controllers/leave-approval.controller";
import { LeaveTypeService } from "./services/leave-type.service";
import { LeaveBalanceService } from "./services/leave-balance.service";
import { LeaveRequestService } from "./services/leave-request.service";
import { LeaveApprovalService } from "./services/leave-approval.service";
import { LeaveTypesRepository } from "./repositories/leave-types.repository";
import { LeaveBalancesRepository } from "./repositories/leave-balances.repository";
import { LeaveRequestsRepository } from "./repositories/leave-requests.repository";
import { LeaveApprovalsRepository } from "./repositories/leave-approvals.repository";

@Module({
  imports: [MultiTenantPrismaModule, CommonServicesModule, UsersModule],
  controllers: [
    LeaveTypeController,
    LeaveBalanceController,
    LeaveRequestController,
    LeaveApprovalController,
  ],
  providers: [
    LeaveTypeService,
    LeaveBalanceService,
    LeaveRequestService,
    LeaveApprovalService,
    LeaveTypesRepository,
    LeaveBalancesRepository,
    LeaveRequestsRepository,
    LeaveApprovalsRepository,
  ],
  exports: [LeaveTypeService, LeaveBalanceService, LeaveRequestService, LeaveApprovalService],
})
export class LeaveModule {}

