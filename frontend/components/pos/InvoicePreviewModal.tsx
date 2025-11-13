'use client';

import { useRef } from 'react';
import { X, FileText, Printer, Download, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvoiceData } from '@/types/pos';
import { generateInvoicePDF } from '@/utils/pdf/generateInvoicePDF';
import { printInvoice } from '@/utils/print/printInvoice';
import { useBranding } from '@/hooks/useBranding';

interface InvoicePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceData: InvoiceData | null;
  onSaveInvoice: () => Promise<void>;
  isSaving: boolean;
}

export default function InvoicePreviewModal({
  isOpen,
  onClose,
  invoiceData,
  onSaveInvoice,
  isSaving,
}: InvoicePreviewModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const { data: branding } = useBranding();
  const brandingName = branding?.name || 'Malind Tech';

  if (!isOpen || !invoiceData) return null;

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatBalanceStatus = (value: number | undefined | null) => {
    if (value === undefined || value === null || isNaN(value)) {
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

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handlePrint = () => {
    printInvoice(invoiceData, brandingName);
  };

  const handleExportPDF = () => {
    try {
      generateInvoicePDF(invoiceData, brandingName);
    } catch (error) {
      console.error('Error exporting PDF:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-blue-600">
          <div>
            <h2 className="text-2xl font-semibold text-white">Invoice Preview</h2>
            <p className="text-sm text-blue-100 mt-1">
              {invoiceData.invoiceNumber} - {formatDate(invoiceData.date)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-white hover:bg-blue-700 hover:text-white"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Invoice Content */}
        <div className="p-6 overflow-y-auto flex-1" ref={invoiceRef}>
          <div className="space-y-6">
            {/* Company Header */}
            <div className="text-center border-b pb-4">
              <h1 className="text-3xl font-bold text-gray-900">{brandingName.toUpperCase()}</h1>
              <p className="text-gray-600">Inventory Management System</p>
              <div className="mt-2">
                <span className="inline-block bg-red-500 text-white px-4 py-1 rounded-full text-sm font-bold">
                  DRAFT
                </span>
              </div>
            </div>

            {/* Invoice Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Invoice Information</h3>
                <p className="text-sm text-gray-600">Invoice #: {invoiceData.invoiceNumber}</p>
                <p className="text-sm text-gray-600">Date: {formatDate(invoiceData.date)}</p>
                <p className="text-sm text-gray-600">Location: {invoiceData.location.name}</p>
                {invoiceData.location.address && (
                  <p className="text-sm text-gray-600">Address: {invoiceData.location.address}</p>
                )}
              </div>
            </div>

            {/* Customer Info */}
            {invoiceData.customer ? (
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-2">Bill To:</h3>
                <p className="text-sm text-gray-600">{invoiceData.customer.name}</p>
                {invoiceData.customer.email && (
                  <p className="text-sm text-gray-600">Email: {invoiceData.customer.email}</p>
                )}
                {invoiceData.customer.phone && (
                  <p className="text-sm text-gray-600">Phone: {invoiceData.customer.phone}</p>
                )}
                {invoiceData.customerBalanceDue !== undefined && (
                  <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-md p-3">
                    <div className="flex justify-between text-sm text-yellow-800">
                      <span>Outstanding Balance:</span>
                      <span className="font-semibold">
                        {formatBalanceStatus(invoiceData.customerBalanceDue)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-yellow-900 mt-1">
                      <span>Projected After Invoice:</span>
                      <span className="font-semibold">
                        {formatBalanceStatus(
                          invoiceData.projectedBalanceAfterInvoice ?? invoiceData.customerBalanceDue
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-t pt-4">
                <p className="text-sm text-gray-600">Customer: Walk-in Customer</p>
              </div>
            )}

            {/* Ship To (Bilty Address) */}
            {invoiceData.biltyAddress && invoiceData.biltyAddress.trim() !== '' && (
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-2">Ship To:</h3>
                <p className="text-sm text-gray-600">{invoiceData.biltyAddress}</p>
                {invoiceData.biltyContact && (
                  <p className="text-sm text-gray-600">Contact: {invoiceData.biltyContact}</p>
                )}
              </div>
            )}

            {/* Items Table */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-900 mb-3">Items</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-blue-600 text-white">
                      <th className="text-left py-2 px-3 font-semibold">Item</th>
                      <th className="text-center py-2 px-3 font-semibold">Qty</th>
                      <th className="text-right py-2 px-3 font-semibold">Unit Price</th>
                      <th className="text-right py-2 px-3 font-semibold">Discount</th>
                      <th className="text-right py-2 px-3 font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.items.length > 0 ? (
                      invoiceData.items.map((item, index) => (
                        <tr
                          key={item.id}
                          className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}
                        >
                          <td className="py-2 px-3 text-gray-900">{item.itemName}</td>
                          <td className="text-center py-2 px-3 text-gray-900">{item.quantity}</td>
                          <td className="text-right py-2 px-3 text-gray-900">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="text-right py-2 px-3 text-gray-900">
                            {item.itemDiscountAmount > 0
                              ? formatCurrency(item.itemDiscountAmount)
                              : '-'}
                          </td>
                          <td className="text-right py-2 px-3 text-gray-900 font-medium">
                            {formatCurrency(item.lineTotal)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-gray-500">
                          No items found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-900 mb-3">Financial Summary</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-900">Subtotal:</span>
                  <span className="text-gray-900">{formatCurrency(invoiceData.subtotal)}</span>
                </div>
                {invoiceData.itemDiscounts > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-900">Item Discounts:</span>
                    <span className="text-gray-900">
                      -{formatCurrency(invoiceData.itemDiscounts)}
                    </span>
                  </div>
                )}
                {invoiceData.saleDiscount.amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-900">
                      Sale Discount
                      {invoiceData.saleDiscount.type === 'PERCENTAGE'
                        ? ` (${invoiceData.saleDiscount.value}%)`
                        : ''}
                      :
                    </span>
                    <span className="text-gray-900">
                      -{formatCurrency(invoiceData.saleDiscount.amount)}
                    </span>
                  </div>
                )}
                {invoiceData.additionalCharges.labourExpense > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-900">Labour Expense:</span>
                    <span className="text-gray-900">
                      {formatCurrency(invoiceData.additionalCharges.labourExpense)}
                    </span>
                  </div>
                )}
                {invoiceData.additionalCharges.freightCharges > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-900">Freight Charges:</span>
                    <span className="text-gray-900">
                      {formatCurrency(invoiceData.additionalCharges.freightCharges)}
                    </span>
                  </div>
                )}
                {invoiceData.taxAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-900">Tax ({invoiceData.taxRate}%):</span>
                    <span className="text-gray-900">{formatCurrency(invoiceData.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-lg border-t pt-2 mt-2">
                  <span className="text-gray-900">Total:</span>
                  <span className="text-gray-900">{formatCurrency(invoiceData.totalAmount)}</span>
                </div>
                {invoiceData.customerBalanceDue !== undefined && (
                  <div className="flex flex-col gap-1 bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2 mt-3 text-sm text-yellow-900">
                    <div className="flex justify-between">
                      <span>Outstanding (before invoice):</span>
                      <span className="font-semibold">
                        {formatBalanceStatus(invoiceData.customerBalanceDue)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Projected after invoice:</span>
                      <span className="font-semibold">
                        {formatBalanceStatus(
                          invoiceData.projectedBalanceAfterInvoice ?? invoiceData.customerBalanceDue
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Notes */}
            {invoiceData.notes && invoiceData.notes.trim() !== '' && (
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-2">Notes:</h3>
                <p className="text-sm text-gray-600">{invoiceData.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer with Action Buttons */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
          <Button
            onClick={onClose}
            variant="outline"
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 hover:border-gray-400 px-6 py-2 font-medium transition-colors"
          >
            Close
          </Button>

          <div className="flex space-x-3">
            <Button
              onClick={handlePrint}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </Button>
            <Button
              onClick={handleExportPDF}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export PDF
            </Button>
            <Button
              onClick={onSaveInvoice}
              disabled={isSaving}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Invoice
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

