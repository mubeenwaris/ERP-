import { InvoiceData } from '@/types/pos';

export const printInvoice = (invoiceData: InvoiceData, brandingName: string = 'Malind Tech') => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    console.error('Failed to open print window');
    return;
  }

  // Format currency
  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatBalanceStatus = (value: number | null) => {
    if (value === null || isNaN(value)) {
      return '$0.00';
    }
    if (value > 0) {
      return `${formatCurrency(value)} (Owes)`;
    }
    if (value < 0) {
      return `${formatCurrency(Math.abs(value))} (Credit)`;
    }
    return '$0.00 (Settled)';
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

  const outstandingBalance = invoiceData.customerBalanceDue ?? null;
  const projectedBalanceAfterInvoice =
    invoiceData.projectedBalanceAfterInvoice ??
    (outstandingBalance !== null ? outstandingBalance + invoiceData.totalAmount : null);

  // Generate items table HTML
  const itemsTableRows = invoiceData.items.map(item => `
    <tr>
      <td>${item.itemName}</td>
      <td style="text-align: center;">${item.quantity}</td>
      <td style="text-align: right;">${formatCurrency(item.unitPrice)}</td>
      <td style="text-align: right;">${item.itemDiscountAmount > 0 ? formatCurrency(item.itemDiscountAmount) : '-'}</td>
      <td style="text-align: right;">${formatCurrency(item.lineTotal)}</td>
    </tr>
  `).join('');

  // Generate financial summary HTML
  const financialSummary = `
    <tr>
      <td><strong>Subtotal:</strong></td>
      <td style="text-align: right;"><strong>${formatCurrency(invoiceData.subtotal)}</strong></td>
    </tr>
    ${invoiceData.itemDiscounts > 0 ? `
    <tr>
      <td>Item Discounts:</td>
      <td style="text-align: right;">-${formatCurrency(invoiceData.itemDiscounts)}</td>
    </tr>
    ` : ''}
    ${invoiceData.saleDiscount.amount > 0 ? `
    <tr>
      <td>Sale Discount ${invoiceData.saleDiscount.type === 'PERCENTAGE' ? `(${invoiceData.saleDiscount.value}%)` : ''}:</td>
      <td style="text-align: right;">-${formatCurrency(invoiceData.saleDiscount.amount)}</td>
    </tr>
    ` : ''}
    ${invoiceData.additionalCharges.labourExpense > 0 ? `
    <tr>
      <td>Labour Expense:</td>
      <td style="text-align: right;">${formatCurrency(invoiceData.additionalCharges.labourExpense)}</td>
    </tr>
    ` : ''}
    ${invoiceData.additionalCharges.freightCharges > 0 ? `
    <tr>
      <td>Freight Charges:</td>
      <td style="text-align: right;">${formatCurrency(invoiceData.additionalCharges.freightCharges)}</td>
    </tr>
    ` : ''}
    ${invoiceData.taxAmount > 0 ? `
    <tr>
      <td>Tax (${invoiceData.taxRate}%):</td>
      <td style="text-align: right;">${formatCurrency(invoiceData.taxAmount)}</td>
    </tr>
    ` : ''}
    <tr style="border-top: 2px solid #000;">
      <td><strong>TOTAL:</strong></td>
      <td style="text-align: right;"><strong>${formatCurrency(invoiceData.totalAmount)}</strong></td>
    </tr>
    ${outstandingBalance !== null ? `
    <tr style="background: #fef3c7;">
      <td>Outstanding (before invoice):</td>
      <td style="text-align: right; color: #92400e;"><strong>${formatBalanceStatus(outstandingBalance)}</strong></td>
    </tr>
    ${projectedBalanceAfterInvoice !== null ? `
    <tr style="background: #fffbeb;">
      <td>Projected after invoice:</td>
      <td style="text-align: right; color: #92400e;"><strong>${formatBalanceStatus(projectedBalanceAfterInvoice)}</strong></td>
    </tr>
    ` : ''}
    ` : ''}
  `;

  // Customer information HTML
  const customerInfo = invoiceData.customer ? `
    <div style="margin-bottom: 20px;">
      <h3 style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold;">BILL TO:</h3>
      <p style="margin: 5px 0;">${invoiceData.customer.name}</p>
      ${invoiceData.customer.email ? `<p style="margin: 5px 0;">Email: ${invoiceData.customer.email}</p>` : ''}
      ${invoiceData.customer.phone ? `<p style="margin: 5px 0;">Phone: ${invoiceData.customer.phone}</p>` : ''}
      ${outstandingBalance !== null ? `
      <div style="margin-top: 10px; padding: 10px; background: #fef3c7; border: 1px solid #facc15; border-radius: 6px; font-size: 12px; color: #854d0e;">
        <div style="display: flex; justify-content: space-between;">
          <span>Outstanding Balance:</span>
          <strong>${formatBalanceStatus(outstandingBalance)}</strong>
        </div>
        ${projectedBalanceAfterInvoice !== null ? `
        <div style="display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px;">
          <span>Projected After Invoice:</span>
          <strong>${formatBalanceStatus(projectedBalanceAfterInvoice)}</strong>
        </div>
        ` : ''}
      </div>
      ` : ''}
    </div>
    ${invoiceData.biltyAddress && invoiceData.biltyAddress.trim() !== '' ? `
    <div style="margin-bottom: 20px;">
      <h3 style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold;">SHIP TO:</h3>
      <p style="margin: 5px 0;">${invoiceData.biltyAddress}</p>
      ${invoiceData.biltyContact ? `<p style="margin: 5px 0;">Contact: ${invoiceData.biltyContact}</p>` : ''}
    </div>
    ` : ''}
  ` : `
    <div style="margin-bottom: 20px;">
      <p style="margin: 5px 0;">Customer: Walk-in Customer</p>
    </div>
  `;

  const printContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Invoice ${invoiceData.invoiceNumber}</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none !important; }
          }
          body {
            font-family: Arial, sans-serif;
            margin: 20px;
            padding: 0;
            color: #000;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #000;
            padding-bottom: 20px;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: bold;
          }
          .header .draft-badge {
            display: inline-block;
            background: #ff6b6b;
            color: white;
            padding: 5px 15px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            margin-top: 10px;
          }
          .invoice-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
          }
          .invoice-info div {
            flex: 1;
          }
          .invoice-info h3 {
            margin: 0 0 10px 0;
            font-size: 14px;
            font-weight: bold;
          }
          .invoice-info p {
            margin: 5px 0;
            font-size: 12px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          table th {
            background: #3b82f6;
            color: white;
            padding: 10px;
            text-align: left;
            font-weight: bold;
            font-size: 12px;
          }
          table th:nth-child(2),
          table th:nth-child(3),
          table th:nth-child(4),
          table th:nth-child(5) {
            text-align: right;
          }
          table td {
            padding: 8px 10px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 11px;
          }
          table td:nth-child(2),
          table td:nth-child(3),
          table td:nth-child(4),
          table td:nth-child(5) {
            text-align: right;
          }
          table tr:nth-child(even) {
            background: #f9fafb;
          }
          .summary-table {
            width: 100%;
            margin-top: 20px;
          }
          .summary-table td {
            padding: 5px 10px;
            border: none;
          }
          .summary-table tr:last-child {
            border-top: 2px solid #000;
            font-weight: bold;
            font-size: 14px;
          }
          .notes {
            margin-top: 20px;
            padding: 10px;
            background: #f9fafb;
            border-left: 4px solid #3b82f6;
          }
          .notes h4 {
            margin: 0 0 5px 0;
            font-size: 12px;
            font-weight: bold;
          }
          .notes p {
            margin: 0;
            font-size: 11px;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 10px;
            color: #6b7280;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${brandingName.toUpperCase()}</h1>
          <h2 style="margin: 10px 0; font-size: 20px;">INVOICE</h2>
          <div class="draft-badge">DRAFT</div>
        </div>

        <div class="invoice-info">
          <div>
            <h3>Invoice Information</h3>
            <p><strong>Invoice #:</strong> ${invoiceData.invoiceNumber}</p>
            <p><strong>Date:</strong> ${formatDate(invoiceData.date)}</p>
            <p><strong>Location:</strong> ${invoiceData.location.name}</p>
            ${invoiceData.location.address ? `<p><strong>Address:</strong> ${invoiceData.location.address}</p>` : ''}
          </div>
        </div>

        ${customerInfo}

        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Discount</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsTableRows}
          </tbody>
        </table>

        <table class="summary-table">
          <tbody>
            ${financialSummary}
          </tbody>
        </table>

        ${invoiceData.notes && invoiceData.notes.trim() !== '' ? `
        <div class="notes">
          <h4>Notes:</h4>
          <p>${invoiceData.notes}</p>
        </div>
        ` : ''}

        <div class="footer">
          <p>This is a DRAFT invoice and is not a final bill.</p>
          <p>Generated: ${new Date().toLocaleString()}</p>
        </div>
      </body>
    </html>
  `;

  printWindow.document.write(printContent);
  printWindow.document.close();
  printWindow.focus();
  
  // Wait for content to load, then print
  setTimeout(() => {
    printWindow.print();
  }, 250);
};

