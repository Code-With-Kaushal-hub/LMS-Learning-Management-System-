import { useEffect } from "react";

export default function Modal({ title, size = "", onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop-custom d-flex align-items-center justify-content-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal-dialog w-100 my-0 ${size === "lg" ? "modal-lg" : ""}`}>
        <div className="modal-content shadow-lg border-0 rounded-4 overflow-hidden">
          <div className="modal-header">
            <h5 className="modal-title fw-bold">{title}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-footer bg-light">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
