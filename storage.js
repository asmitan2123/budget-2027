// Saving and loading. Your numbers stay in this browser, on this device.
import { createEmptyData, checkData } from './calculations.js';

const KEY = 'honey-budget-2027'; // changing this name makes the site look empty

export function loadData() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
    if (text) return checkData(JSON.parse(text));
  } catch (error) {
    // Keep a copy of data we could not read, instead of losing it.
    try { if (text) localStorage.setItem(KEY + '-damaged', text); } catch { /* storage is blocked */ }
  }
  return createEmptyData();
}

// Returns false if the browser refused to save.
export function saveData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Downloads everything as one file.
export function downloadBackup(data, day) {
  const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `budget-2027-backup-${day}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
