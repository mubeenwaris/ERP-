import { Controller, Get, Param, Query, Req, UseGuards, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { PayslipService } from "../services/payslip.service";
import { Response } from "express";
import { TenantClient } from "../../common/decorators/tenant-client.decorator";
import { TenantRequest } from "../../common/middleware/tenant-context.middleware";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Payroll - Payslips")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("hr/payroll/payslips")
export class PayslipController {
  constructor(private readonly payslipService: PayslipService) {}

  @Get()
  @RequirePermission("hr.manage_payroll")
  async list(
    @Req() req: AuthenticatedRequest,
    @Query("employeeId") employeeId?: string,
    @Query("year") yearStr?: string,
    @Query("month") monthStr?: string,
  ) {
    const year = yearStr ? Number(yearStr) : undefined;
    const month = monthStr ? Number(monthStr) : undefined;
    return this.payslipService.listPayslips(req.user.tenantId, { employeeId, year, month });
  }

  @Get("payslip-pdf/:employeeId")
  async generatePayslipPDF(
    @TenantClient() tenantClient: any,
    @Req() req: TenantRequest,
    @Res() res: Response,
    @Param("employeeId") employeeId: string,
    @Query("year") yearStr?: string,
    @Query("month") monthStr?: string,
  ) {
    const year = yearStr ? Number(yearStr) : new Date().getFullYear();
    const month = monthStr ? Number(monthStr) : new Date().getMonth() + 1;
    
    try {
      // Find payslip by employee, year, and month first
      const payslip = await tenantClient.payslip.findFirst({
        where: {
          employeeId,
          year,
          month,
          tenantId: req.tenantId,
        },
      });

      if (!payslip) {
        return res.status(404).json({ message: 'Payslip not found' });
      }

      const pdfBuffer = await this.payslipService.generatePayslipPdf(
        req.tenantId,
        payslip.id,
      );
      
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=payslip-${employeeId}-${year}-${month}.pdf`,
      );
      res.send(pdfBuffer);
    } catch (error) {
      console.error('PDF generation error:', error);
      res.status(500).json({ message: 'Failed to generate PDF', error: error.message });
    }
  }
}

