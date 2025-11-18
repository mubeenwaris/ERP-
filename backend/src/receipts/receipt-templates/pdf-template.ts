import PDFDocument from 'pdfkit';
import { join } from 'path';
import { Sale, Customer, Location, SaleItem, Payment } from '@prisma/client';

export interface SaleWithRelations extends Sale {
  customer?: Customer | null;
  location: Location;
  saleItems: (SaleItem & { product?: any })[];
  payments: Payment[];
}

export class PDFReceiptTemplate {
  private doc: InstanceType<typeof PDFDocument>;
  private pageWidth: number;
  private pageHeight: number;
  private margin: number;
  private contentWidth: number;
  private currentY: number;
  private brandingName: string;

  constructor(brandingName: string = 'Malind Tech') {
    this.brandingName = brandingName;
    this.doc = new PDFDocument({ 
      size: 'A4', 
      margin: 40,
      info: {
        Title: 'Sales Receipt',
        Author: brandingName,
        Subject: 'Sales Receipt',
      }
    });
    this.pageWidth = 595.28; // A4 width in points
    this.pageHeight = 841.89; // A4 height in points
    this.margin = 40;
    this.contentWidth = this.pageWidth - (this.margin * 2);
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

  private addHeader(sale: SaleWithRelations) {
    // Header background box
    const headerHeight = 80;
    this.doc
      .rect(this.margin, this.currentY, this.contentWidth, headerHeight)
      .fill('#1e40af')
      .fillColor('#ffffff');

    // Company Name
    this.doc
      .fontSize(28)
      .font('Helvetica-Bold')
      .text(this.brandingName.toUpperCase(), this.margin + 20, this.currentY + 15, {
        width: this.contentWidth - 40,
        align: 'center',
      });

    // Subtitle
    this.doc
      .fontSize(12)
      .font('Helvetica')
      .fillColor('#e0e7ff')
      .text('Inventory Management System', this.margin + 20, this.currentY + 45, {
        width: this.contentWidth - 40,
        align: 'center',
      });

    // Receipt Label Box
    this.doc
      .fillColor('#ffffff')
      .fontSize(16)
      .font('Helvetica-Bold')
      .text('SALES RECEIPT', this.margin + 20, this.currentY + 65, {
        width: this.contentWidth - 40,
        align: 'center',
      });

    this.currentY += headerHeight + 20;
  }

  private addSaleInfo(sale: SaleWithRelations) {
    const infoBoxHeight = 80;
    const boxWidth = this.contentWidth / 2 - 5;
    
    // Left Info Box
    this.doc
      .rect(this.margin, this.currentY, boxWidth, infoBoxHeight)
      .stroke('#e5e7eb')
      .fill('#f9fafb')
      .fillColor('#1f2937');

    // Right Info Box
    this.doc
      .rect(this.margin + boxWidth + 10, this.currentY, boxWidth, infoBoxHeight)
      .stroke('#e5e7eb')
      .fill('#f9fafb');

    // Left Box Content
    this.doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('RECEIPT NUMBER', this.margin + 10, this.currentY + 10)
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(sale.saleNumber, this.margin + 10, this.currentY + 25);

    this.doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('LOCATION', this.margin + 10, this.currentY + 50)
      .fontSize(11)
      .font('Helvetica')
      .fillColor('#1f2937')
      .text(sale.location.name, this.margin + 10, this.currentY + 65, {
        width: boxWidth - 20,
      });

    // Right Box Content
    this.doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('DATE & TIME', this.margin + boxWidth + 20, this.currentY + 10)
      .fontSize(11)
      .font('Helvetica')
      .fillColor('#1f2937')
      .text(new Date(sale.saleDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }), this.margin + boxWidth + 20, this.currentY + 25)
      .fontSize(10)
      .text(new Date(sale.saleDate).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }), this.margin + boxWidth + 20, this.currentY + 42);

    this.doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('STATUS', this.margin + boxWidth + 20, this.currentY + 60)
      .fontSize(11)
      .font('Helvetica-Bold')
      .fillColor('#059669')
      .text(sale.status, this.margin + boxWidth + 20, this.currentY + 75);

    this.currentY += infoBoxHeight + 20;
  }

  private addCustomerInfo(customer: Customer | null | undefined) {
    if (!customer) return;

    this.doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('CUSTOMER INFORMATION', this.margin, this.currentY);

    this.currentY += 20;

    const customerBoxHeight = 60;
    this.doc
      .rect(this.margin, this.currentY, this.contentWidth, customerBoxHeight)
      .stroke('#e5e7eb')
      .fill('#f9fafb');

    // Customer Details in two columns
    const colWidth = this.contentWidth / 2 - 10;
    
    // Left Column
    this.doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('Name:', this.margin + 10, this.currentY + 10)
      .font('Helvetica')
      .fillColor('#4b5563')
      .text(customer.name || 'N/A', this.margin + 10, this.currentY + 25);

    this.doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('Phone:', this.margin + 10, this.currentY + 40)
      .font('Helvetica')
      .fillColor('#4b5563')
      .text(customer.phone || 'N/A', this.margin + 10, this.currentY + 55);

    // Right Column
    this.doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('Email:', this.margin + colWidth + 20, this.currentY + 10)
      .font('Helvetica')
      .fillColor('#4b5563')
      .text(customer.email || 'N/A', this.margin + colWidth + 20, this.currentY + 25, {
        width: colWidth - 10,
      });

    this.doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('Address:', this.margin + colWidth + 20, this.currentY + 40)
      .font('Helvetica')
      .fillColor('#4b5563')
      .text(customer.address || 'N/A', this.margin + colWidth + 20, this.currentY + 55, {
        width: colWidth - 10,
      });

    this.currentY += customerBoxHeight + 20;
  }

  private addItemsTable(saleItems: (SaleItem & { product?: any })[]) {
    // Section Title
    this.doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('ITEMS', this.margin, this.currentY);

    this.currentY += 20;

    // Table Header
    const headerHeight = 30;
    const rowHeight = 25;
    const tableTop = this.currentY;

    // Header Background
    this.doc
      .rect(this.margin, this.currentY, this.contentWidth, headerHeight)
      .fill('#1e40af')
      .fillColor('#ffffff');

    // Column widths
    const colWidths = [
      this.contentWidth * 0.35, // Item Name (35%)
      this.contentWidth * 0.10, // Qty (10%)
      this.contentWidth * 0.15, // Unit Price (15%)
      this.contentWidth * 0.15, // Discount (15%)
      this.contentWidth * 0.25, // Total (25%)
    ];

    const colX = [
      this.margin + 10,
      this.margin + colWidths[0] + 10,
      this.margin + colWidths[0] + colWidths[1] + 10,
      this.margin + colWidths[0] + colWidths[1] + colWidths[2] + 10,
      this.margin + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 10,
    ];

    // Header Text
    this.doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .text('ITEM', colX[0], this.currentY + 8)
      .text('QTY', colX[1], this.currentY + 8)
      .text('UNIT PRICE', colX[2], this.currentY + 8)
      .text('DISCOUNT', colX[3], this.currentY + 8)
      .text('TOTAL', colX[4], this.currentY + 8);

    this.currentY += headerHeight;

    // Table Rows
    this.doc.fillColor('#1f2937');
    
    saleItems.forEach((item, index) => {
      // Check if we need a new page
      if (this.currentY > this.pageHeight - 150) {
        this.doc.addPage();
        this.currentY = this.margin + 50;
        
        // Re-draw header on new page
        this.doc
          .rect(this.margin, this.currentY, this.contentWidth, headerHeight)
          .fill('#1e40af')
          .fillColor('#ffffff')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('ITEM', colX[0], this.currentY + 8)
          .text('QTY', colX[1], this.currentY + 8)
          .text('UNIT PRICE', colX[2], this.currentY + 8)
          .text('DISCOUNT', colX[3], this.currentY + 8)
          .text('TOTAL', colX[4], this.currentY + 8);
        
        this.currentY += headerHeight;
      }

      // Row background (alternating)
      const isEven = index % 2 === 0;
      if (isEven) {
        this.doc
          .rect(this.margin, this.currentY, this.contentWidth, rowHeight)
          .fill('#f9fafb');
      }

      // Row border
      this.doc
        .strokeColor('#e5e7eb')
        .lineWidth(0.5)
        .moveTo(this.margin, this.currentY + rowHeight)
        .lineTo(this.margin + this.contentWidth, this.currentY + rowHeight)
        .stroke();

      // Item Name
      this.doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#1f2937')
        .text(item.itemName, colX[0], this.currentY + 7, {
          width: colWidths[0] - 10,
          ellipsis: true,
        });

      // Quantity
      this.doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#4b5563')
        .text(item.quantity.toString(), colX[1], this.currentY + 7, {
          width: colWidths[1] - 10,
          align: 'center',
        });

      // Unit Price
      this.doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#4b5563')
        .text(`Rs. ${Number(item.unitPrice).toFixed(2)}`, colX[2], this.currentY + 7, {
          width: colWidths[2] - 10,
          align: 'right',
        });

      // Discount
      this.doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#dc2626')
        .text(`-Rs. ${Number(item.itemDiscountAmount || 0).toFixed(2)}`, colX[3], this.currentY + 7, {
          width: colWidths[3] - 10,
          align: 'right',
        });

      // Total
      this.doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text(`Rs. ${Number(item.lineTotal).toFixed(2)}`, colX[4], this.currentY + 7, {
          width: colWidths[4] - 10,
          align: 'right',
        });

      this.currentY += rowHeight;
    });

    // Table bottom border
    this.doc
      .strokeColor('#1e40af')
      .lineWidth(2)
      .moveTo(this.margin, this.currentY)
      .lineTo(this.margin + this.contentWidth, this.currentY)
      .stroke();

    this.currentY += 20;
  }

  private addTotals(sale: SaleWithRelations) {
    const totalsBoxWidth = this.contentWidth * 0.5;
    const totalsBoxX = this.margin + (this.contentWidth - totalsBoxWidth);

    // Totals Box
    this.doc
      .rect(totalsBoxX, this.currentY, totalsBoxWidth, 200)
      .stroke('#e5e7eb')
      .fill('#f9fafb');

    let totalY = this.currentY + 15;

    // Subtotal
    this.addTotalRow('Subtotal:', `Rs. ${Number(sale.subtotal).toFixed(2)}`, totalsBoxX + 10, totalY, totalsBoxWidth - 20);
    totalY += 25;

    // Discount
    if (Number(sale.discountAmount) > 0) {
      this.addTotalRow('Discount:', `-Rs. ${Number(sale.discountAmount).toFixed(2)}`, totalsBoxX + 10, totalY, totalsBoxWidth - 20, '#dc2626');
      totalY += 25;
    }

    // Tax
    if (Number(sale.taxRate) > 0 && Number(sale.taxAmount) > 0) {
      this.addTotalRow(`Tax (${Number(sale.taxRate).toFixed(1)}%):`, `Rs. ${Number(sale.taxAmount).toFixed(2)}`, totalsBoxX + 10, totalY, totalsBoxWidth - 20);
      totalY += 25;
    }

    // Divider
    this.doc
      .strokeColor('#d1d5db')
      .lineWidth(1)
      .moveTo(totalsBoxX + 10, totalY)
      .lineTo(totalsBoxX + totalsBoxWidth - 10, totalY)
      .stroke();

    totalY += 15;

    // Grand Total
    this.doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('TOTAL', totalsBoxX + 10, totalY)
      .text(`Rs. ${Number(sale.totalAmount).toFixed(2)}`, totalsBoxX + 10, totalY, {
        width: totalsBoxWidth - 20,
        align: 'right',
      });

    totalY += 30;

    // Amount Paid
    if (Number(sale.amountPaid) > 0) {
      this.addTotalRow('Amount Paid:', `Rs. ${Number(sale.amountPaid).toFixed(2)}`, totalsBoxX + 10, totalY, totalsBoxWidth - 20, '#059669');
      totalY += 25;

      // Change Given
      if (Number(sale.changeGiven) > 0) {
        this.addTotalRow('Change Given:', `Rs. ${Number(sale.changeGiven).toFixed(2)}`, totalsBoxX + 10, totalY, totalsBoxWidth - 20, '#059669');
        totalY += 25;
      }
    }

    this.currentY += 200;
  }

  private addTotalRow(label: string, value: string, x: number, y: number, width: number, valueColor: string = '#1f2937') {
    this.doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text(label, x, y)
      .font('Helvetica-Bold')
      .fillColor(valueColor)
      .text(value, x, y, {
        width: width,
        align: 'right',
      });
  }

  private addPayments(payments: Payment[]) {
    if (payments.length === 0) return;

    this.doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('PAYMENT DETAILS', this.margin, this.currentY);

    this.currentY += 20;

    payments.forEach((payment, index) => {
      const paymentBoxHeight = 50;
      
      this.doc
        .rect(this.margin, this.currentY, this.contentWidth, paymentBoxHeight)
        .stroke('#e5e7eb')
        .fill('#f0f9ff');

      // Payment Method Badge
      this.doc
        .rect(this.margin + 10, this.currentY + 10, 100, 30)
        .fill('#1e40af')
        .fillColor('#ffffff')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(payment.paymentMethod, this.margin + 15, this.currentY + 18);

      // Payment Amount
      this.doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text(`Rs. ${Number(payment.amount).toFixed(2)}`, this.margin + 120, this.currentY + 18);

      // Reference Number
      if (payment.referenceNumber) {
        this.doc
          .fontSize(9)
          .font('Helvetica')
          .fillColor('#6b7280')
          .text(`Ref: ${payment.referenceNumber}`, this.margin + 120, this.currentY + 35);
      }

      // Payment Date
      this.doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(
          new Date(payment.paymentDate).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          this.margin + this.contentWidth - 200,
          this.currentY + 18,
          { width: 190, align: 'right' }
        );

      this.currentY += paymentBoxHeight + 10;
    });

    this.currentY += 10;
  }

  private addFooter() {
    // Ensure we have space for footer
    if (this.currentY > this.pageHeight - 80) {
      this.doc.addPage();
      this.currentY = this.margin + 50;
    }

    // Footer separator
    this.doc
      .strokeColor('#e5e7eb')
      .lineWidth(1)
      .moveTo(this.margin, this.currentY)
      .lineTo(this.margin + this.contentWidth, this.currentY)
      .stroke();

    this.currentY += 15;

    // Thank you message
    this.doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#1e40af')
      .text('Thank you for your business!', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });

    this.currentY += 20;

    // Footer text
    this.doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('This is a computer-generated receipt. No signature required.', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });

    this.currentY += 15;

    this.doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor('#9ca3af')
      .text(`Generated on: ${new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })}`, this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });

    this.currentY += 15;

    // Developer credit
    this.doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor('#9ca3af')
      .text('Developed by Malind Tech', this.margin, this.currentY, {
        width: this.contentWidth,
        align: 'center',
      });
  }
}
