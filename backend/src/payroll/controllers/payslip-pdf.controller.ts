import { Controller, Get, Param, Query, UseGuards, Res, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { PayslipService } from "../services/payslip.service";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { Response } from "express";
import { TenantRequest } from "../../common/middleware/tenant-context.middleware";

@ApiTags("HR Payroll - Payslip PDF")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/payroll/payslips-pdf")
export class PayslipPdfController {
  constructor(
    private readonly payslipService: PayslipService,
    private readonly prismaService: MultiTenantPrismaService,
  ) {}

  @Get(":employeeId")
  @ApiOperation({ summary: "Download payslip as PDF" })
  @ApiResponse({ status: 200, description: "PDF generated successfully" })
  @RequirePermission("hr.manage_payroll")
  async generatePayslipPDF(
    @Req() req: TenantRequest,
    @Res() res: Response,
    @Param("employeeId") employeeId: string,
    @Query("year") yearStr?: string,
    @Query("month") monthStr?: string,
  ) {
    try {
      console.log('Generating payslip PDF for employee:', employeeId);
      
      const year = yearStr ? Number(yearStr) : new Date().getFullYear();
      const month = monthStr ? Number(monthStr) : new Date().getMonth() + 1;
      
      // Find payslip by employee, year, and month
      const prisma = await this.prismaService.getTenantClient(req.tenantId);
      const payslip = await prisma.payslip.findFirst({
        where: {
          employeeId,
          year,
          month,
          tenantId: req.tenantId,
        },
      });

      if (!payslip) {
        console.log('Payslip not found for:', { employeeId, year, month });
        return res.status(404).json({ message: 'Payslip not found for specified period' });
      }

      const pdfBuffer = await this.payslipService.generatePayslipPdf(
        req.tenantId,
        payslip.id,
      );
      
      // ✅ SAME RESPONSE FORMAT AS FACTORY REPORTS
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename=payslip-${employeeId}-${year}-${month}.pdf`,
      });
      
      res.end(pdfBuffer);
    } catch (error) {
      console.error('PDF generation error:', error);
      res.status(500).json({ message: 'Failed to generate PDF', error: error.message });
    }
  }
}
