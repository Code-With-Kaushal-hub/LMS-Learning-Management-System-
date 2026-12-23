import { useEffect, useState } from "react";
import { api } from "../api.js";
import CourseFormModal from "./CourseFormModal.jsx";
import { statusBadgeClass } from "../utils.js";

export default function InstructorPage({ user, navigate, notify }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getMyCourses();
      setCourses(res.courses || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || (user.role !== "instructor" && user.role !== "admin")) {
      notify("Instructor access required", "error");
      navigate("#/catalog");
      return;
    }
    load();
  }, [user]);

  const submitForReview = async (id) => {
    try {
      await api.updateCourseStatus(id, { status: "pending" });
      notify("Submitted for admin review!", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteCourse = async (id) => {
    if (!window.confirm("Delete this course and all its modules, lessons, quizzes, and enrollments?")) {
      return;
    }
    try {
      await api.deleteCourse(id);
      notify("Course deleted", "success");
      load();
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
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">Instructor Studio</h1>
          <p className="text-muted mb-0">Create, build curriculum, and manage your courses.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary fw-semibold"
          onClick={() => setShowCreate(true)}
        >
          + Create Course
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="card border shadow-sm text-center p-5 rounded-4">
          <h4 className="fw-bold">You haven't created any courses yet</h4>
          <p className="text-muted">Launch your first course in minutes.</p>
          <div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowCreate(true)}
            >
              + Create Course
            </button>
          </div>
        </div>
      ) : (
        <div className="card border shadow-sm rounded-4 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Course</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Lessons</th>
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
                      <div className="small text-muted text-capitalize">
                        {c.level} &middot; {c.price > 0 ? `$${c.price}` : "Free"}
                      </div>
                    </td>
                    <td>{c.category}</td>
                    <td>
                      <span className={`badge text-capitalize ${statusBadgeClass(c.status)}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>{c.lessonCount || 0}</td>
                    <td>{c.enrollmentCount || 0}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => navigate(`#/course/${c._id}`)}
                        >
                          Manage
                        </button>
                        {(c.status === "draft" || c.status === "rejected") && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => submitForReview(c._id)}
                          >
                            Submit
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
      )}

      {showCreate && (
        <CourseFormModal
          isAdmin={user?.role === "admin"}
          onClose={() => setShowCreate(false)}
          onSaved={load}
          notify={notify}
        />
      )}
    </div>
  );
}
