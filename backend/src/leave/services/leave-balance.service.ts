import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { AdjustLeaveBalanceDto } from "../dto/leave-balance.dto";
import { LeaveBalancesRepository } from "../repositories/leave-balances.repository";

@Injectable()
export class LeaveBalanceService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly repo: LeaveBalancesRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async getEmployeeBalances(tenantId: string, employeeId: string, year?: number) {
    const prisma = await this.getTenantClient(tenantId);
    const y = year ?? new Date().getFullYear();
    
    // Get stored balances
    const balances = await this.repo.listForEmployee(prisma, tenantId, employeeId, y);
    
    // Calculate used days from approved leave requests for each balance
    const balancesWithCalculatedUsed = await Promise.all(
      balances.map(async (balance: any) => {
        // Count total days from approved leave requests for this leave type and year
        const approvedRequests = await prisma.leaveRequest.findMany({
          where: {
            employeeId: employeeId,
            leaveTypeId: balance.leaveTypeId,
            status: 'APPROVED',
            startDate: {
              gte: new Date(`${y}-01-01`),
              lte: new Date(`${y}-12-31`)
            }
          },
          select: {
            totalDays: true
          }
        });
        
        const calculatedUsedDays = approvedRequests.reduce((sum: number, req: any) => sum + req.totalDays, 0);
        const calculatedRemainingDays = Math.max(0, balance.totalDays - calculatedUsedDays);
        
        return {
          ...balance,
          usedDays: calculatedUsedDays,
          remainingDays: calculatedRemainingDays
        };
      })
    );
    
    return balancesWithCalculatedUsed;
  }

  async initializeYear(tenantId: string, year: number, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const leaveTypes = await prisma.leaveType.findMany({ where: { tenantId } });
    const employees = await prisma.employee.findMany({ select: { id: true } });

    const results: any[] = [];
    for (const e of employees) {
      for (const lt of leaveTypes) {
        const total = lt.maxDaysPerYear ?? 0;
        const row = await this.repo.upsert(prisma, tenantId, e.id, lt.id, year, {
          totalDays: total,
          usedDays: 0,
          remainingDays: total,
          createdById: userId,
        });
        results.push(row);
      }
    }

    return { count: results.length, data: results };
  }

  async adjust(tenantId: string, dto: AdjustLeaveBalanceDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.repo.findOne(prisma, tenantId, dto.employeeId, dto.leaveTypeId, dto.year);
    if (!existing) throw new NotFoundException("Leave balance not found; initialize yearly balances first");

    const used = dto.usedDays ?? existing.usedDays;
    if (used > dto.totalDays) throw new BadRequestException("usedDays cannot exceed totalDays");

    return this.repo.update(prisma, existing.id, {
      totalDays: dto.totalDays,
      usedDays: used,
      remainingDays: Math.max(0, dto.totalDays - used),
      createdById: existing.createdById ?? userId,
    });
  }
}

