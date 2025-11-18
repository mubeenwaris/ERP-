import PDFDocument from 'pdfkit';
import { Sale, Customer, Location, SaleItem, Payment } from '@prisma/client';

export interface SaleWithRelations extends Sale {
  customer?: Customer | null;
  location: Location;
  saleItems: (SaleItem & { product?: any })[];
  payments: Payment[];
  customerBalanceDue?: number | null;
  projectedBalanceAfterInvoice?: number | null;
}

export class PDFReceiptTemplate {
  private doc: InstanceType<typeof PDFDocument>;
  private readonly pageSize: [number, number] = [360, 420];
  private brandingName: string;
  private margin = 18;
  private pageWidth: number;
  private pageHeight: number;
  private contentWidth: number;
  private currentY: number;

  constructor(brandingName: string = 'Malind Tech') {
    this.brandingName = brandingName;
    this.doc = new PDFDocument({
      size: this.pageSize,
      margin: this.margin,
      info: {
        Title: 'Sales Receipt',
        Author: brandingName,
        Subject: 'Sales Receipt',
      },
    });

    this.pageWidth = this.doc.page.width;
    this.pageHeight = this.doc.page.height;
    this.contentWidth = this.pageWidth - this.margin * 2;
    this.currentY = this.margin;
  }

  generateReceipt(sale: SaleWithRelations): InstanceType<typeof PDFDocument> {
    this.addHeader(sale);
    this.addSaleInfo(sale);
    this.addCustomerInfo(sale.customer);
    this.addItemsTable(sale.saleItems);
    this.addTotals(sale);
    this.addPayments(sale.payments);
    this.addFooter();
    return this.doc;
  }

  private ensureSpace(required: number) {
    if (this.currentY + required > this.pageHeight - this.margin) {
      this.doc.addPage({ size: this.pageSize, margin: this.margin });
      this.pageWidth = this.doc.page.width;
      this.pageHeight = this.doc.page.height;
      this.contentWidth = this.pageWidth - this.margin * 2;
      this.currentY = this.margin;
    }
  }

  private drawDivider() {
    this.doc
      .save()
      .strokeColor('#d1d5db')
      .lineWidth(0.8)
      .dash(3, { space: 2 })
      .moveTo(this.margin, this.currentY)
      .lineTo(this.margin + this.contentWidth, this.currentY)
      .stroke()
      .undash()
      .restore();
    this.currentY += 6;
  }

