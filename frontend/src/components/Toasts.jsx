export default function Toasts({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-stack">
      {toasts.map((t) => {
        const bg =
          t.type === "success"
            ? "text-bg-success"
            : t.type === "error"
              ? "text-bg-danger"
              : "text-bg-dark";
        return (
          <div
            key={t.id}
            className={`toast show align-items-center border-0 shadow ${bg}`}
            role="alert"
          >
            <div className="d-flex">
              <div className="toast-body fw-medium">{t.message}</div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                aria-label="Close"
                onClick={() => onDismiss(t.id)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
