/**
 * Currency formatting utility
 * Formats amounts as Pakistani Rupees (Rs.)
 */

/**
 * Formats a number as Pakistani Rupees currency
 * @param amount - The amount to format
 * @returns Formatted string like "Rs. 100.00"
 */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return 'Rs. 0.00';
  }
  return `Rs. ${Number(amount).toFixed(2)}`;
}

/**
 * Formats a balance status with currency
 * Used for customer balances (Owes/Credit/Settled)
 * @param value - The balance value
 * @returns Formatted string like "Rs. 100.00 (Owes)" or "Rs. 0.00 (Settled)"
 */
export function formatBalanceStatus(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) {
    return 'Rs. 0.00 (Settled)';
  }
  const numValue = Number(value);
  if (numValue > 0) {
    return `${formatCurrency(numValue)} (Owes)`;
  }
  if (numValue < 0) {
    return `${formatCurrency(Math.abs(numValue))} (Credit)`;
  }
  return 'Rs. 0.00 (Settled)';
}

/**
 * Formats currency for display in balance contexts
 * @param value - The balance value
 * @returns Formatted string with status
 */
export function formatCustomerBalance(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) {
    return 'Rs. 0.00 (Paid Up)';
  }
  const numValue = Number(value);
  if (numValue > 0) {
    return `${formatCurrency(numValue)} (Owes)`;
  }
  if (numValue < 0) {
    return `${formatCurrency(Math.abs(numValue))} (Credit)`;
  }
  return 'Rs. 0.00 (Paid Up)';
}