  private addHeader(sale: SaleWithRelations) {
    this.doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#6b7280')
      .text(sale?.location?.address ?? '', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 10;

    const brandLabel = this.brandingName?.toUpperCase?.() || this.brandingName;

    this.doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#111827')
      .text(brandLabel, this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 16;

    this.doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#374151')
      .text('SALES RECEIPT', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 10;

    this.drawDivider();
  }

  private addSaleInfo(sale: SaleWithRelations) {
    const infoRows = [
      { label: 'Receipt #', value: sale.saleNumber },
      { label: 'Date', value: new Date(sale.saleDate).toLocaleDateString('en-US') },
      { label: 'Time', value: new Date(sale.saleDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) },
      { label: 'Location', value: sale.location.name },
      { label: 'Status', value: sale.status },
    ];

    infoRows.forEach((row) => {
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6b7280')
        .text(row.label, this.margin, this.currentY);
      this.doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#111827')
        .text(row.value, this.margin + 70, this.currentY, {
          width: this.contentWidth - 70,
        });
      this.currentY += 12;
    });

    this.drawDivider();
  }

  private addCustomerInfo(customer: Customer | null | undefined) {
    this.doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#111827')
      .text('Buyer Details', this.margin, this.currentY);
    this.currentY += 12;

    if (!customer) {
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#4b5563')
        .text('Walk-in Customer', this.margin, this.currentY);
      this.currentY += 12;
      this.drawDivider();
      return;
    }

    const rows = [
      { label: 'Name', value: customer.name || 'N/A' },
      { label: 'Phone', value: customer.phone || 'N/A' },
      { label: 'Email', value: customer.email || 'N/A' },
    ];

    rows.forEach((row) => {
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6b7280')
        .text(row.label, this.margin, this.currentY);
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#111827')
        .text(row.value, this.margin + 60, this.currentY, {
          width: this.contentWidth - 60,
        });
      this.currentY += 11;
    });

    if (customer.address) {
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6b7280')
        .text('Address', this.margin, this.currentY);
      this.currentY += 11;
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#111827')
        .text(customer.address, this.margin, this.currentY, { width: this.contentWidth });
      this.currentY += 12;
    }

    this.drawDivider();
  }

  private addItemsTable(saleItems: (SaleItem & { product?: any })[]) {
    this.doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#111827')
      .text('Items', this.margin, this.currentY);
    this.currentY += 10;

    const columns = [
      { label: 'Item', width: this.contentWidth * 0.42, align: 'left' as const },
      { label: 'Qty', width: this.contentWidth * 0.12, align: 'center' as const },
      { label: 'Rate', width: this.contentWidth * 0.19, align: 'right' as const },
      { label: 'Value', width: this.contentWidth * 0.27, align: 'right' as const },
    ];

    this.doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor('#374151');
    let x = this.margin;
    columns.forEach((col) => {
      this.doc.text(col.label, x, this.currentY, {
        width: col.width - 4,
        align: col.align,
      });
      x += col.width;
    });
    this.currentY += 10;
    this.drawDivider();

    if (saleItems.length === 0) {
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#9ca3af')
        .text('No items found', this.margin, this.currentY);
      this.currentY += 12;
      this.drawDivider();
      return;
    }

    saleItems.forEach((item) => {
      this.ensureSpace(16);
      x = this.margin;
      const values = [
        item.itemName,
        item.quantity.toString(),
        `Rs. ${Number(item.unitPrice).toFixed(2)}`,
        `Rs. ${Number(item.lineTotal).toFixed(2)}`,
      ];
      const aligns = ['left', 'center', 'right', 'right'] as const;

      values.forEach((value, idx) => {
        this.doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#111827')
          .text(value, x, this.currentY, {
            width: columns[idx].width - 4,
            align: aligns[idx],
          });
        x += columns[idx].width;
      });

      if (item.itemDiscountAmount && Number(item.itemDiscountAmount) > 0) {
        this.doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#dc2626')
          .text(
            `Disc: ${Number(item.itemDiscountAmount).toFixed(2)}`,
            this.margin,
            this.currentY + 10,
          );
        this.currentY += 8;
      }

      this.currentY += 12;
    });

    this.drawDivider();
  }

  private addTotals(sale: SaleWithRelations) {
    const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
      { label: 'Subtotal', value: `Rs. ${Number(sale.subtotal).toFixed(2)}` },
    ];

    if (Number(sale.discountAmount) > 0) {
      rows.push({
        label: 'Discount',
        value: `-Rs. ${Number(sale.discountAmount).toFixed(2)}`,
      });
    }

    if (Number(sale.taxAmount) > 0) {
      rows.push({
        label: `Sales Tax (${Number(sale.taxRate).toFixed(1)}%)`,
        value: `Rs. ${Number(sale.taxAmount).toFixed(2)}`,
      });
    }

    rows.push({
      label: 'Total',
      value: `Rs. ${Number(sale.totalAmount).toFixed(2)}`,
      highlight: true,
    });

    this.doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#111827')
      .text('Summary', this.margin, this.currentY);
    this.currentY += 12;

    rows.forEach((row) => {
      this.doc
        .font(row.highlight ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(row.highlight ? 11 : 9)
        .fillColor('#4b5563')
        .text(row.label, this.margin, this.currentY);
      this.doc
        .font(row.highlight ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(row.highlight ? 11 : 9)
        .fillColor('#111827')
        .text(row.value, this.margin, this.currentY, {
          width: this.contentWidth,
          align: 'right',
        });
      this.currentY += row.highlight ? 14 : 11;
    });

    if (sale.customerBalanceDue !== null && sale.customerBalanceDue !== undefined) {
      this.currentY += 4;
      this.doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#92400e')
        .text('Outstanding (before):', this.margin, this.currentY);
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#92400e')
        .text(`Rs. ${Number(sale.customerBalanceDue).toFixed(2)}`, this.margin, this.currentY, {
          width: this.contentWidth,
          align: 'right',
        });
      this.currentY += 12;
      this.doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#92400e')
        .text('Projected (after):', this.margin, this.currentY);
      this.doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#92400e')
        .text(
          `Rs. ${Number(
            sale.projectedBalanceAfterInvoice ?? sale.customerBalanceDue,
          ).toFixed(2)}`,
          this.margin,
          this.currentY,
          { width: this.contentWidth, align: 'right' },
        );
      this.currentY += 12;
    }

    this.drawDivider();
  }

  private addPayments(payments: Payment[]) {
    if (!payments.length) {
      return;
    }

    this.doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#111827')
      .text('Payments', this.margin, this.currentY);
    this.currentY += 12;

    payments.forEach((payment) => {
      this.ensureSpace(32);
      this.doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#111827')
        .text(payment.paymentMethod, this.margin, this.currentY);
      this.doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#111827')
        .text(`Rs. ${Number(payment.amount).toFixed(2)}`, this.margin, this.currentY, {
          width: this.contentWidth,
          align: 'right',
        });
      this.currentY += 11;

      if (payment.referenceNumber) {
        this.doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#6b7280')
          .text(`Ref: ${payment.referenceNumber}`, this.margin, this.currentY);
        this.currentY += 10;
      }

      this.doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#6b7280')
        .text(new Date(payment.paymentDate).toLocaleString(), this.margin, this.currentY);
      this.currentY += 12;
    });

    this.drawDivider();
  }

  private addFooter() {
    const footerHeight = 34;
    this.ensureSpace(footerHeight);
    this.doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#6b7280')
      .text('Thank you for your business!', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 12;

    this.doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#9ca3af')
      .text('Developed by Malind Tech Limited', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 12;

    this.doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor('#9ca3af')
      .text(`Generated: ${new Date().toLocaleString()}`, this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 10;
  }
}
