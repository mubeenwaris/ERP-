import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { PositionService } from "../services/position.service";
import { CreatePositionDto } from "../dto/create-position.dto";
import { UpdatePositionDto } from "../dto/update-position.dto";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    tenantId: string;
  };
}

@ApiTags("HR Core - Positions")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/core/positions")
export class PositionController {
  constructor(private readonly positionService: PositionService) {}

  @Get()
  @RequirePermission("hr.view")
  async listPositions(@Req() req: AuthenticatedRequest) {
    const tenantId = req.user.tenantId;
    return this.positionService.listPositions(tenantId);
  }

  @Get(":id")
  @RequirePermission("hr.view")
  async getPosition(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    const tenantId = req.user.tenantId;
    return this.positionService.getPosition(tenantId, id);
  }

  @Post()
  @RequirePermission("hr.manage_employees")
  async createPosition(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreatePositionDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.positionService.createPosition(tenantId, dto, userId);
  }

  @Patch(":id")
  @RequirePermission("hr.manage_employees")
  async updatePosition(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: UpdatePositionDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.positionService.updatePosition(tenantId, id, dto, userId);
  }

  @Delete(":id")
  @RequirePermission("hr.manage_employees")
  async deletePosition(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    const tenantId = req.user.tenantId;
    await this.positionService.deletePosition(tenantId, id);
    return { success: true };
  }
}

