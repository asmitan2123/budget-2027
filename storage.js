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

// Saves everything as one file. Returns false if you cancelled.
export async function downloadBackup(data, day) {
  const name = `budget-2027-backup-${day}.json`;
  const file = new File([JSON.stringify(data, null, 2)], name, { type: 'application/json' });

  // An iPhone Home Screen app cannot always download, so open the Share menu (Save to Files).
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === 'AbortError') return false; // you closed the Share menu
    }
  }

  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  return true;
}
