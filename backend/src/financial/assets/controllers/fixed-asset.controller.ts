import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CreateFixedAssetDto } from "../dto/create-fixed-asset.dto";
import { RunDepreciationDto } from "../dto/run-depreciation.dto";
import { FixedAssetService } from "../services/fixed-asset.service";
import { DepreciationService } from "../services/depreciation.service";

@ApiTags("Fixed Assets")
@Controller(["financial/assets", "assets"])
export class FixedAssetController {
  constructor(
    private readonly fixedAssetService: FixedAssetService,
    private readonly depreciationService: DepreciationService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Purchase a fixed asset" })
  @ApiResponse({ status: 201, description: "Asset created successfully" })
  create(@Body() dto: CreateFixedAssetDto) {
    return this.fixedAssetService.purchaseAsset(dto);
  }

  @Get()
  @ApiOperation({ summary: "List fixed assets" })
  findAll() {
    return this.fixedAssetService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get fixed asset by ID" })
  findOne(@Param("id") id: string) {
    return this.fixedAssetService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update fixed asset" })
  update(
    @Param("id") id: string,
    @Body()
    dto: Partial<{
      assetName: string;
      usefulLife: number;
      depreciationMethod: string;
    }>,
  ) {
    return this.fixedAssetService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete fixed asset (soft delete)" })
  remove(@Param("id") id: string) {
    return this.fixedAssetService.remove(id);
  }

  @Post("depreciation/run")
  @ApiOperation({ summary: "Run depreciation for all fixed assets" })
  @ApiResponse({ status: 200, description: "Depreciation run completed" })
  runDepreciation(@Body() dto: RunDepreciationDto) {
    return this.depreciationService.runMonthlyDepreciation(dto);
  }
}

