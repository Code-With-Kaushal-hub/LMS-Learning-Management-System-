import { initials, safeUrl } from "../utils.js";

export default function Navbar({ user, unreadCount, routeName, navigate, onLogout }) {
  const isActive = (name) => (routeName === name ? "active fw-semibold text-primary" : "");

  return (
    <nav className="navbar navbar-expand-lg navbar-light border-bottom sticky-top navbar-blur py-2">
      <div className="container">
        <a
          href="#/catalog"
          className="navbar-brand d-flex align-items-center gap-2 fw-bold"
          onClick={(e) => {
            e.preventDefault();
            navigate("#/catalog");
          }}
        >
          <span className="brand-mark">L</span>
          <span>LearnHub</span>
        </a>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNav"
          aria-controls="mainNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="mainNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-1">
            <li className="nav-item">
              <a
                className={`nav-link rounded px-3 ${isActive("catalog")}`}
                href="#/catalog"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("#/catalog");
                }}
              >
                Courses
              </a>
            </li>
            {user && (
              <li className="nav-item">
                <a
                  className={`nav-link rounded px-3 ${isActive("my-learning")}`}
                  href="#/my-learning"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("#/my-learning");
                  }}
                >
                  My Learning
                </a>
              </li>
            )}
            {user && (user.role === "instructor" || user.role === "admin") && (
              <li className="nav-item">
                <a
                  className={`nav-link rounded px-3 ${isActive("instructor")}`}
                  href="#/instructor"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("#/instructor");
                  }}
                >
                  Instructor Studio
                </a>
              </li>
            )}
            {user && user.role === "admin" && (
              <li className="nav-item">
                <a
                  className={`nav-link rounded px-3 ${isActive("admin")}`}
                  href="#/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("#/admin");
                  }}
                >
                  Admin
                </a>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm position-relative"
                  onClick={() => navigate("#/notifications")}
                  title="Notifications"
                >
                  Alerts
                  {unreadCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="btn btn-light border btn-sm d-flex align-items-center gap-2 rounded-pill pe-3 ps-1 py-1"
                  onClick={() => navigate("#/profile")}
                >
                  {safeUrl(user.avatarUrl) ? (
                    <img src={safeUrl(user.avatarUrl)} alt="" className="avatar-circle" />
                  ) : (
                    <span className="avatar-circle">{initials(user.fullName)}</span>
                  )}
                  <span className="fw-semibold small d-none d-sm-inline">{user.fullName}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={onLogout}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => navigate("#/login")}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate("#/register")}
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
