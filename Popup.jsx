// The white box used by every popup window.
import { useEffect, useRef } from 'react';

export default function Popup({ title, onClose, beforeTitle, children }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector('form .input')?.focus(); // start typing straight away
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }} // click outside to close
    >
      <div className="popup">
        {beforeTitle}
        <div className="title-row">
          <h2>{title}</h2>
          <button className="delete" onClick={onClose} aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
