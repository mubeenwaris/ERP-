'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { HoldInvoiceData } from '@/hooks/pos/useHeldInvoices';

interface HoldInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: HoldInvoiceData) => Promise<void>;
  defaultName?: string;
  cartItemsCount: number;
  totalAmount: number;
}

export default function HoldInvoiceModal({
  isOpen,
  onClose,
  onConfirm,
  defaultName,
  cartItemsCount,
  totalAmount,
}: HoldInvoiceModalProps) {
  console.log('HoldInvoiceModal render - isOpen:', isOpen, 'cartItemsCount:', cartItemsCount, 'totalAmount:', totalAmount, 'typeof totalAmount:', typeof totalAmount);
  const [name, setName] = useState(defaultName || '');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Ensure we have valid numbers
  const displayItemCount = cartItemsCount ?? 0;
  const displayTotal = typeof totalAmount === 'number' && !isNaN(totalAmount) ? totalAmount : 0;

  const handleSubmit = async () => {
    if (!name.trim()) {
      return; // Don't allow empty name for now, or make it optional
    }

    setIsLoading(true);
    try {
      // The parent component will provide the full HoldInvoiceData
      await onConfirm({ name: name.trim(), notes: notes.trim() } as any);
      setName('');
      setNotes('');
      onClose();
    } catch (error) {
      // Error handling is done in the parent
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Hold Invoice</DialogTitle>
          <DialogDescription>
            Save this invoice for later. You can restore it anytime from the held invoices list.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Invoice Name/Reference (Optional)</Label>
            <Input
              id="name"
              placeholder="e.g., Customer Order #123, Large Order, etc."
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isLoading && cartItemsCount > 0) {
                  handleSubmit();
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this invoice..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-4 text-sm border border-gray-300 dark:border-gray-600 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-700 dark:text-gray-300 font-medium">Items:</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100 text-base">{displayItemCount}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-300 dark:border-gray-600">
              <span className="text-gray-700 dark:text-gray-300 font-semibold">Total Amount:</span>
              <span className="font-bold text-lg text-green-600 dark:text-green-400">Rs. {displayTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading || cartItemsCount === 0}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Holding...
              </>
            ) : (
              'Hold Invoice'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

