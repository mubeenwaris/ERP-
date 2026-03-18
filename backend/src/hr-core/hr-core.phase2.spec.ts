import { EmployeeService } from "./services/employee.service";
import { OrgUnitService } from "./services/org-unit.service";
import { CreateEmployeeDto } from "./dto/create-employee.dto";

enum EmployeeStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  TERMINATED = "TERMINATED",
  ONBOARDING = "ONBOARDING",
}

enum EmployeeChangeType {
  DEPARTMENT = "DEPARTMENT",
  POSITION = "POSITION",
  GRADE = "GRADE",
  ORG_UNIT = "ORG_UNIT",
  MANAGER = "MANAGER",
  STATUS = "STATUS",
  OTHER = "OTHER",
}

type PrismaLikeClient = any;

describe("HR Core Phase 2 - Core flows", () => {
  let employeeService: EmployeeService;
  let orgUnitService: OrgUnitService;
  let prismaClient: PrismaLikeClient;
  let multiTenantPrismaService: { getTenantClient: jest.Mock };

  const tenantId = "test-tenant";
  const userId = "test-user";

  beforeEach(() => {
    prismaClient = {
      employee: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      employeeHistory: {
        create: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
      orgUnit: {
        findMany: jest.fn(),
      },
      $transaction: jest.fn(async (cb) => cb(prismaClient)),
    };

    multiTenantPrismaService = {
      getTenantClient: jest.fn().mockResolvedValue(prismaClient),
    };

    employeeService = new EmployeeService(multiTenantPrismaService as any);
    orgUnitService = new OrgUnitService(multiTenantPrismaService as any);
  });

  it("should create an employee and write initial history", async () => {
    const dto: CreateEmployeeDto = {
      employeeCode: "EMP-001",
      firstName: "Alice",
      lastName: "Ahmed",
      email: "alice@example.com",
      phone: "123456789",
      dateOfJoining: "2025-01-01T00:00:00.000Z",
      status: EmployeeStatus.ACTIVE,
    };

    prismaClient.employee.findUnique.mockResolvedValueOnce(null); // by code
    prismaClient.employee.findFirst.mockResolvedValueOnce(null); // by email
    prismaClient.user.findUnique.mockResolvedValueOnce({ id: userId });

    prismaClient.employee.create.mockImplementation(async (args: any) => ({
      id: "emp-1",
      ...args.data,
    }));

    prismaClient.employeeHistory.create.mockResolvedValue({});

    const created = await employeeService.createEmployee(tenantId, dto, userId);

    expect(multiTenantPrismaService.getTenantClient).toHaveBeenCalledWith(
      tenantId,
    );
    expect(prismaClient.employee.create).toHaveBeenCalled();
    const createArgs = prismaClient.employee.create.mock.calls[0][0];
    expect(createArgs.data.employeeCode).toBe(dto.employeeCode);
    expect(createArgs.data.firstName).toBe(dto.firstName);
    expect(createArgs.data.status).toBe(EmployeeStatus.ACTIVE);

    expect(prismaClient.employeeHistory.create).toHaveBeenCalled();
    const historyArgs = prismaClient.employeeHistory.create.mock.calls[0][0];
    expect(historyArgs.data.employeeId).toBe("emp-1");
    expect(historyArgs.data.changeType).toBe(EmployeeChangeType.STATUS);
    expect(created.id).toBe("emp-1");
  });

  it("should record department change in history when updating employee", async () => {
    prismaClient.employee.findUnique.mockResolvedValueOnce({
      id: "emp-1",
      employeeCode: "EMP-001",
      firstName: "Alice",
      lastName: "Ahmed",
      email: "alice@example.com",
      phone: "123456789",
      dateOfJoining: new Date("2025-01-01T00:00:00.000Z"),
      status: EmployeeStatus.ACTIVE,
      departmentId: "dept-old",
      positionId: null,
      gradeId: null,
      orgUnitId: null,
      managerId: null,
      userId: null,
    });

    prismaClient.employee.findUnique.mockResolvedValueOnce(null); // uniqueness check for new code (skipped)
    prismaClient.employee.findFirst.mockResolvedValueOnce(null); // email check

    prismaClient.employee.update.mockImplementation(async (args: any) => ({
      id: "emp-1",
      ...args.data,
    }));

    prismaClient.employeeHistory.create.mockResolvedValue({});

    const updated = await employeeService.updateEmployee(
      tenantId,
      "emp-1",
      {
        departmentId: "dept-new",
      },
      userId,
    );

    expect(prismaClient.employee.update).toHaveBeenCalled();
    expect(prismaClient.employeeHistory.create).toHaveBeenCalled();

    const historyCalls = prismaClient.employeeHistory.create.mock.calls;
    const deptHistory = historyCalls.find(
      (c) => c[0].data.changeType === EmployeeChangeType.DEPARTMENT,
    );
    expect(deptHistory).toBeDefined();
    expect(deptHistory[0].data.oldValue).toEqual({ departmentId: "dept-old" });
    expect(deptHistory[0].data.newValue).toEqual({ departmentId: "dept-new" });

    expect(updated.id).toBe("emp-1");
  });

  it("should build org chart tree with units and employees", async () => {
    prismaClient.orgUnit.findMany.mockResolvedValue([
      {
        id: "ou-root",
        name: "Head Office",
        type: "COMPANY",
        parentId: null,
      },
      {
        id: "ou-dept",
        name: "Manufacturing",
        type: "DEPARTMENT",
        parentId: "ou-root",
      },
    ]);

    prismaClient.employee.findMany.mockResolvedValue([
      {
        id: "emp-1",
        employeeCode: "EMP-001",
        firstName: "Alice",
        lastName: "Ahmed",
        orgUnitId: "ou-dept",
        position: { title: "Manager" },
      },
      {
        id: "emp-2",
        employeeCode: "EMP-002",
        firstName: "Bilal",
        lastName: "Hussain",
        orgUnitId: "ou-root",
        position: null,
      },
    ]);

    const chart = await orgUnitService.getOrgChart(tenantId);

    expect(chart).toHaveLength(1);
    const root = chart[0];
    expect(root.name).toBe("Head Office");
    expect(root.employees).toHaveLength(1);
    const rootEmp = root.employees[0];
    expect(rootEmp.employeeCode).toBe("EMP-002");

    expect(root.children).toHaveLength(1);
    const child = root.children[0];
    expect(child.name).toBe("Manufacturing");
    expect(child.employees).toHaveLength(1);
    expect(child.employees[0].employeeCode).toBe("EMP-001");
  });
});

