// A box for typing an amount. It updates the totals on every key press,
// and tidies the number (1200 becomes 1,200) when you leave the box.
import { useState } from 'react';
import { number, readNumber } from '../format.js';

export default function MoneyInput({ value, onChange, onFocus, label, allowNegative }) {
  const [typing, setTyping] = useState(null); // the exact text while you type, else null
  const tidy = value === null || value === undefined ? '' : number(value);

  return (
    <input
      className="input money"
      inputMode={allowNegative ? 'text' : 'decimal'}
      autoComplete="off"
      placeholder="0"
      aria-label={label}
      value={typing ?? tidy}
      onFocus={(e) => { e.target.select(); if (onFocus) onFocus(); }}
      onChange={(e) => { setTyping(e.target.value); onChange(readNumber(e.target.value, allowNegative)); }}
      onBlur={() => setTyping(null)}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.target.form) e.target.blur(); }}
    />
  );
}
