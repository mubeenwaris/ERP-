'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trash2, RotateCcw, X } from 'lucide-react';
import { HeldInvoice, useHeldInvoices } from '@/hooks/pos/useHeldInvoices';
import { format } from 'date-fns';

interface HeldInvoicesListModalProps {
  isOpen: boolean;
  onClose: () => void;
  locationId?: string;
  onRestore: (heldInvoice: HeldInvoice) => void;
}

export default function HeldInvoicesListModal({
  isOpen,
  onClose,
  locationId,
  onRestore,
}: HeldInvoicesListModalProps) {
  const {
    heldInvoices,
    isLoading,
    getHeldInvoices,
    restoreHeldInvoice,
    deleteHeldInvoice,
  } = useHeldInvoices();

  const [selectedInvoice, setSelectedInvoice] = useState<HeldInvoice | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadHeldInvoices();
    }
  }, [isOpen, locationId]);

  const loadHeldInvoices = async () => {
    try {
      await getHeldInvoices(locationId);
    } catch (error) {
      // Error handling is done in the hook
    }
  };

  const handleRestore = async (invoice: HeldInvoice) => {
    try {
      const restored = await restoreHeldInvoice(invoice.id);
      onRestore(restored);
      onClose();
    } catch (error) {
      // Error handling is done in the hook
    }
  };

  const handleDelete = async (invoice: HeldInvoice, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete "${invoice.name || invoice.referenceNumber}"?`)) {
      try {
        await deleteHeldInvoice(invoice.id);
        if (selectedInvoice?.id === invoice.id) {
          setSelectedInvoice(null);
        }
      } catch (error) {
        // Error handling is done in the hook
      }
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm');
    } catch {
      return dateString;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Held Invoices</DialogTitle>
          <DialogDescription>
            View and manage invoices that were saved for later
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex gap-4 min-h-0">
          {/* Left: List of held invoices */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="text-sm text-gray-600 mb-2">
              {heldInvoices.length} {heldInvoices.length === 1 ? 'invoice' : 'invoices'} held
            </div>
            <ScrollArea className="flex-1 border rounded-lg">
              {isLoading ? (
                <div className="p-4 text-center text-gray-500">Loading...</div>
              ) : heldInvoices.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  No held invoices found
                </div>
              ) : (
                <div className="divide-y">
                  {heldInvoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      className={`p-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedInvoice?.id === invoice.id ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                      }`}
                      onClick={() => setSelectedInvoice(invoice)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-gray-900 truncate">
                            {invoice.name || invoice.referenceNumber}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {formatDate(invoice.heldAt)}
                          </div>
                          <div className="text-sm font-semibold text-gray-900 mt-1">
                            Rs. {Number(invoice.totalAmount).toFixed(2)}
                          </div>
                          {invoice.restoredAt && (
                            <div className="mt-1 text-xs font-medium text-blue-600">
                              Restored {formatDate(invoice.restoredAt)}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-1 ml-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => handleRestore(invoice)}
                            className="h-8 w-8 p-0"
                            title="Restore to cart"
                          >
                            <RotateCcw className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => handleDelete(invoice, e)}
                            className="h-8 w-8 p-0"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Right: Invoice details */}
          <div className="w-80 border rounded-lg p-4 flex flex-col">
            {selectedInvoice ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg">Details</h3>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedInvoice(null)}
                    className="h-6 w-6 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <ScrollArea className="flex-1">
                  <div className="space-y-3 text-sm">
                    <div>
                      <div className="text-gray-500">Reference</div>
                      <div className="font-medium">{selectedInvoice.referenceNumber}</div>
                    </div>

                    {selectedInvoice.name && (
                      <div>
                        <div className="text-gray-500">Name</div>
                        <div className="font-medium">{selectedInvoice.name}</div>
                      </div>
                    )}

                    <div>
                      <div className="text-gray-500">Held At</div>
                      <div className="font-medium">{formatDate(selectedInvoice.heldAt)}</div>
                    </div>

                    {selectedInvoice.customer && (
                      <div>
                        <div className="text-gray-500">Customer</div>
                        <div className="font-medium">{selectedInvoice.customer.name}</div>
                      </div>
                    )}

                    {selectedInvoice.location && (
                      <div>
                        <div className="text-gray-500">Location</div>
                        <div className="font-medium">{selectedInvoice.location.name}</div>
                      </div>
                    )}

                    {selectedInvoice.holder && (
                      <div>
                        <div className="text-gray-500">Held By</div>
                        <div className="font-medium">{selectedInvoice.holder.name}</div>
                      </div>
                    )}

                    <div className="space-y-2">
                      {selectedInvoice.restoredAt && (
                        <div>
                          <div className="text-gray-500">Last Restored</div>
                          <div className="font-medium">
                            {formatDate(selectedInvoice.restoredAt)}
                          </div>
                          {selectedInvoice.restorer && (
                            <div className="text-xs text-gray-500">
                              Restored by {selectedInvoice.restorer.name}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t">
                      <div className="text-gray-500 mb-2">Items ({selectedInvoice.items.length})</div>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {selectedInvoice.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <span className="truncate">{item.itemName}</span>
                            <span className="ml-2 font-medium">
                              {item.quantity} × Rs. {Number(item.unitPrice).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Subtotal</span>
                        <span className="font-medium">Rs. {Number(selectedInvoice.subtotal).toFixed(2)}</span>
                      </div>
                      {Number(selectedInvoice.discountAmount || 0) > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Discount</span>
                          <span className="font-medium text-red-600">
                            -Rs. {Number(selectedInvoice.discountAmount).toFixed(2)}
                          </span>
                        </div>
                      )}
                      {Number(selectedInvoice.taxAmount || 0) > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Tax ({Number(selectedInvoice.taxRate || 0)}%)</span>
                          <span className="font-medium">Rs. {Number(selectedInvoice.taxAmount).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-semibold text-base pt-1">
                        <span>Total</span>
                        <span>Rs. {Number(selectedInvoice.totalAmount).toFixed(2)}</span>
                      </div>
                    </div>

                    {selectedInvoice.notes && (
                      <div className="pt-2 border-t">
                        <div className="text-gray-500">Notes</div>
                        <div className="text-sm mt-1">{selectedInvoice.notes}</div>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                <div className="mt-4 pt-4 border-t">
                  <Button
                    className="w-full"
                    onClick={() => handleRestore(selectedInvoice)}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Restore to Cart
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                Select an invoice to view details
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

