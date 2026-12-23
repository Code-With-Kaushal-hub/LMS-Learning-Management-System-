import { useEffect, useState } from "react";
import { api } from "../api.js";
import { formatDate } from "../utils.js";

export default function NotificationsPage({ user, navigate, refreshUnread, notify }) {
  const [list, setList] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.getNotifications();
      setList(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
      await refreshUnread();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("#/login");
      return;
    }
    load();
  }, [user]);

  const markAll = async () => {
    try {
      await api.markAllNotificationsRead();
      notify("All notifications marked as read", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleClick = async (n) => {
    try {
      await api.markNotificationRead(n._id);
      await refreshUnread();
      if (
        ["enrollment", "course", "assignment", "submission", "quiz"].includes(n.type) &&
        n.relatedId
      ) {
        navigate(`#/course/${n.relatedId}`);
      } else {
        load();
      }
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">Notifications</h1>
          <p className="text-muted mb-0">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={markAll}>
            Mark all as read
          </button>
        )}
      </div>

      <div className="card border shadow-sm rounded-4 overflow-hidden">
        {list.length === 0 ? (
          <div className="text-center p-5">
            <h5 className="fw-bold">All caught up!</h5>
            <p className="text-muted mb-0">No notifications yet.</p>
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {list.map((n) => (
              <button
                key={n._id}
                type="button"
                className={`list-group-item list-group-item-action p-3 ${
                  n.isRead ? "" : "notif-unread"
                }`}
                onClick={() => handleClick(n)}
              >
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <div className="d-flex align-items-center gap-2">
                    {!n.isRead && (
                      <span
                        className="rounded-circle bg-primary d-inline-block"
                        style={{ width: 8, height: 8 }}
                      />
                    )}
                    <strong className="text-dark">{n.title}</strong>
                  </div>
                  <small className="text-muted">{formatDate(n.createdAt)}</small>
                </div>
                <div className="small text-muted">{n.message}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
