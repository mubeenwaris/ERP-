import jsPDF from 'jspdf';
import { InvoiceData } from '@/types/pos';

export const generateInvoicePDF = (invoiceData: InvoiceData, brandingName: string = 'Malind Tech') => {
  try {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let yPosition = 20;
    let currentPage = 1;

    // Helper function to check if we need a new page
    const checkNewPage = (requiredSpace: number = 20) => {
      if (yPosition + requiredSpace > pageHeight - 30) {
        pdf.addPage();
        yPosition = 20;
        currentPage++;
        return true;
      }
      return false;
    };

    // Helper function to add text with word wrap
    const addText = (text: string, x: number, y: number, maxWidth: number, fontSize: number = 12, fontStyle: string = 'normal', color: number[] = [0, 0, 0]) => {
      pdf.setFontSize(fontSize);
      pdf.setFont('helvetica', fontStyle);
      pdf.setTextColor(color[0], color[1], color[2]);
      const lines = pdf.splitTextToSize(text, maxWidth);
      pdf.text(lines, x, y);
      return y + (lines.length * fontSize * 0.35) + 5;
    };

    // Helper function to add a line
    const addLine = (y: number, color: number[] = [200, 200, 200], thickness: number = 0.5) => {
      pdf.setDrawColor(color[0], color[1], color[2]);
      pdf.setLineWidth(thickness);
      pdf.line(20, y, pageWidth - 20, y);
      return y + 10;
    };

    // Helper function to add a box/rectangle
    const addBox = (x: number, y: number, width: number, height: number, fillColor: number[] = [240, 240, 240], strokeColor: number[] = [200, 200, 200]) => {
      pdf.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
      pdf.setDrawColor(strokeColor[0], strokeColor[1], strokeColor[2]);
      pdf.rect(x, y, width, height, 'FD');
    };

    // Format currency
    const formatCurrency = (amount: number) => {
      return `$${amount.toFixed(2)}`;
    };

    // Format date
    const formatDate = (date: Date) => {
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const formatBalance = (value: number) => {
      if (value > 0) {
        return `${formatCurrency(value)} (Owes)`;
      }
      if (value < 0) {
        return `${formatCurrency(Math.abs(value))} (Credit)`;
      }
      return '$0.00 (Settled)';
    };

    // Header with DRAFT watermark
    pdf.setFillColor(15, 23, 42); // Dark blue
    pdf.rect(0, 0, pageWidth, 40, 'F');
    
    // DRAFT watermark (semi-transparent effect using lighter color)
    pdf.setTextColor(255, 200, 200);
    pdf.setFontSize(60);
    pdf.setFont('helvetica', 'bold');
    pdf.text('DRAFT', pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
    
    // Company Name
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.text(brandingName.toUpperCase(), 20, 18);
    
    // Invoice Title
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'normal');
    pdf.text('INVOICE', 20, 28);
    
    // Invoice Number and Date
    pdf.setFontSize(10);
    pdf.text(`Invoice #: ${invoiceData.invoiceNumber}`, pageWidth - 80, 15);
    pdf.text(`Date: ${formatDate(invoiceData.date)}`, pageWidth - 80, 22);
    pdf.text(`Location: ${invoiceData.location.name}`, pageWidth - 80, 29);
    
    yPosition = 50;
    pdf.setTextColor(0, 0, 0);

    // Invoice Information Section
    addBox(20, yPosition, pageWidth - 40, 25, [248, 250, 252], [59, 130, 246]);
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('INVOICE INFORMATION', 25, yPosition + 8);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(0, 0, 0);
    pdf.text(`Invoice Number: ${invoiceData.invoiceNumber}`, 25, yPosition + 15);
    pdf.text(`Date: ${formatDate(invoiceData.date)}`, 25, yPosition + 20);
    pdf.text(`Location: ${invoiceData.location.name}`, pageWidth - 80, yPosition + 15);
    if (invoiceData.location.address) {
      pdf.text(`Address: ${invoiceData.location.address}`, pageWidth - 80, yPosition + 20);
    }
    
    yPosition += 35;

    // Customer Information Section
    if (invoiceData.customer) {
      checkNewPage(30);
      const customerBoxHeight = invoiceData.customerBalanceDue !== undefined ? 45 : 30;
      addBox(20, yPosition, pageWidth - 40, customerBoxHeight, [255, 255, 255], [200, 200, 200]);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text('BILL TO:', 25, yPosition + 8);
      
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(invoiceData.customer.name, 25, yPosition + 15);
      if (invoiceData.customer.email) {
        pdf.text(`Email: ${invoiceData.customer.email}`, 25, yPosition + 20);
      }
      if (invoiceData.customer.phone) {
        pdf.text(`Phone: ${invoiceData.customer.phone}`, 25, yPosition + 25);
      }
      if (invoiceData.customerBalanceDue !== undefined) {
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(120, 72, 0);
        pdf.text(`Outstanding Balance: ${formatBalance(invoiceData.customerBalanceDue)}`, 25, yPosition + 32);
        pdf.setFont('helvetica', 'italic');
        pdf.text(
          `Projected After Invoice: ${formatBalance(invoiceData.projectedBalanceAfterInvoice ?? invoiceData.customerBalanceDue)}`,
          25,
          yPosition + 38
        );
        pdf.setTextColor(0, 0, 0);
        pdf.setFont('helvetica', 'normal');
      }
      
      // Ship To (if bilty address is different)
      if (invoiceData.biltyAddress && invoiceData.biltyAddress.trim() !== '') {
        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        pdf.text('SHIP TO:', pageWidth / 2 + 10, yPosition + 8);
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        const shipToLines = pdf.splitTextToSize(invoiceData.biltyAddress, pageWidth / 2 - 30);
        pdf.text(shipToLines, pageWidth / 2 + 10, yPosition + 15);
        if (invoiceData.biltyContact) {
          pdf.text(`Contact: ${invoiceData.biltyContact}`, pageWidth / 2 + 10, yPosition + 25);
        }
      }
      
      yPosition += customerBoxHeight + 5;
    } else {
      // No customer - show walk-in
      checkNewPage(20);
      addBox(20, yPosition, pageWidth - 40, 15, [255, 255, 255], [200, 200, 200]);
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Customer: Walk-in Customer', 25, yPosition + 10);
      yPosition += 25;
    }

    // Items Table
    checkNewPage(40);
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text('ITEMS', 20, yPosition);
    yPosition += 8;

    // Table Header
    const tableStartY = yPosition;
    const colWidths = [80, 20, 25, 25, 30]; // Item, Qty, Price, Discount, Total
    const headerHeight = 8;
    
    addBox(20, yPosition, pageWidth - 40, headerHeight, [59, 130, 246], [59, 130, 246]);
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    
    let currentX = 25;
    pdf.text('Item', currentX, yPosition + 6);
    currentX += colWidths[0];
    pdf.text('Qty', currentX, yPosition + 6);
    currentX += colWidths[1];
    pdf.text('Price', currentX, yPosition + 6);
    currentX += colWidths[2];
    pdf.text('Disc', currentX, yPosition + 6);
    currentX += colWidths[3];
    pdf.text('Total', currentX, yPosition + 6);
    
    yPosition += headerHeight + 2;
    pdf.setTextColor(0, 0, 0);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);

    // Table Rows
    invoiceData.items.forEach((item, index) => {
      checkNewPage(10);
      
      // Alternate row colors
      if (index % 2 === 0) {
        addBox(20, yPosition, pageWidth - 40, 7, [248, 250, 252], [230, 230, 230]);
      }
      
      currentX = 25;
      // Item name (truncate if too long)
      const itemName = item.itemName.length > 35 ? item.itemName.substring(0, 32) + '...' : item.itemName;
      pdf.text(itemName, currentX, yPosition + 5);
      currentX += colWidths[0];
      
      // Quantity
      pdf.text(item.quantity.toString(), currentX, yPosition + 5);
      currentX += colWidths[1];
      
      // Unit Price
      pdf.text(formatCurrency(item.unitPrice), currentX, yPosition + 5);
      currentX += colWidths[2];
      
      // Discount
      if (item.itemDiscountAmount > 0) {
        pdf.text(formatCurrency(item.itemDiscountAmount), currentX, yPosition + 5);
      } else {
        pdf.text('-', currentX, yPosition + 5);
      }
      currentX += colWidths[3];
      
      // Line Total
      pdf.text(formatCurrency(item.lineTotal), currentX, yPosition + 5);
      
      yPosition += 7;
    });

    yPosition += 5;

    // Financial Summary
    checkNewPage(50);
    addBox(20, yPosition, pageWidth - 40, 5, [240, 240, 240], [200, 200, 200]);
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('FINANCIAL SUMMARY', 25, yPosition + 4);
    yPosition += 10;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    
    // Subtotal
    pdf.text('Subtotal:', 25, yPosition);
    pdf.text(formatCurrency(invoiceData.subtotal), pageWidth - 25, yPosition, { align: 'right' });
    yPosition += 7;

    // Item Discounts
    if (invoiceData.itemDiscounts > 0) {
      pdf.text('Item Discounts:', 25, yPosition);
      pdf.text(`-${formatCurrency(invoiceData.itemDiscounts)}`, pageWidth - 25, yPosition, { align: 'right' });
      yPosition += 7;
    }

    // Sale Discount
    if (invoiceData.saleDiscount.amount > 0) {
      const discountLabel = invoiceData.saleDiscount.type === 'PERCENTAGE' 
        ? `Sale Discount (${invoiceData.saleDiscount.value}%):`
        : 'Sale Discount:';
      pdf.text(discountLabel, 25, yPosition);
      pdf.text(`-${formatCurrency(invoiceData.saleDiscount.amount)}`, pageWidth - 25, yPosition, { align: 'right' });
      yPosition += 7;
    }

    // Additional Charges
    if (invoiceData.additionalCharges.labourExpense > 0) {
      pdf.text('Labour Expense:', 25, yPosition);
      pdf.text(formatCurrency(invoiceData.additionalCharges.labourExpense), pageWidth - 25, yPosition, { align: 'right' });
      yPosition += 7;
    }

    if (invoiceData.additionalCharges.freightCharges > 0) {
      pdf.text('Freight Charges:', 25, yPosition);
      pdf.text(formatCurrency(invoiceData.additionalCharges.freightCharges), pageWidth - 25, yPosition, { align: 'right' });
      yPosition += 7;
    }

    // Tax
    if (invoiceData.taxAmount > 0) {
      pdf.text(`Tax (${invoiceData.taxRate}%):`, 25, yPosition);
      pdf.text(formatCurrency(invoiceData.taxAmount), pageWidth - 25, yPosition, { align: 'right' });
      yPosition += 7;
    }

    // Total
    yPosition = addLine(yPosition, [0, 0, 0], 1);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('TOTAL:', 25, yPosition);
    pdf.text(formatCurrency(invoiceData.totalAmount), pageWidth - 25, yPosition, { align: 'right' });
    yPosition += 10;

    if (invoiceData.customerBalanceDue !== undefined) {
      const outstandingBoxHeight = 15;
      addBox(20, yPosition, pageWidth - 40, outstandingBoxHeight, [255, 248, 220], [230, 200, 120]);
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(120, 72, 0);
      pdf.text(`Outstanding (before invoice): ${formatBalance(invoiceData.customerBalanceDue)}`, 25, yPosition + 6);
      pdf.text(`Projected after invoice: ${formatBalance(invoiceData.projectedBalanceAfterInvoice ?? invoiceData.customerBalanceDue)}`, 25, yPosition + 11);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'normal');
      yPosition += outstandingBoxHeight + 5;
    }

    // Notes
    if (invoiceData.notes && invoiceData.notes.trim() !== '') {
      checkNewPage(20);
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Notes:', 20, yPosition);
      yPosition += 7;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      const noteLines = pdf.splitTextToSize(invoiceData.notes, pageWidth - 40);
      pdf.text(noteLines, 20, yPosition);
      yPosition += noteLines.length * 4 + 5;
    }

    // Footer
    yPosition = pageHeight - 20;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'italic');
    pdf.setTextColor(100, 100, 100);
    pdf.text('This is a DRAFT invoice and is not a final bill.', 20, yPosition);
    pdf.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 20, yPosition, { align: 'right' });

    // Save PDF
    const fileName = `invoice-${invoiceData.invoiceNumber}-${Date.now()}.pdf`;
    pdf.save(fileName);
    
    return fileName;
  } catch (error) {
    console.error('Error generating invoice PDF:', error);
    throw new Error('Failed to generate invoice PDF');
  }
};

