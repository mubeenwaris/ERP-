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
  private readonly pageSize: [number, number] = [595.28, 841.89]; // explicit A4 portrait (w,h)
  private brandingName: string;
  private margin = 16;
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
    const brandLabel = this.brandingName?.toUpperCase?.() || this.brandingName;

    this.doc
      .font('Helvetica-Bold')
      .fontSize(19)
      .fillColor('#111827')
      .text(brandLabel, this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 18;

    this.doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#6b7280')
      .text(sale?.location?.address ?? '', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 12;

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
    ];

    const gap = 12;
    const cardWidth = (this.contentWidth - gap) / 2;
    const cardHeight = 24;

    for (let i = 0; i < infoRows.length; i += 2) {
      const rowPair = infoRows.slice(i, i + 2);
      let x = this.margin;

      rowPair.forEach((row) => {
        this.doc
          .save()
          .roundedRect(x, this.currentY, cardWidth, cardHeight, 6)
          .fill('#f3f4f6')
          .restore();

        this.doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#6b7280')
          .text(row.label, x + 8, this.currentY + 3);
        this.doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#111827')
          .text(row.value, x + 8, this.currentY + 14, {
            width: cardWidth - 16,
          });

        x += cardWidth + gap;
      });

      this.currentY += cardHeight + 4;
    }

    this.currentY += 1;
    this.drawDivider();
  }

  private addCustomerInfo(customer: Customer | null | undefined) {
    const blockStartY = this.currentY;

    this.doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#111827')
      .text('Buyer Details', this.margin, this.currentY);
    this.currentY += 10;

    const name = customer?.name || 'Walk-in Customer';
    const phone = customer?.phone || '';

    this.doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#111827')
      .text(name, this.margin + 12, this.currentY);

    this.doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#111827')
      .text(phone || '—', this.margin + this.contentWidth / 2, this.currentY, {
        width: this.contentWidth / 2 - 12,
        align: 'right',
      });

    this.currentY += 18;

    const blockHeight = this.currentY - blockStartY + 6;
    this.doc
      .save()
      .roundedRect(this.margin, blockStartY, this.contentWidth, blockHeight, 8)
      .lineWidth(1)
      .strokeColor('#d1d5db')
      .stroke()
      .restore();

    this.currentY += 10;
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
      { label: 'Item', width: this.contentWidth * 0.35, align: 'left' as const },
      { label: 'Qty', width: this.contentWidth * 0.12, align: 'center' as const },
      { label: 'Rate', width: this.contentWidth * 0.17, align: 'right' as const },
      { label: 'Disc', width: this.contentWidth * 0.16, align: 'right' as const },
      { label: 'Value', width: this.contentWidth * 0.20, align: 'right' as const },
    ];

    this.doc
      .save()
      .roundedRect(this.margin, this.currentY - 2, this.contentWidth, 20, 4)
      .fill('#f3f4f6')
      .restore();

    this.doc.font('Helvetica-Bold').fontSize(8).fillColor('#111827');
    let x = this.margin;
    columns.forEach((col) => {
      this.doc.text(col.label, x + 2, this.currentY + 2, {
        width: col.width - 4,
        align: col.align,
      });
      x += col.width;
    });
    this.currentY += 18;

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

    saleItems.forEach((item, itemIdx) => {
      this.ensureSpace(16);
      x = this.margin;
      const values = [
        item.itemName,
        item.quantity.toString(),
        `Rs. ${Number(item.unitPrice).toFixed(2)}`,
        item.itemDiscountAmount && Number(item.itemDiscountAmount) > 0
          ? `-Rs. ${Number(item.itemDiscountAmount).toFixed(2)}`
          : '-',
        `Rs. ${Number(item.lineTotal).toFixed(2)}`,
      ];
      const aligns = ['left', 'center', 'right', 'right', 'right'] as const;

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

      this.currentY += 14;

      if (itemIdx < saleItems.length - 1) {
        this.doc
          .strokeColor('#e5e7eb')
          .lineWidth(0.5)
          .moveTo(this.margin, this.currentY)
          .lineTo(this.margin + this.contentWidth, this.currentY)
          .stroke();
        this.currentY += 4;
      }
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

    const summaryStartY = this.currentY;
    this.doc
      .save()
      .roundedRect(this.margin, summaryStartY - 4, this.contentWidth, rows.length * 20 + 16, 8)
      .fill('#f8fafc')
      .restore();

    this.doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#111827')
      .text('Summary', this.margin + 10, summaryStartY);
    this.currentY += 16;

    rows.forEach((row, idx) => {
      this.doc
        .font(row.highlight ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(row.highlight ? 12 : 10)
        .fillColor('#4b5563')
        .text(row.label, this.margin + 12, this.currentY);
      this.doc
        .font(row.highlight ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(row.highlight ? 12 : 10)
        .fillColor('#111827')
        .text(row.value, this.margin, this.currentY, {
          width: this.contentWidth - 20,
          align: 'right',
        });
      this.currentY += 18;

      if (idx < rows.length - 1) {
        this.doc
          .strokeColor('#e5e7eb')
          .lineWidth(0.5)
          .moveTo(this.margin + 12, this.currentY - 4)
          .lineTo(this.margin + this.contentWidth - 12, this.currentY - 4)
          .stroke();
      }
    });

    if (sale.customerBalanceDue !== null && sale.customerBalanceDue !== undefined) {
      this.currentY += 4;
      const outstandingStart = this.currentY;
      const outstandingHeight = 38;
      this.doc
        .save()
        .roundedRect(this.margin, outstandingStart, this.contentWidth, outstandingHeight, 6)
        .fill('#fffbeb')
        .restore();

      this.doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#92400e')
        .text('Outstanding (before):', this.margin + 10, outstandingStart + 8);
      this.doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#92400e')
        .text(`Rs. ${Number(sale.customerBalanceDue).toFixed(2)}`, this.margin, outstandingStart + 8, {
          width: this.contentWidth - 10,
          align: 'right',
        });

      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#92400e')
        .text('Projected (after):', this.margin + 10, outstandingStart + 22);
      this.doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#92400e')
        .text(
          `Rs. ${Number(
            sale.projectedBalanceAfterInvoice ?? sale.customerBalanceDue,
          ).toFixed(2)}`,
          this.margin,
          outstandingStart + 22,
          { width: this.contentWidth - 10, align: 'right' },
        );
      this.currentY += outstandingHeight + 8;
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
      .fontSize(8)
      .fillColor('#9ca3af')
      .text('Developed by Malind Tech Limited', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
    this.currentY += 12;

    // Removed automatic generated timestamp per request
  }
}
