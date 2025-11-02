import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BadRequestException, ConflictException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { join } from 'path';

describe('ProductsService - Bulk Import', () => {
  let service: ProductsService;
  let prisma: PrismaService;
  let auditService: AuditService;

  const mockPrismaService = {
    product: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
    },
    category: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    company: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    uOM: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    bulkImportRecord: {
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockAuditService = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    prisma = module.get<PrismaService>(PrismaService);
    auditService = module.get<AuditService>(AuditService);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('downloadTemplate', () => {
    it('should generate template with Company Reference sheet', async () => {
      // Mock data
      const mockUoms = [
        { symbol: 'pcs', name: 'Pieces' },
        { symbol: 'kg', name: 'Kilograms' },
      ];
      const mockCompanies = [
        { name: 'Test Company 1' },
        { name: 'Test Company 2' },
      ];

      mockPrismaService.uOM.findMany.mockResolvedValue(mockUoms);
      mockPrismaService.company.findMany.mockResolvedValue(mockCompanies);

      const result = await service.downloadTemplate();

      expect(result).toBeDefined();
      expect(result.filename).toBe('product-import-template.xlsx');
      expect(result.contentType).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      expect(result.content).toBeInstanceOf(Buffer);
      expect(mockPrismaService.uOM.findMany).toHaveBeenCalled();
      expect(mockPrismaService.company.findMany).toHaveBeenCalled();
    });

    it('should include Company field in sample data', async () => {
      const mockUoms = [{ symbol: 'pcs', name: 'Pieces' }];
      const mockCompanies = [{ name: 'Test Company' }];

      mockPrismaService.uOM.findMany.mockResolvedValue(mockUoms);
      mockPrismaService.company.findMany.mockResolvedValue(mockCompanies);

      const result = await service.downloadTemplate();

      // Verify template was generated (we can't easily parse Excel in tests without extra libs)
      expect(result.content.length).toBeGreaterThan(0);
      expect(mockPrismaService.company.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        select: { name: true },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('previewBulkImport', () => {
    it('should parse CSV file and return product data with Company', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Description,Barcode,Supplier Name,Cost Price,Selling Price,Reorder Level,Min Stock,Max Stock,Is Active
Test Product 1,Electronics,Apple Inc.,pcs,Test description,1234567890123,Test Supplier,100.00,150.00,10,5,100,true
Test Product 2,Clothing,Nike,pcs,Another description,9876543210987,Another Supplier,50.00,75.00,5,2,50,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-preview-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Ensure the directory exists and is accessible
      const stats = fs.statSync(tempDir);
      if (!stats.isDirectory()) {
        throw new Error(`Temp directory is not a directory: ${tempDir}`);
      }

      // Write file with explicit encoding
      fs.writeFileSync(tempFilePath, csvContent, 'utf8');
      
      // Wait a moment for file system to sync (Windows issue)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify file exists and is readable
      if (!fs.existsSync(tempFilePath)) {
        throw new Error(`Test file was not created at ${tempFilePath}`);
      }
      
      const fileStats = fs.statSync(tempFilePath);
      if (fileStats.size === 0) {
        throw new Error(`Test file is empty at ${tempFilePath}`);
      }

      // Use absolute path, normalize for Windows
      const absolutePath = path.resolve(tempFilePath);
      const normalizedPath = path.normalize(absolutePath);

      // Verify the normalized path exists
      if (!fs.existsSync(normalizedPath)) {
        throw new Error(`File does not exist at normalized path: ${normalizedPath} (original: ${tempFilePath})`);
      }

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: normalizedPath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      try {
        const result = await service.previewBulkImport(mockFile);

        expect(result).toBeDefined();
        expect(result.length).toBe(2);
        expect(result[0]).toMatchObject({
          name: 'Test Product 1',
          category: 'Electronics',
          company: 'Apple Inc.',
          uomId: 'pcs',
          costPrice: 100.00,
          sellingPrice: 150.00,
        });
        expect(result[1]).toMatchObject({
          name: 'Test Product 2',
          category: 'Clothing',
          company: 'Nike',
          uomId: 'pcs',
        });
      } finally {
        // Cleanup
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000); // Increase timeout to 15 seconds
  });

  describe('bulkImport', () => {
    const mockUserId = 'test-user-id';

    beforeEach(() => {
      // Setup common mocks
      const mockUom = { id: 'uom-pcs', symbol: 'pcs', name: 'Pieces' };
      mockPrismaService.uOM.findUnique.mockResolvedValue(mockUom);

      const mockCategory = { id: 'cat-1', name: 'Electronics' };
      mockPrismaService.category.findFirst.mockResolvedValue(mockCategory);

      const mockCompany = { id: 'comp-1', name: 'Apple Inc.' };
      mockPrismaService.company.findFirst.mockResolvedValue(mockCompany);

      mockPrismaService.product.findUnique.mockResolvedValue(null); // No existing SKU
      mockPrismaService.product.create.mockResolvedValue({
        id: 'product-1',
        name: 'Test Product',
        sku: 'PROD-123456-ABC',
        companyId: 'comp-1',
        categoryId: 'cat-1',
      });

      mockPrismaService.bulkImportRecord.create.mockResolvedValue({
        id: 'import-1',
        fileName: 'test.csv',
        status: 'processing',
      });
    });

    it('should import products with Company field', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Cost Price,Selling Price,Reorder Level,Min Stock,Is Active
Test Product,Electronics,Apple Inc.,pcs,100.00,150.00,10,5,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-import-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Ensure the directory exists and is accessible
      const stats = fs.statSync(tempDir);
      if (!stats.isDirectory()) {
        throw new Error(`Temp directory is not a directory: ${tempDir}`);
      }

      // Write file with explicit encoding
      fs.writeFileSync(tempFilePath, csvContent, 'utf8');
      
      // Wait a moment for file system to sync (Windows issue)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify file exists and is readable
      if (!fs.existsSync(tempFilePath)) {
        throw new Error(`Test file was not created at ${tempFilePath}`);
      }
      
      const fileStats = fs.statSync(tempFilePath);
      if (fileStats.size === 0) {
        throw new Error(`Test file is empty at ${tempFilePath}`);
      }

      // Use absolute path, normalize for Windows
      const absolutePath = path.resolve(tempFilePath);
      const normalizedPath = path.normalize(absolutePath);

      // Verify the normalized path exists
      if (!fs.existsSync(normalizedPath)) {
        throw new Error(`File does not exist at normalized path: ${normalizedPath} (original: ${tempFilePath})`);
      }

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: normalizedPath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);
        expect(result.data.imported).toBe(1);
        expect(result.data.failed).toBe(0);

        // Verify company was looked up
        expect(mockPrismaService.company.findFirst).toHaveBeenCalledWith({
          where: {
            name: {
              equals: 'Apple Inc.',
              mode: 'insensitive',
            },
          },
        });

        // Verify product was created with companyId
        expect(mockPrismaService.product.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              name: 'Test Product',
              companyId: 'comp-1',
              categoryId: 'cat-1',
            }),
          }),
        );
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);

    it('should create new Company if it does not exist', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Is Active
New Product,Electronics,New Company Inc.,pcs,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-new-company-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Write file
      fs.writeFileSync(tempFilePath, csvContent);

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: tempFilePath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      // Mock: Company doesn't exist, then create it
      mockPrismaService.company.findFirst
        .mockResolvedValueOnce(null) // First lookup: not found
        .mockResolvedValueOnce({ id: 'comp-new', name: 'New Company Inc.' }); // After creation

      mockPrismaService.company.create.mockResolvedValue({
        id: 'comp-new',
        name: 'New Company Inc.',
        isActive: true,
      });

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);
        expect(result.data.imported).toBe(1);

        // Verify company was created
        expect(mockPrismaService.company.create).toHaveBeenCalledWith({
          data: {
            name: 'New Company Inc.',
            isActive: true,
          },
        });

        // Verify product was created with new companyId
        expect(mockPrismaService.product.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              companyId: 'comp-new',
            }),
          }),
        );
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);

    it('should handle products without Company field', async () => {
      const csvContent = `Product Name,Category,UOM,Is Active
Product Without Company,Electronics,pcs,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-no-company-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Ensure the directory exists and is accessible
      const stats = fs.statSync(tempDir);
      if (!stats.isDirectory()) {
        throw new Error(`Temp directory is not a directory: ${tempDir}`);
      }

      // Write file with explicit encoding
      fs.writeFileSync(tempFilePath, csvContent, 'utf8');
      
      // Wait a moment for file system to sync (Windows issue)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify file exists and is readable
      if (!fs.existsSync(tempFilePath)) {
        throw new Error(`Test file was not created at ${tempFilePath}`);
      }
      
      const fileStats = fs.statSync(tempFilePath);
      if (fileStats.size === 0) {
        throw new Error(`Test file is empty at ${tempFilePath}`);
      }

      // Use absolute path, normalize for Windows
      const absolutePath = path.resolve(tempFilePath);
      const normalizedPath = path.normalize(absolutePath);

      // Verify the normalized path exists
      if (!fs.existsSync(normalizedPath)) {
        throw new Error(`File does not exist at normalized path: ${normalizedPath} (original: ${tempFilePath})`);
      }

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: normalizedPath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);
        expect(result.data.imported).toBe(1);

        // Verify company lookup was not called
        expect(mockPrismaService.company.findFirst).not.toHaveBeenCalled();

        // Verify product was created without companyId
        expect(mockPrismaService.product.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              companyId: null,
            }),
          }),
        );
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);

    it('should handle invalid UOM and report error', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Is Active
Test Product,Electronics,Apple Inc.,invalid-uom,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-invalid-uom-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Write file
      fs.writeFileSync(tempFilePath, csvContent);

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: tempFilePath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      // Mock UOM not found
      mockPrismaService.uOM.findUnique.mockResolvedValue(null);

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);
        expect(result.data.imported).toBe(0);
        expect(result.data.failed).toBe(1);
        expect(result.data.errors.length).toBeGreaterThan(0);
        expect(result.data.errors[0].field).toBe('uom');
        expect(result.data.errors[0].message).toContain('Invalid UOM');
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);

    it('should handle missing product name and report error', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Is Active
,Electronics,Apple Inc.,pcs,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-missing-name-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Ensure the directory exists and is accessible
      const stats = fs.statSync(tempDir);
      if (!stats.isDirectory()) {
        throw new Error(`Temp directory is not a directory: ${tempDir}`);
      }

      // Write file with explicit encoding
      fs.writeFileSync(tempFilePath, csvContent, 'utf8');
      
      // Wait a moment for file system to sync (Windows issue)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify file exists and is readable
      if (!fs.existsSync(tempFilePath)) {
        throw new Error(`Test file was not created at ${tempFilePath}`);
      }
      
      const fileStats = fs.statSync(tempFilePath);
      if (fileStats.size === 0) {
        throw new Error(`Test file is empty at ${tempFilePath}`);
      }

      // Use absolute path, normalize for Windows
      const absolutePath = path.resolve(tempFilePath);
      const normalizedPath = path.normalize(absolutePath);

      // Verify the normalized path exists
      if (!fs.existsSync(normalizedPath)) {
        throw new Error(`File does not exist at normalized path: ${normalizedPath} (original: ${tempFilePath})`);
      }

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: normalizedPath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);
        expect(result.data.imported).toBe(0);
        expect(result.data.failed).toBe(1);
        expect(result.data.errors[0].field).toBe('name');
        expect(result.data.errors[0].message).toContain('Product name is required');
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);

    it('should auto-generate unique SKUs', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Is Active
Product 1,Electronics,Apple Inc.,pcs,true
Product 2,Electronics,Apple Inc.,pcs,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-sku-generation-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Write file
      fs.writeFileSync(tempFilePath, csvContent);

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: tempFilePath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      mockPrismaService.product.findUnique.mockResolvedValue(null); // No existing SKU
      mockPrismaService.product.create
        .mockResolvedValueOnce({ id: 'product-1', sku: 'PROD-123-ABC' })
        .mockResolvedValueOnce({ id: 'product-2', sku: 'PROD-456-DEF' });

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);
        expect(result.data.imported).toBe(2);

        // Verify SKU uniqueness check was called for each product
        expect(mockPrismaService.product.findUnique).toHaveBeenCalled();
        expect(mockPrismaService.product.create).toHaveBeenCalledTimes(2);
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);

    it('should create bulk import record with summary', async () => {
      const csvContent = `Product Name,Category,Company,UOM,Is Active
Test Product,Electronics,Apple Inc.,pcs,true`;

      // Use absolute path for temp directory
      const tempDir = join(process.cwd(), 'temp');
      const tempFilePath = join(tempDir, `test-summary-${Date.now()}.csv`);

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Ensure the directory exists and is accessible
      const stats = fs.statSync(tempDir);
      if (!stats.isDirectory()) {
        throw new Error(`Temp directory is not a directory: ${tempDir}`);
      }

      // Write file with explicit encoding
      fs.writeFileSync(tempFilePath, csvContent, 'utf8');
      
      // Wait a moment for file system to sync (Windows issue)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify file exists and is readable
      if (!fs.existsSync(tempFilePath)) {
        throw new Error(`Test file was not created at ${tempFilePath}`);
      }
      
      const fileStats = fs.statSync(tempFilePath);
      if (fileStats.size === 0) {
        throw new Error(`Test file is empty at ${tempFilePath}`);
      }

      // Use absolute path, normalize for Windows
      const absolutePath = path.resolve(tempFilePath);
      const normalizedPath = path.normalize(absolutePath);

      // Verify the normalized path exists
      if (!fs.existsSync(normalizedPath)) {
        throw new Error(`File does not exist at normalized path: ${normalizedPath} (original: ${tempFilePath})`);
      }

      const mockFile = {
        originalname: 'test.csv',
        filename: 'test.csv',
        mimetype: 'text/csv',
        path: normalizedPath,
        buffer: Buffer.from(csvContent),
      } as Express.Multer.File;

      try {
        const result = await service.bulkImport(mockFile, mockUserId);

        expect(result.success).toBe(true);

        // Verify bulk import record was created
        expect(mockPrismaService.bulkImportRecord.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              fileName: expect.any(String),
              status: 'processing',
              userId: mockUserId,
            }),
          }),
        );

        // Verify bulk import record was updated with results
        expect(mockPrismaService.bulkImportRecord.update).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: expect.any(String) },
            data: expect.objectContaining({
              status: 'completed',
              successfulRecords: 1,
              failedRecords: 0,
              summary: expect.objectContaining({
                productsCreated: 1,
              }),
            }),
          }),
        );
      } finally {
        // Cleanup with normalized path
        const pathToDelete = path.normalize(tempFilePath);
        if (fs.existsSync(pathToDelete)) {
          fs.unlinkSync(pathToDelete);
        }
      }
    }, 15000);
  });
});
