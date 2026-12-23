import { useEffect, useState } from "react";
import { api } from "../api.js";
import { COURSE_CATEGORIES, initials, safeUrl } from "../utils.js";

export default function CatalogPage({ user, navigate }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");

  const loadCourses = async (filters = { search, category, level }) => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category !== "all") params.category = filters.category;
      if (filters.level !== "all") params.level = filters.level;
      const res = await api.getAllCourses(params);
      setCourses(res.courses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses({ search: "", category: "all", level: "all" });
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    loadCourses({ search, category, level });
  };

  return (
    <div>
      <section className="hero-banner p-4 p-md-5 mb-4 shadow-sm d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-4">
        <div>
          <h1 className="display-6 fw-bold mb-2">Learn skills that actually ship.</h1>
          <p className="mb-0 text-white-50 fs-6" style={{ maxWidth: 560 }}>
            Structured courses, interactive quizzes, hands-on assignments, and real progress
            tracking — built with React, Bootstrap, Express, and MongoDB.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2 flex-shrink-0">
          {user ? (
            <>
              <button
                type="button"
                className="btn btn-light fw-semibold text-primary"
                onClick={() => navigate("#/my-learning")}
              >
                My Learning
              </button>
              {(user.role === "instructor" || user.role === "admin") && (
                <button
                  type="button"
                  className="btn btn-outline-light fw-semibold"
                  onClick={() => navigate("#/instructor")}
                >
                  Instructor Studio
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-light fw-semibold text-primary"
                onClick={() => navigate("#/register")}
              >
                Create Free Account
              </button>
              <button
                type="button"
                className="btn btn-outline-light fw-semibold"
                onClick={() => navigate("#/login")}
              >
                Sign In
              </button>
            </>
          )}
        </div>
      </section>

      <form className="card border shadow-sm mb-4 p-3" onSubmit={handleSubmit}>
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-5">
            <input
              type="search"
              className="form-control"
              placeholder="Search courses by title, topic, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                loadCourses({ search, category: e.target.value, level });
              }}
            >
              <option value="all">All categories</option>
              {COURSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select
              className="form-select"
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                loadCourses({ search, category, level: e.target.value });
              }}
            >
              <option value="all">All levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="col-12 col-md-2 d-grid">
            <button type="submit" className="btn btn-primary fw-semibold">
              Filter
            </button>
          </div>
        </div>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
          <p className="text-muted mt-2 mb-0">Loading courses...</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="card text-center p-5 border shadow-sm">
          <h4 className="fw-bold">No courses found</h4>
          <p className="text-muted mb-0">Try adjusting your search or filter selections.</p>
        </div>
      ) : (
        <div className="row g-4">
          {courses.map((c) => (
            <div className="col-12 col-md-6 col-lg-4" key={c._id}>
              <div
                className="card h-100 rounded-4 overflow-hidden shadow-sm course-card"
                onClick={() => navigate(`#/course/${c._id}`)}
              >
                <div className="course-thumb">
                  {safeUrl(c.thumbnailUrl) ? (
                    <img src={safeUrl(c.thumbnailUrl)} alt={c.title} loading="lazy" />
                  ) : (
                    <div className="course-thumb-fallback">{initials(c.title)}</div>
                  )}
                  <span className="badge text-bg-light position-absolute top-0 start-0 m-3 text-capitalize shadow-sm">
                    {c.level}
                  </span>
                  <span className="badge bg-dark bg-opacity-75 position-absolute bottom-0 end-0 m-3">
                    {c.price > 0 ? `$${c.price}` : "Free"}
                  </span>
                </div>
                <div className="card-body d-flex flex-column">
                  <div className="text-uppercase fw-bold small text-primary mb-1">
                    {c.category}
                  </div>
                  <h5 className="card-title fw-bold mb-2">{c.title}</h5>
                  <p className="card-text text-muted small line-clamp-2 mb-3">
                    {c.description}
                  </p>
                  <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center small text-muted">
                    <span>
                      By <strong className="text-dark">{c.instructorId?.fullName || "Instructor"}</strong>
                    </span>
                    <span>
                      {c.lessonCount || 0} lessons &middot; {c.enrollmentCount || 0} enrolled
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
