import { useEffect, useState } from "react";
import { api } from "../api.js";
import { statusBadgeClass } from "../utils.js";

export default function AdminPage({ user, navigate, notify }) {
  const [tab, setTab] = useState("courses");
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, coursesRes, usersRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminAllCourses(),
        api.getAllUsers(),
      ]);
      setStats(statsRes.stats);
      setCourses(coursesRes.courses || []);
      setUsers(usersRes.allUser || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== "admin") {
      notify("Admin access required", "error");
      navigate("#/catalog");
      return;
    }
    load();
  }, [user]);

  const approveCourse = async (id) => {
    try {
      await api.updateCourseStatus(id, { status: "published" });
      notify("Course approved and published!", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const rejectCourse = async (id) => {
    const reason = window.prompt("Reason for rejecting this course:");
    if (reason === null) return;
    try {
      await api.updateCourseStatus(id, { status: "rejected", rejectionReason: reason });
      notify("Course rejected", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteCourse = async (id) => {
    if (!window.confirm("Permanently delete this course?")) return;
    try {
      await api.deleteCourse(id);
      notify("Course deleted", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const changeRole = async (userId, role) => {
    try {
      await api.updateUserRole(userId, role);
      notify("Role updated", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
      load();
    }
  };

  const toggleUserStatus = async (userId, nextStatus) => {
    try {
      await api.updateUserStatus(userId, nextStatus);
      notify("User status updated", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm("Delete this user and their data?")) return;
    try {
      await api.deleteUser(userId);
      notify("User deleted", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading || !stats) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="h2 fw-bold mb-1">Admin Console</h1>
        <p className="text-muted mb-0">
          Review courses, manage users, and oversee platform health.
        </p>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Total Users</div>
            <div className="display-6 fw-bold mt-1">{stats.totalUsers}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Total Courses</div>
            <div className="display-6 fw-bold mt-1">{stats.totalCourses}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Pending Review</div>
            <div className="display-6 fw-bold mt-1 text-warning">{stats.pendingCourses}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Enrollments</div>
            <div className="display-6 fw-bold mt-1 text-primary">{stats.totalEnrollments}</div>
          </div>
        </div>
      </div>

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${tab === "courses" ? "active" : ""}`}
            onClick={() => setTab("courses")}
          >
            Courses ({courses.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${tab === "users" ? "active" : ""}`}
            onClick={() => setTab("users")}
          >
            Users ({users.length})
          </button>
        </li>
      </ul>

      {tab === "courses" ? (
        <div className="card border shadow-sm rounded-4 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Course</th>
                  <th>Instructor</th>
                  <th>Status</th>
                  <th>Students</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <a
                        href={`#/course/${c._id}`}
                        className="fw-bold text-primary text-decoration-none"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`#/course/${c._id}`);
                        }}
                      >
                        {c.title}
                      </a>
                      <div className="small text-muted">
                        {c.category} &middot; {c.lessonCount || 0} lessons
                      </div>
                    </td>
                    <td>{c.instructorId?.fullName || "—"}</td>
                    <td>
                      <span className={`badge text-capitalize ${statusBadgeClass(c.status)}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>{c.enrollmentCount || 0}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {c.status !== "published" && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => approveCourse(c._id)}
                          >
                            Approve
                          </button>
                        )}
                        {c.status !== "rejected" && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => rejectCourse(c._id)}
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => deleteCourse(c._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card border shadow-sm rounded-4 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u._id === user.id;
                  return (
                    <tr key={u._id}>
                      <td>
                        <strong>{u.fullName}</strong>{" "}
                        {isSelf && <span className="badge bg-primary-soft ms-1">You</span>}
                      </td>
                      <td className="text-muted">{u.email}</td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "auto" }}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => changeRole(u._id, e.target.value)}
                        >
                          <option value="student">student</option>
                          <option value="instructor">instructor</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge text-capitalize ${statusBadgeClass(u.status)}`}>
                          {u.status}
                        </span>
                      </td>
                      <td>
                        {isSelf ? (
                          <span className="text-muted">—</span>
                        ) : (
                          <div className="d-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              onClick={() =>
                                toggleUserStatus(
                                  u._id,
                                  u.status === "active" ? "suspended" : "active"
                                )
                              }
                            >
                              {u.status === "active" ? "Suspend" : "Activate"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => deleteUser(u._id)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
