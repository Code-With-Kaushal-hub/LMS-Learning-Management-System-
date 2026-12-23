import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import Navbar from "./components/Navbar.jsx";
import Toasts from "./components/Toasts.jsx";
import CatalogPage from "./components/CatalogPage.jsx";
import { LoginPage, RegisterPage } from "./components/AuthPages.jsx";
import MyLearningPage from "./components/MyLearningPage.jsx";
import CourseDetailPage from "./components/CourseDetailPage.jsx";
import InstructorPage from "./components/InstructorPage.jsx";
import AdminPage from "./components/AdminPage.jsx";
import NotificationsPage from "./components/NotificationsPage.jsx";
import ProfilePage from "./components/ProfilePage.jsx";

function parseRoute() {
  const raw = (window.location.hash || "#/catalog").slice(1);
  const parts = raw.split("/").filter(Boolean);
  return { name: parts[0] || "catalog", param: parts[1] || null };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [route, setRoute] = useState(parseRoute);
  const [booting, setBooting] = useState(true);
  const [dbError, setDbError] = useState("");
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((hash) => {
    if (window.location.hash === hash) {
      setRoute(parseRoute());
    } else {
      window.location.hash = hash;
    }
  }, []);

  const refreshUnread = useCallback(async () => {
    try {
      const res = await api.getNotifications();
      setUnreadCount(res.unreadCount || 0);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const h = await api.health();
        if (!h.dbConnected) {
          setDbError(
            "Database is currently disconnected. Check Mongo_URL in backend/.env and MongoDB connectivity."
          );
        }
      } catch {
        setDbError("Unable to reach the backend API server on port 3000.");
      }

      try {
        const me = await api.me();
        setUser(me.user);
        await refreshUnread();
      } catch {
        setUser(null);
      } finally {
        setBooting(false);
      }
    })();
  }, [refreshUnread]);

  const handleAuthSuccess = async (loggedUser) => {
    setUser(loggedUser);
    await refreshUnread();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
      setUser(null);
      setUnreadCount(0);
      notify("Logged out successfully", "success");
      navigate("#/catalog");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const renderPage = () => {
    if (booting) {
      return (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
          <p className="text-muted mt-2">Loading LearnHub...</p>
        </div>
      );
    }

    switch (route.name) {
      case "login":
        return (
          <LoginPage
            onAuthSuccess={handleAuthSuccess}
            navigate={navigate}
            notify={notify}
          />
        );
      case "register":
        return (
          <RegisterPage
            onAuthSuccess={handleAuthSuccess}
            navigate={navigate}
            notify={notify}
          />
        );
      case "my-learning":
        return <MyLearningPage user={user} navigate={navigate} />;
      case "course":
        return route.param ? (
          <CourseDetailPage
            courseId={route.param}
            user={user}
            navigate={navigate}
            notify={notify}
            refreshUnread={refreshUnread}
          />
        ) : (
          <CatalogPage user={user} navigate={navigate} />
        );
      case "instructor":
        return <InstructorPage user={user} navigate={navigate} notify={notify} />;
      case "admin":
        return <AdminPage user={user} navigate={navigate} notify={notify} />;
      case "notifications":
        return (
          <NotificationsPage
            user={user}
            navigate={navigate}
            refreshUnread={refreshUnread}
            notify={notify}
          />
        );
      case "profile":
        return (
          <ProfilePage
            user={user}
            setUser={setUser}
            navigate={navigate}
            notify={notify}
          />
        );
      case "catalog":
      default:
        return <CatalogPage user={user} navigate={navigate} />;
    }
  };

  return (
    <>
      <Navbar
        user={user}
        unreadCount={unreadCount}
        routeName={route.name}
        navigate={navigate}
        onLogout={handleLogout}
      />
      {dbError && (
        <div className="alert alert-warning rounded-0 text-center mb-0 py-2 small fw-medium">
          {dbError}
        </div>
      )}
      <main className="container py-4 pb-5">{renderPage()}</main>
      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
