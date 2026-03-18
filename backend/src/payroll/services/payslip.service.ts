import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { PayslipsRepository } from "../repositories/payslips.repository";
import { FactoryReportsService } from "../../factory-reports/factory-reports.service";

@Injectable()
export class PayslipService {
  private readonly logger = new Logger(PayslipService.name);

  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly payslipsRepo: PayslipsRepository,
    private readonly factoryReportsService: FactoryReportsService,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async listPayslips(tenantId: string, filters: { employeeId?: string; year?: number; month?: number }) {
    const prisma = await this.getTenantClient(tenantId);
    return this.payslipsRepo.list(prisma, tenantId, filters);
  }

  async listForEmployee(tenantId: string, employeeId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return this.payslipsRepo.listForEmployee(prisma, tenantId, employeeId);
  }

  async generatePayslipPdf(tenantId: string, id: string) {
    console.log('Generating Payslip PDF for ID:', id);
    
    const prisma = await this.prismaService.getTenantClient(tenantId);
    
    // Find payslip by ID (not employeeId)
    const payslip = await prisma.payslip.findUnique({
      where: { id },
      include: {
        employee: {
          include: {
            department: true,
            position: true,
          },
        },
        payrollEmployee: {
          include: {
            payrollRun: true,
          },
        },
      },
    });

    if (!payslip) {
      throw new NotFoundException('Payslip not found');
    }

    console.log('Found payslip:', payslip);

    // ✅ REUSE FACTORY REPORTS SERVICE PDF GENERATION
    // Create payslip data in the same format as factory reports
    const payslipData = {
      title: 'Payslip',
      data: [
        {
          id: payslip.id,
          employeeName: payslip.employee?.firstName && payslip.employee?.lastName 
            ? `${payslip.employee.firstName} ${payslip.employee.lastName}` 
            : payslip.employee?.firstName || 'N/A',
          employeeCode: payslip.employee?.employeeCode || 'N/A',
          department: payslip.employee?.department?.name || 'N/A',
          position: payslip.employee?.position?.title || 'N/A',
          payPeriod: payslip.payrollEmployee?.payrollRun?.month && payslip.year
            ? `${payslip.year}-${payslip.month.toString().padStart(2, '0')}` 
            : 'N/A',
          grossSalary: payslip.grossSalary || 0,
          deductions: payslip.deductions || 0,
          netSalary: payslip.netSalary || 0,
          generatedDate: new Date().toLocaleDateString(),
        }
      ]
    };

    // Use the same PDF generation pattern as factory reports
    return new Promise((resolve, reject) => {
      const doc = new (require('pdfkit'))({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Header
      doc.fontSize(20).text("PAYSLIP", { align: "center" });
      doc.moveDown();
      doc.fontSize(12).text(`Generated: ${new Date().toLocaleDateString()}`, {
        align: "center",
      });
      doc.moveDown(2);

      // Table header
      const tableTop = doc.y;
      const colWidths = [120, 100, 80, 80, 80, 100];
      const headers = [
        "Employee",
        "Period",
        "Gross",
        "Deductions",
        "Net",
        "Department",
      ];

      doc.fontSize(10).font("Helvetica-Bold");
      let x = 50;
      headers.forEach((header, i) => {
        doc.text(header, x, tableTop);
        x += colWidths[i];
      });

      // Table rows
      doc.font("Helvetica").fontSize(9);
      let y = tableTop + 20;
      payslipData.data.forEach((row) => {
        if (y > 750) {
          doc.addPage();
          y = 50;
        }
        doc.text(row.employeeName.substring(0, 18), 50, y);
        doc.text(row.payPeriod, 170, y);
        doc.text(`$${row.grossSalary.toFixed(2)}`, 270, y);
        doc.text(`$${row.deductions.toFixed(2)}`, 350, y);
        doc.text(`$${row.netSalary.toFixed(2)}`, 430, y);
        doc.text(row.department.substring(0, 12), 530, y);
        y += 20;
      });

      // Additional details section
      y += 20;
      doc.fontSize(12).font("Helvetica-Bold").text("Employee Details:", 50, y);
      y += 20;
      doc.fontSize(9).font("Helvetica");
      
      payslipData.data.forEach((row) => {
        doc.text(`Employee Code: ${row.employeeCode}`, 50, y);
        y += 15;
        doc.text(`Position: ${row.position}`, 50, y);
        y += 15;
        doc.text(`Generated Date: ${row.generatedDate}`, 50, y);
        y += 15;
      });

      doc.end();
    });
  }
}

