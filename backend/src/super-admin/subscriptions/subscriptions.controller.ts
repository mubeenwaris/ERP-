import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from "@nestjs/swagger";
import { SuperAdminJwtAuthGuard } from "../auth/guards/super-admin-jwt-auth.guard";
import { SubscriptionsService } from "./subscriptions.service";
import { CreateSubscriptionDto } from "./dto/create-subscription.dto";
import { UpdateSubscriptionDto } from "./dto/update-subscription.dto";

@ApiTags("Super Admin - Subscriptions")
@Controller("super-admin/subscriptions")
@UseGuards(SuperAdminJwtAuthGuard)
@ApiBearerAuth()
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post()
  @ApiOperation({ summary: "Create a new subscription" })
  @ApiResponse({
    status: 201,
    description: "Subscription created successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  create(@Body() createSubscriptionDto: CreateSubscriptionDto) {
    return this.subscriptionsService.create(createSubscriptionDto);
  }

  @Get()
  @ApiOperation({ summary: "Get all subscriptions" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "tenantId", required: false, type: String })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["ACTIVE", "EXPIRED", "CANCELLED", "SUSPENDED", "PENDING"],
  })
  findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("tenantId") tenantId?: string,
    @Query("status") status?: string,
  ) {
    const pageNum = page && page.trim() !== "" ? Number(page) : undefined;
    const limitNum = limit && limit.trim() !== "" ? Number(limit) : undefined;

    return this.subscriptionsService.findAll({
      page: pageNum,
      limit: limitNum,
      tenantId,
      status,
    });
  }

  @Get(":id")
  @ApiOperation({ summary: "Get subscription by ID" })
  @ApiParam({ name: "id", description: "Subscription ID" })
  @ApiResponse({ status: 200, description: "Subscription found" })
  @ApiResponse({ status: 404, description: "Subscription not found" })
  findOne(@Param("id") id: string) {
    return this.subscriptionsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update subscription" })
  @ApiParam({ name: "id", description: "Subscription ID" })
  @ApiResponse({
    status: 200,
    description: "Subscription updated successfully",
  })
  @ApiResponse({ status: 404, description: "Subscription not found" })
  update(
    @Param("id") id: string,
    @Body() updateSubscriptionDto: UpdateSubscriptionDto,
  ) {
    return this.subscriptionsService.update(id, updateSubscriptionDto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete subscription" })
  @ApiParam({ name: "id", description: "Subscription ID" })
  @ApiResponse({
    status: 200,
    description: "Subscription deleted successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Cannot delete subscription with payments",
  })
  @ApiResponse({ status: 404, description: "Subscription not found" })
  remove(@Param("id") id: string) {
    return this.subscriptionsService.remove(id);
  }

  @Post(":id/cancel")
  @ApiOperation({ summary: "Cancel subscription" })
  @ApiParam({ name: "id", description: "Subscription ID" })
  @ApiResponse({
    status: 200,
    description: "Subscription cancelled successfully",
  })
  cancel(@Param("id") id: string) {
    return this.subscriptionsService.cancel(id);
  }
}
