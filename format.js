// Small helpers for showing and reading text, money and months.
import { YEAR, CURRENCY } from './config.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// 0 -> "January 2027", 12 -> "January 2028"
export function monthName(index) {
  return MONTHS[index % 12] + ' ' + (YEAR + Math.floor(index / 12));
}

// 1234.5 -> "1,234.50" and 1200 -> "1,200"
export function number(value) {
  const n = value || 0;
  const decimals = Number.isInteger(n) ? 0 : 2;
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// 1200 -> "AED 1,200"
export function money(value) {
  return CURRENCY + ' ' + number(value);
}

// Turns typed text into a number. Empty or unreadable text becomes null.
export function readNumber(text, allowNegative = false) {
  let clean = text.replace(/[^\d.,-]/g, '');
  if (/^-?\d+,\d{1,2}$/.test(clean)) clean = clean.replace(',', '.'); // "12,50" means 12.50
  const n = parseFloat(clean.replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  const limited = Math.min(1e9, Math.max(allowNegative ? -1e9 : 0, n));
  return Math.round(limited * 100) / 100;
}
