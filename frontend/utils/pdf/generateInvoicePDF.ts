import jsPDF from 'jspdf';
import { formatCurrency, formatBalanceStatus } from '@/lib/currency';
import { InvoiceData } from '@/types/pos';

export const generateInvoicePDF = (invoiceData: InvoiceData, brandingName: string = 'Malind Tech') => {
  try {
    const pdf = new jsPDF('p', 'mm', 'a5');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 10;
    const contentWidth = pageWidth - margin * 2;
    let y = 15;

    const formatDate = (date: Date) =>
      date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

    const addKeyValue = (label: string, value: string) => {
      pdf.setFontSize(9);
      pdf.text(`${label}:`, margin, y);
      pdf.text(value, margin + 35, y);
      y += 5;
    };

    const addDivider = () => {
      pdf.setDrawColor(200);
      pdf.line(margin, y, margin + contentWidth, y);
      y += 4;
    };

    // Header
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text(brandingName, margin + contentWidth / 2, y, { align: 'center' });
    y += 6;
    pdf.setFontSize(11);
    pdf.text('Sales Invoice', margin + contentWidth / 2, y, { align: 'center' });
    y += 4;
    pdf.setFontSize(8);
    if (invoiceData.location.address) {
      pdf.text(invoiceData.location.address, margin + contentWidth / 2, y, { align: 'center' });
      y += 4;
    }
    addDivider();

    // Invoice meta
    pdf.setFont('helvetica', 'normal');
    addKeyValue('Invoice', `#${invoiceData.invoiceNumber}`);
    addKeyValue('Date', formatDate(invoiceData.date));
    addKeyValue('Location', invoiceData.location.name);
    if (invoiceData.customer) {
      addKeyValue('Buyer', invoiceData.customer.name);
      if (invoiceData.customer.phone) addKeyValue('Phone', invoiceData.customer.phone);
      if (invoiceData.customer.email) addKeyValue('Email', invoiceData.customer.email);
    } else {
      addKeyValue('Buyer', 'Walk-in Customer');
    }
    if (invoiceData.biltyAddress?.trim()) {
      addKeyValue('Ship To', invoiceData.biltyAddress);
      if (invoiceData.biltyContact) addKeyValue('Contact', invoiceData.biltyContact);
    }
    addDivider();

    // Items table
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    const columns = [
      { label: 'Item', width: 70 },
      { label: 'Qty', width: 15 },
      { label: 'Rate', width: 25 },
      { label: 'Disc', width: 25 },
      { label: 'Value', width: 25 },
    ];
    let currentX = margin;
    columns.forEach((col) => {
      pdf.text(col.label, currentX + 1, y);
      currentX += col.width;
    });
    y += 4;
    pdf.setDrawColor(150);
    pdf.line(margin, y, margin + contentWidth, y);
    y += 4;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    if (invoiceData.items.length === 0) {
      pdf.text('No items added', margin, y);
      y += 5;
    } else {
      invoiceData.items.forEach((item) => {
        if (y > pdf.internal.pageSize.getHeight() - 30) {
          pdf.addPage();
          y = 15;
        }
        currentX = margin;
        const name = item.itemName.length > 38 ? `${item.itemName.slice(0, 35)}...` : item.itemName;
        pdf.text(name, currentX, y);
        currentX += columns[0].width;
        pdf.text(String(item.quantity), currentX, y, { align: 'right' });
        currentX += columns[1].width;
        pdf.text(formatCurrency(item.unitPrice), currentX, y, { align: 'right' });
        currentX += columns[2].width;
        pdf.text(
          item.itemDiscountAmount > 0 ? formatCurrency(item.itemDiscountAmount) : '-',
          currentX,
          y,
          { align: 'right' },
        );
        currentX += columns[3].width;
        pdf.text(formatCurrency(item.lineTotal), currentX, y, { align: 'right' });
        y += 5;
      });
    }
    y += 4;
    addDivider();

    // Summary
    const summaryRows: Array<{ label: string; value: string }> = [
      { label: 'Subtotal', value: formatCurrency(invoiceData.subtotal) },
    ];
    if (invoiceData.itemDiscounts > 0) {
      summaryRows.push({ label: 'Item Discounts', value: `-${formatCurrency(invoiceData.itemDiscounts)}` });
    }
    if (invoiceData.saleDiscount.amount > 0) {
      summaryRows.push({
        label:
          'Sale Discount' +
          (invoiceData.saleDiscount.type === 'PERCENTAGE' ? ` (${invoiceData.saleDiscount.value}%)` : ''),
        value: `-${formatCurrency(invoiceData.saleDiscount.amount)}`,
      });
    }
    if (invoiceData.additionalCharges.labourExpense > 0) {
      summaryRows.push({
        label: 'Labour Expense',
        value: formatCurrency(invoiceData.additionalCharges.labourExpense),
      });
    }
    if (invoiceData.additionalCharges.freightCharges > 0) {
      summaryRows.push({
        label: 'Freight Charges',
        value: formatCurrency(invoiceData.additionalCharges.freightCharges),
      });
    }
    if (invoiceData.taxAmount > 0) {
      summaryRows.push({
        label: `Sales Tax (${invoiceData.taxRate}%)`,
        value: formatCurrency(invoiceData.taxAmount),
      });
    }
    summaryRows.push({ label: 'Total', value: formatCurrency(invoiceData.totalAmount) });

    summaryRows.forEach((row, index) => {
      pdf.setFont('helvetica', index === summaryRows.length - 1 ? 'bold' : 'normal');
      pdf.setFontSize(index === summaryRows.length - 1 ? 11 : 9);
      pdf.text(row.label, margin, y);
      pdf.text(row.value, margin + contentWidth, y, { align: 'right' });
      y += 5;
    });

    if (invoiceData.customerBalanceDue !== undefined) {
      y += 2;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.text('Outstanding (before):', margin, y);
      pdf.text(formatBalanceStatus(invoiceData.customerBalanceDue), margin + contentWidth, y, { align: 'right' });
      y += 5;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text('Projected (after):', margin, y);
      pdf.text(
        formatBalanceStatus(invoiceData.projectedBalanceAfterInvoice ?? invoiceData.customerBalanceDue),
        margin + contentWidth,
        y,
        { align: 'right' },
      );
      y += 6;
    }

    if (invoiceData.notes?.trim()) {
      addDivider();
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.text('Notes:', margin, y);
      y += 4;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      const noteLines = pdf.splitTextToSize(invoiceData.notes, contentWidth);
      pdf.text(noteLines, margin, y);
      y += noteLines.length * 4 + 2;
    }

    addDivider();
    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(8);
    pdf.text('Thank you for your business', margin + contentWidth / 2, y, { align: 'center' });
    y += 4;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.text('Developed by Malind Tech', margin + contentWidth / 2, y, { align: 'center' });

    const fileName = `invoice-${invoiceData.invoiceNumber}-${Date.now()}.pdf`;
    pdf.save(fileName);
    return fileName;
  } catch (error) {
    console.error('Error generating invoice PDF:', error);
    throw new Error('Failed to generate invoice PDF');
  }
};

