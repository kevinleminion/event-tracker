import { useEffect, useRef } from 'react';

// base behaviour for modals (pop ups)
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    // React's StrictMode runs effects twice in development.
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose} // fires when the user presses Escape
      onClick={(e) => {
        // A click on the dark backdrop lands on the <dialog> element itself.
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  );
}
