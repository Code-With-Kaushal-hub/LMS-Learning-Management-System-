import { useEffect, useState } from "react";
import { api } from "../api.js";
import { initials, safeUrl, statusBadgeClass } from "../utils.js";

export default function MyLearningPage({ user, navigate }) {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("#/login");
      return;
    }
    (async () => {
      try {
        const res = await api.getMyEnrollments();
        setEnrollments(res.enrollments || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const completed = enrollments.filter((e) => e.status === "completed").length;
  const avgProgress = enrollments.length
    ? Math.round(
        enrollments.reduce((sum, e) => sum + (e.progressPercent || 0), 0) / enrollments.length
      )
    : 0;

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
          <h1 className="h2 fw-bold mb-1">My Learning</h1>
          <p className="text-muted mb-0">Pick up right where you left off.</p>
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => navigate("#/catalog")}
        >
          Browse Catalog
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Enrolled Courses</div>
            <div className="display-6 fw-bold mt-1">{enrollments.length}</div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Completed</div>
            <div className="display-6 fw-bold mt-1 text-success">{completed}</div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border shadow-sm rounded-3 p-3">
            <div className="text-uppercase small fw-semibold text-muted">Average Progress</div>
            <div className="display-6 fw-bold mt-1 text-primary">{avgProgress}%</div>
          </div>
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="card border shadow-sm text-center p-5 rounded-4">
          <h4 className="fw-bold">You haven't enrolled in any courses yet</h4>
          <p className="text-muted">Explore the catalog and start learning today.</p>
          <div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("#/catalog")}
            >
              Explore Courses
            </button>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {enrollments.map((e) => {
            const c = e.courseId;
            return (
              <div className="col-12 col-md-6 col-lg-4" key={e._id}>
                <div
                  className="card h-100 rounded-4 overflow-hidden shadow-sm course-card"
                  onClick={() => navigate(`#/course/${c._id}`)}
                >
                  <div className="course-thumb">
                    {safeUrl(c.thumbnailUrl) ? (
                      <img src={safeUrl(c.thumbnailUrl)} alt={c.title} />
                    ) : (
                      <div className="course-thumb-fallback">{initials(c.title)}</div>
                    )}
                    <span
                      className={`badge position-absolute top-0 start-0 m-3 text-capitalize ${statusBadgeClass(
                        e.status
                      )}`}
                    >
                      {e.status}
                    </span>
                  </div>
                  <div className="card-body d-flex flex-column">
                    <div className="text-uppercase fw-bold small text-primary mb-1">
                      {c.category}
                    </div>
                    <h5 className="card-title fw-bold mb-2">{c.title}</h5>
                    <div className="small text-muted mb-2">
                      {e.completedLessons}/{e.totalLessons} lessons completed ({e.progressPercent}%)
                    </div>
                    <div className="progress mb-3" style={{ height: 8 }}>
                      <div
                        className="progress-bar bg-primary"
                        style={{ width: `${e.progressPercent}%` }}
                      />
                    </div>
                    <div className="mt-auto pt-2 border-top d-flex justify-content-between small">
                      <span className="text-muted">{c.instructorId?.fullName || "Instructor"}</span>
                      <span className="fw-semibold text-primary">Continue &rarr;</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
