import { useEffect, useState } from "react";
import { api } from "../api.js";
import CourseFormModal from "./CourseFormModal.jsx";
import Modal from "./Modal.jsx";
import { formatDate, initials, safeUrl, statusBadgeClass, toEmbedUrl } from "../utils.js";

export default function CourseDetailPage({ courseId, user, navigate, notify, refreshUnread }) {
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("curriculum");
  const [activeLessonId, setActiveLessonId] = useState(null);

  const [showEditCourse, setShowEditCourse] = useState(false);
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [lessonModal, setLessonModal] = useState(null);

  const loadCourse = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getCourseById(courseId);
      const c = res.course;
      setCourse(c);
      const allLessons = c.modules.flatMap((m) => m.lessons || []);
      setActiveLessonId((prev) =>
        prev && allLessons.some((l) => l._id === prev) ? prev : allLessons[0]?._id || null
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTab("curriculum");
    setActiveLessonId(null);
    loadCourse();
  }, [courseId]);

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (error || !course) {
    return <div className="alert alert-danger">{error || "Course not found"}</div>;
  }

  const allLessons = course.modules.flatMap((m) => m.lessons || []);
  const activeLesson = allLessons.find((l) => l._id === activeLessonId) || allLessons[0] || null;
  const canManage = course.canManage;

  const handleEnroll = async () => {
    try {
      await api.enroll(courseId);
      notify("Enrolled! Welcome to the course.", "success");
      await refreshUnread();
      loadCourse();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleUnenroll = async () => {
    if (!window.confirm("Unenroll from this course?")) return;
    try {
      await api.unenroll(courseId);
      notify("Unenrolled from course", "success");
      loadCourse();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleStatusChange = async (status, msg) => {
    try {
      await api.updateCourseStatus(courseId, { status });
      notify(msg, "success");
      loadCourse();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleToggleLesson = async () => {
    if (!activeLesson) return;
    try {
      const res = await api.toggleLessonProgress(activeLesson._id, !activeLesson.isCompleted);
      notify(res.message, "success");
      loadCourse();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleDeleteModule = async (moduleId) => {
    if (!window.confirm("Delete this module and all its lessons?")) return;
    try {
      await api.deleteModule(moduleId);
      notify("Module deleted", "success");
      loadCourse();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    if (!window.confirm("Delete this lesson?")) return;
    try {
      await api.deleteLesson(lessonId);
      notify("Lesson deleted", "success");
      setActiveLessonId(null);
      loadCourse();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div>
      <div className="mb-2">
        <a
          href="#/catalog"
          className="text-muted text-decoration-none small"
          onClick={(e) => {
            e.preventDefault();
            navigate("#/catalog");
          }}
        >
          &larr; Back to Courses
        </a>
      </div>

      {course.status === "rejected" && course.rejectionReason && (
        <div className="alert alert-danger">
          <strong>Course Rejected:</strong> {course.rejectionReason}
        </div>
      )}

      <div className="card border shadow-sm rounded-4 p-4 mb-4">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-8">
            <div className="d-flex flex-wrap gap-2 mb-2">
              <span className="badge bg-primary-soft">{course.category}</span>
              <span className="badge text-bg-light border text-capitalize">{course.level}</span>
              <span className={`badge text-capitalize ${statusBadgeClass(course.status)}`}>
                {course.status}
              </span>
            </div>
            <h1 className="h2 fw-bold mb-2">{course.title}</h1>
            <p className="text-muted mb-3">{course.description}</p>
            <div className="small text-muted mb-3">
              Instructor: <strong className="text-dark">{course.instructorId?.fullName || "Instructor"}</strong>
              &nbsp;&middot;&nbsp;{course.totalLessons} lessons
              &nbsp;&middot;&nbsp;{course.enrollmentCount} students
              &nbsp;&middot;&nbsp;{course.price > 0 ? `$${course.price}` : "Free"}
            </div>

            {course.isEnrolled && (
              <div className="mb-3" style={{ maxWidth: 360 }}>
                <div className="d-flex justify-content-between small mb-1">
                  <strong>Your Progress</strong>
                  <span>
                    {course.progressPercent}% ({course.completedLessonIds.length}/
                    {course.totalLessons})
                  </span>
                </div>
                <div className="progress" style={{ height: 8 }}>
                  <div
                    className="progress-bar bg-success"
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="d-flex flex-wrap gap-2">
              {!user ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate("#/login")}
                >
                  Sign in to Enroll
                </button>
              ) : course.isEnrolled ? (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={handleUnenroll}
                >
                  Unenroll
                </button>
              ) : (
                !canManage &&
                course.status === "published" && (
                  <button type="button" className="btn btn-primary" onClick={handleEnroll}>
                    Enroll Now {course.price > 0 ? `($${course.price})` : "— Free"}
                  </button>
                )
              )}

              {canManage && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setShowEditCourse(true)}
                  >
                    Edit Course
                  </button>
                  {(course.status === "draft" || course.status === "rejected") && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        handleStatusChange("pending", "Course submitted for admin review!")
                      }
                    >
                      Submit for Review
                    </button>
                  )}
                  {user?.role === "admin" && course.status !== "published" && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => handleStatusChange("published", "Course published!")}
                    >
                      Approve &amp; Publish
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowModuleModal(true)}
                  >
                    + Add Module
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="course-thumb rounded-3" style={{ height: 200 }}>
              {safeUrl(course.thumbnailUrl) ? (
                <img src={safeUrl(course.thumbnailUrl)} alt={course.title} />
              ) : (
                <div className="course-thumb-fallback">{initials(course.title)}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${tab === "curriculum" ? "active" : ""}`}
            onClick={() => setTab("curriculum")}
          >
            Curriculum ({course.totalLessons})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${tab === "assignments" ? "active" : ""}`}
            onClick={() => setTab("assignments")}
          >
            Assignments ({course.assignmentCount})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link fw-semibold ${tab === "quizzes" ? "active" : ""}`}
            onClick={() => setTab("quizzes")}
          >
            Quizzes ({course.quizCount})
          </button>
        </li>
        {canManage && (
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link fw-semibold ${tab === "students" ? "active" : ""}`}
              onClick={() => setTab("students")}
            >
              Students ({course.enrollmentCount})
            </button>
          </li>
        )}
      </ul>

      {tab === "curriculum" && (
        <>
          {course.modules.length === 0 ? (
            <div className="card border shadow-sm text-center p-5 rounded-4">
              <h5 className="fw-bold">No modules yet</h5>
              <p className="text-muted mb-0">
                {canManage
                  ? "Click '+ Add Module' above to start building your curriculum."
                  : "The instructor hasn't added lessons yet."}
              </p>
            </div>
          ) : (
            <div className="row g-4 align-items-start">
              <div className="col-12 col-lg-4">
                <div className="card border shadow-sm rounded-4 overflow-hidden">
                  {course.modules.map((m) => (
                    <div key={m._id} className="border-bottom">
                      <div className="bg-light px-3 py-2 d-flex justify-content-between align-items-center gap-2">
                        <div>
                          <div className="fw-bold small">
                            {m.order}. {m.title}
                          </div>
                          {m.description && (
                            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                              {m.description}
                            </div>
                          )}
                        </div>
                        {canManage && (
                          <div className="d-flex gap-1 flex-shrink-0">
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-decoration-none p-0 px-1"
                              onClick={() => setLessonModal({ moduleId: m._id, existing: null })}
                            >
                              + Lesson
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger text-decoration-none p-0 px-1"
                              onClick={() => handleDeleteModule(m._id)}
                            >
                              &times;
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="list-group list-group-flush">
                        {(m.lessons || []).length === 0 && (
                          <div className="px-3 py-2 small text-muted">
                            No lessons in this module yet.
                          </div>
                        )}
                        {(m.lessons || []).map((l) => (
                          <button
                            key={l._id}
                            type="button"
                            className={`list-group-item list-group-item-action lesson-item-btn d-flex align-items-center gap-2 py-2 px-3 ${
                              activeLesson?._id === l._id ? "active" : ""
                            }`}
                            onClick={() => setActiveLessonId(l._id)}
                          >
                            <span className={`lesson-check ${l.isCompleted ? "done" : ""}`}>
                              &#10003;
                            </span>
                            <div className="text-start overflow-hidden">
                              <div className="small text-truncate">{l.title}</div>
                              <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                                {l.type}
                                {l.duration ? ` · ${l.duration} min` : ""}
                                {l.isPreview ? " · Preview" : ""}
                                {l.locked ? " · Locked" : ""}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="col-12 col-lg-8">
                <div className="card border shadow-sm rounded-4 p-4" style={{ minHeight: 360 }}>
                  {!activeLesson ? (
                    <div className="text-center py-5 text-muted">
                      <h5 className="fw-bold text-dark">Select a lesson</h5>
                      <p className="mb-0">Choose a lesson from the left to begin.</p>
                    </div>
                  ) : activeLesson.locked ? (
                    <div className="text-center py-5 text-muted">
                      <h5 className="fw-bold text-dark">This lesson is locked</h5>
                      <p className="mb-0">
                        Enroll in this course to unlock all lessons, assignments, and quizzes.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-primary-soft text-capitalize">
                            {activeLesson.type}
                          </span>
                          {activeLesson.isPreview && (
                            <span className="badge text-bg-success">Free Preview</span>
                          )}
                          {activeLesson.duration > 0 && (
                            <span className="small text-muted">{activeLesson.duration} min</span>
                          )}
                        </div>
                        <div className="d-flex gap-2">
                          {course.isEnrolled && (
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                activeLesson.isCompleted ? "btn-outline-secondary" : "btn-success"
                              }`}
                              onClick={handleToggleLesson}
                            >
                              {activeLesson.isCompleted ? "✓ Completed" : "Mark Complete"}
                            </button>
                          )}
                          {canManage && (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() =>
                                  setLessonModal({
                                    moduleId: activeLesson.moduleId,
                                    existing: activeLesson,
                                  })
                                }
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDeleteLesson(activeLesson._id)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <h3 className="h4 fw-bold mb-2">{activeLesson.title}</h3>
                      {activeLesson.description && (
                        <p className="text-muted mb-3">{activeLesson.description}</p>
                      )}
                      {activeLesson.type === "video" && safeUrl(activeLesson.videoUrl) && (
                        <div className="ratio ratio-16x9 mb-3 rounded overflow-hidden bg-dark">
                          <iframe
                            src={toEmbedUrl(activeLesson.videoUrl)}
                            title={activeLesson.title}
                            allowFullScreen
                          />
                        </div>
                      )}
                      {activeLesson.content && (
                        <div className="lesson-content-text">{activeLesson.content}</div>
                      )}
                      {safeUrl(activeLesson.resourceUrl) && (
                        <div className="mt-4">
                          <a
                            href={safeUrl(activeLesson.resourceUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline-secondary btn-sm"
                          >
                            Open Attached Resource &rarr;
                          </a>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "assignments" && (
        <AssignmentsTab
          course={course}
          user={user}
          navigate={navigate}
          notify={notify}
          onChange={loadCourse}
        />
      )}

      {tab === "quizzes" && (
        <QuizzesTab
          course={course}
          user={user}
          navigate={navigate}
          notify={notify}
          refreshUnread={refreshUnread}
          onChange={loadCourse}
        />
      )}

      {tab === "students" && canManage && <StudentsTab courseId={course._id} notify={notify} />}

      {showEditCourse && (
        <CourseFormModal
          existing={course}
          isAdmin={user?.role === "admin"}
          onClose={() => setShowEditCourse(false)}
          onSaved={loadCourse}
          notify={notify}
        />
      )}

      {showModuleModal && (
        <ModuleModal
          courseId={course._id}
          onClose={() => setShowModuleModal(false)}
          onSaved={loadCourse}
          notify={notify}
        />
      )}

      {lessonModal && (
        <LessonModal
          moduleId={lessonModal.moduleId}
          existing={lessonModal.existing}
          onClose={() => setLessonModal(null)}
          onSaved={loadCourse}
          notify={notify}
        />
      )}
    </div>
  );
}

function ModuleModal({ courseId, onClose, onSaved, notify }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.createModule(courseId, { title, description });
      notify("Module created!", "success");
      onClose();
      onSaved();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title="Add Module"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="modForm" className="btn btn-primary">
            Save Module
          </button>
        </>
      }
    >
      <form id="modForm" onSubmit={save}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Module Title</label>
          <input
            type="text"
            className="form-control"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="mb-1">
          <label className="form-label fw-semibold">Description (optional)</label>
          <textarea
            className="form-control"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}

function LessonModal({ moduleId, existing, onClose, onSaved, notify }) {
  const [title, setTitle] = useState(existing?.title || "");
  const [type, setType] = useState(existing?.type || "article");
  const [duration, setDuration] = useState(existing?.duration ?? 10);
  const [description, setDescription] = useState(existing?.description || "");
  const [videoUrl, setVideoUrl] = useState(existing?.videoUrl || "");
  const [resourceUrl, setResourceUrl] = useState(existing?.resourceUrl || "");
  const [content, setContent] = useState(existing?.content || "");
  const [isPreview, setIsPreview] = useState(Boolean(existing?.isPreview));

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title,
        type,
        duration: Number(duration || 0),
        description,
        videoUrl,
        resourceUrl,
        content,
        isPreview,
      };
      if (existing) await api.updateLesson(existing._id, payload);
      else await api.createLesson(moduleId, payload);
      notify("Lesson saved!", "success");
      onClose();
      onSaved();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title={existing ? "Edit Lesson" : "Add Lesson"}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="lessonForm" className="btn btn-primary">
            Save Lesson
          </button>
        </>
      }
    >
      <form id="lessonForm" onSubmit={save}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Lesson Title</label>
          <input
            type="text"
            className="form-control"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Type</label>
            <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="article">Article</option>
              <option value="video">Video</option>
              <option value="resource">Resource</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Duration (minutes)</label>
            <input
              type="number"
              min={0}
              className="form-control"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Short Description</label>
          <input
            type="text"
            className="form-control"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Video URL (YouTube / Vimeo / embed)</label>
          <input
            type="url"
            className="form-control"
            placeholder="https://youtube.com/watch?v=..."
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Resource URL (optional)</label>
          <input
            type="url"
            className="form-control"
            placeholder="https://..."
            value={resourceUrl}
            onChange={(e) => setResourceUrl(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Lesson Content / Notes</label>
          <textarea
            className="form-control"
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>
        <div className="form-check">
          <input
            className="form-check-input"
            type="checkbox"
            id="previewChk"
            checked={isPreview}
            onChange={(e) => setIsPreview(e.target.checked)}
          />
          <label className="form-check-label" htmlFor="previewChk">
            Allow free preview before enrolling
          </label>
        </div>
      </form>
    </Modal>
  );
}

function AssignmentsTab({ course, user, navigate, notify, onChange }) {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [viewSubsId, setViewSubsId] = useState(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getCourseAssignments(course._id);
      setAssignments(res.assignments || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [course._id, user]);

  if (!user) {
    return (
      <div className="card border shadow-sm text-center p-5 rounded-4">
        <h5 className="fw-bold">Sign in to view assignments</h5>
        <div className="mt-2">
          <button type="button" className="btn btn-primary" onClick={() => navigate("#/login")}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="h5 fw-bold mb-0">Assignments</h4>
        {course.canManage && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreate(true)}
          >
            + New Assignment
          </button>
        )}
      </div>

      {assignments.length === 0 ? (
        <div className="card border shadow-sm text-center p-5 rounded-4">
          <h5 className="fw-bold mb-0">No assignments yet</h5>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {assignments.map((a) => (
            <div className="card border shadow-sm rounded-4 p-4" key={a._id}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div className="d-flex align-items-center gap-2">
                  <h5 className="fw-bold mb-0">{a.title}</h5>
                  <span className={`badge text-capitalize ${statusBadgeClass(a.status)}`}>
                    {a.status}
                  </span>
                </div>
                <span className="small text-muted">
                  <strong className="text-dark">{a.totalMarks} marks</strong> &middot; Due:{" "}
                  {formatDate(a.dueDate)}
                </span>
              </div>
              <p className="text-muted mb-3" style={{ whiteSpace: "pre-wrap" }}>
                {a.description}
              </p>

              {course.canManage ? (
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setViewSubsId(a._id)}
                  >
                    Submissions ({a.submissionCount || 0})
                  </button>
                  {a.status === "draft" && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={async () => {
                        await api.updateAssignment(a._id, { status: "published" });
                        notify("Assignment published", "success");
                        load();
                      }}
                    >
                      Publish
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={async () => {
                      if (!window.confirm("Delete this assignment and all submissions?")) return;
                      await api.deleteAssignment(a._id);
                      notify("Assignment deleted", "success");
                      load();
                      onChange();
                    }}
                  >
                    Delete
                  </button>
                </div>
              ) : a.mySubmission ? (
                <div>
                  <div
                    className={`alert ${
                      a.mySubmission.status === "graded" ? "alert-success" : "alert-warning"
                    } mb-2`}
                  >
                    <div className="d-flex justify-content-between">
                      <strong>Status: {a.mySubmission.status}</strong>
                      {a.mySubmission.status === "graded" && (
                        <strong>
                          Grade: {a.mySubmission.marksObtained}/{a.totalMarks}
                        </strong>
                      )}
                    </div>
                    <div className="small mt-1">
                      Submission ({a.mySubmission.submissionType}): {a.mySubmission.content}
                    </div>
                    {a.mySubmission.feedback && (
                      <div className="small mt-1">
                        <strong>Feedback:</strong> {a.mySubmission.feedback}
                      </div>
                    )}
                  </div>
                  {course.isEnrolled && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => setSubmitTarget(a)}
                    >
                      Update Submission
                    </button>
                  )}
                </div>
              ) : course.isEnrolled ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setSubmitTarget(a)}
                >
                  Submit Assignment
                </button>
              ) : (
                <span className="small text-muted">Enroll in this course to submit.</span>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateAssignmentModal
          courseId={course._id}
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            load();
            onChange();
          }}
          notify={notify}
        />
      )}

      {submitTarget && (
        <SubmitAssignmentModal
          assignment={submitTarget}
          onClose={() => setSubmitTarget(null)}
          onSaved={load}
          notify={notify}
        />
      )}

      {viewSubsId && (
        <SubmissionsModal
          assignmentId={viewSubsId}
          onClose={() => setViewSubsId(null)}
          notify={notify}
        />
      )}
    </div>
  );
}

function CreateAssignmentModal({ courseId, onClose, onSaved, notify }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [totalMarks, setTotalMarks] = useState(25);
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("published");

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.createAssignment(courseId, {
        title,
        description,
        totalMarks: Number(totalMarks || 25),
        dueDate: dueDate || null,
        status,
        allowedSubmissionTypes: ["text", "link", "file"],
      });
      notify("Assignment created!", "success");
      onClose();
      onSaved();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title="Create Assignment"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="createAssignForm" className="btn btn-primary">
            Create
          </button>
        </>
      }
    >
      <form id="createAssignForm" onSubmit={save}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Title</label>
          <input
            className="form-control"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Instructions</label>
          <textarea
            className="form-control"
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="row g-3 mb-3">
          <div className="col-6">
            <label className="form-label fw-semibold">Total Marks</label>
            <input
              type="number"
              min={1}
              className="form-control"
              value={totalMarks}
              onChange={(e) => setTotalMarks(e.target.value)}
            />
          </div>
          <div className="col-6">
            <label className="form-label fw-semibold">Due Date</label>
            <input
              type="date"
              className="form-control"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
        <div className="mb-1">
          <label className="form-label fw-semibold">Status</label>
          <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </form>
    </Modal>
  );
}

function SubmitAssignmentModal({ assignment, onClose, onSaved, notify }) {
  const existing = assignment.mySubmission;
  const types = assignment.allowedSubmissionTypes || ["text", "link"];
  const [submissionType, setSubmissionType] = useState(existing?.submissionType || types[0]);
  const [content, setContent] = useState(existing?.content || "");
  const [notes, setNotes] = useState(existing?.notes || "");

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.submitAssignment(assignment._id, { submissionType, content, notes });
      notify("Assignment submitted!", "success");
      onClose();
      onSaved();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title={`Submit: ${assignment.title}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="submitAssignForm" className="btn btn-primary">
            Submit
          </button>
        </>
      }
    >
      <form id="submitAssignForm" onSubmit={submit}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Submission Type</label>
          <select
            className="form-select"
            value={submissionType}
            onChange={(e) => setSubmissionType(e.target.value)}
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Answer / Link / File URL</label>
          <textarea
            className="form-control"
            rows={4}
            required
            placeholder="Paste your answer or URL..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>
        <div className="mb-1">
          <label className="form-label fw-semibold">Notes (optional)</label>
          <input
            type="text"
            className="form-control"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}

function SubmissionsModal({ assignmentId, onClose, notify }) {
  const [data, setData] = useState(null);
  const [grades, setGrades] = useState({});

  const load = async () => {
    try {
      const res = await api.getSubmissions(assignmentId);
      setData(res);
      const map = {};
      (res.submissions || []).forEach((s) => {
        map[s._id] = { marksObtained: s.marksObtained ?? "", feedback: s.feedback || "" };
      });
      setGrades(map);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  useEffect(() => {
    load();
  }, [assignmentId]);

  const saveGrade = async (subId) => {
    try {
      await api.gradeSubmission(subId, {
        marksObtained: Number(grades[subId].marksObtained),
        feedback: grades[subId].feedback,
      });
      notify("Grade saved!", "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title={data ? `Submissions — ${data.assignment.title}` : "Submissions"}
      size="lg"
      onClose={onClose}
    >
      {!data ? (
        <div className="text-center py-4">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : data.submissions.length === 0 ? (
        <div className="text-center py-4 text-muted">No submissions yet</div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {data.submissions.map((sub) => (
            <div className="card p-3 border" key={sub._id}>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong>
                  {sub.studentId?.fullName || "Student"}{" "}
                  <span className="text-muted fw-normal small">({sub.studentId?.email || ""})</span>
                </strong>
                <span className={`badge text-capitalize ${statusBadgeClass(sub.status)}`}>
                  {sub.status}
                </span>
              </div>
              <div className="small mb-2" style={{ whiteSpace: "pre-wrap" }}>
                {sub.content}
              </div>
              {sub.notes && <div className="small text-muted mb-2">Note: {sub.notes}</div>}
              <div className="row g-2 align-items-end">
                <div className="col-sm-4">
                  <label className="form-label small fw-semibold mb-1">
                    Marks (0–{data.assignment.totalMarks})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={data.assignment.totalMarks}
                    className="form-control form-control-sm"
                    value={grades[sub._id]?.marksObtained ?? ""}
                    onChange={(e) =>
                      setGrades((g) => ({
                        ...g,
                        [sub._id]: { ...g[sub._id], marksObtained: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="col-sm-8">
                  <label className="form-label small fw-semibold mb-1">Feedback</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Great work..."
                    value={grades[sub._id]?.feedback ?? ""}
                    onChange={(e) =>
                      setGrades((g) => ({
                        ...g,
                        [sub._id]: { ...g[sub._id], feedback: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="mt-2">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => saveGrade(sub._id)}
                >
                  Save Grade
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function QuizzesTab({ course, user, navigate, notify, refreshUnread, onChange }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [takingQuiz, setTakingQuiz] = useState(null);
  const [quizResult, setQuizResult] = useState(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getCourseQuizzes(course._id);
      setQuizzes(res.quizzes || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [course._id, user]);

  if (!user) {
    return (
      <div className="card border shadow-sm text-center p-5 rounded-4">
        <h5 className="fw-bold">Sign in to view quizzes</h5>
        <div className="mt-2">
          <button type="button" className="btn btn-primary" onClick={() => navigate("#/login")}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="h5 fw-bold mb-0">Quizzes</h4>
        {course.canManage && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowBuilder(true)}
          >
            + New Quiz
          </button>
        )}
      </div>

      {quizzes.length === 0 ? (
        <div className="card border shadow-sm text-center p-5 rounded-4">
          <h5 className="fw-bold mb-0">No quizzes yet</h5>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {quizzes.map((q) => (
            <div className="card border shadow-sm rounded-4 p-4" key={q._id}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div className="d-flex align-items-center gap-2">
                  <h5 className="fw-bold mb-0">{q.title}</h5>
                  <span className={`badge text-capitalize ${statusBadgeClass(q.status)}`}>
                    {q.status}
                  </span>
                </div>
                <span className="small text-muted">
                  {q.questionCount} questions &middot; {q.totalMarks} marks &middot; {q.duration}{" "}
                  min &middot; Pass: {q.passingMarks}
                </span>
              </div>
              {q.description && <p className="text-muted small mb-2">{q.description}</p>}
              {q.latestAttempt && (
                <div
                  className={`alert ${
                    q.latestAttempt.isPassed ? "alert-success" : "alert-warning"
                  } py-2 small mb-3`}
                >
                  Last attempt:{" "}
                  <strong>
                    {q.latestAttempt.score}/{q.latestAttempt.totalMarks}
                  </strong>{" "}
                  ({q.latestAttempt.isPassed ? "Passed" : "Did not pass"}) &middot;{" "}
                  {formatDate(q.latestAttempt.submittedAt)}
                </div>
              )}
              <div className="d-flex flex-wrap gap-2">
                {course.isEnrolled && q.status === "published" && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setTakingQuiz(q)}
                  >
                    {q.latestAttempt ? "Retake Quiz" : "Start Quiz"}
                  </button>
                )}
                {course.canManage && (
                  <>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        q.status === "draft" ? "btn-success" : "btn-outline-secondary"
                      }`}
                      onClick={async () => {
                        const next = q.status === "draft" ? "published" : "draft";
                        await api.updateQuizStatus(q._id, next);
                        notify(`Quiz ${next}`, "success");
                        load();
                      }}
                    >
                      {q.status === "draft" ? "Publish" : "Unpublish"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={async () => {
                        if (!window.confirm("Delete this quiz?")) return;
                        await api.deleteQuiz(q._id);
                        notify("Quiz deleted", "success");
                        load();
                        onChange();
                      }}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showBuilder && (
        <QuizBuilderModal
          courseId={course._id}
          onClose={() => setShowBuilder(false)}
          onSaved={() => {
            load();
            onChange();
          }}
          notify={notify}
        />
      )}

      {takingQuiz && (
        <QuizTakerModal
          quiz={takingQuiz}
          onClose={() => setTakingQuiz(null)}
          onResult={async (res) => {
            setTakingQuiz(null);
            setQuizResult({ quiz: takingQuiz, ...res });
            await refreshUnread();
            load();
          }}
          notify={notify}
        />
      )}

      {quizResult && (
        <Modal
          title={`Results: ${quizResult.quiz.title}`}
          size="lg"
          onClose={() => setQuizResult(null)}
          footer={
            <button type="button" className="btn btn-primary" onClick={() => setQuizResult(null)}>
              Done
            </button>
          }
        >
          <div
            className={`alert ${quizResult.attempt.isPassed ? "alert-success" : "alert-danger"}`}
          >
            <strong>
              Score: {quizResult.attempt.score}/{quizResult.attempt.totalMarks}
            </strong>{" "}
            — {quizResult.attempt.isPassed ? "Passed!" : "Keep practicing and try again."}
          </div>
          <div className="d-flex flex-column gap-3">
            {quizResult.breakdown.map((b, i) => (
              <div className="card p-3 border" key={b.questionId}>
                <div className="d-flex justify-content-between mb-2">
                  <strong>
                    {i + 1}. {b.questionText}
                  </strong>
                  <span className={`badge ${b.isCorrect ? "text-bg-success" : "text-bg-danger"}`}>
                    {b.marksAwarded}/{b.marks}
                  </span>
                </div>
                {b.options.map((opt, oi) => (
                  <div
                    key={oi}
                    className={`border rounded px-3 py-2 mb-1 small ${
                      oi === b.correctOptionIndex
                        ? "quiz-option-correct"
                        : oi === b.selectedOptionIndex && !b.isCorrect
                          ? "quiz-option-wrong"
                          : ""
                    }`}
                  >
                    {opt}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function QuizBuilderModal({ courseId, onClose, onSaved, notify }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(10);
  const [passingMarks, setPassingMarks] = useState(1);
  const [questions, setQuestions] = useState([
    { questionText: "", options: ["", "", "", ""], correctOptionIndex: 0, marks: 1 },
  ]);

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const cleaned = questions.map((q) => ({
        ...q,
        options: q.options.map((o) => o.trim()).filter(Boolean),
      }));
      await api.createQuiz(courseId, {
        title,
        description,
        duration: Number(duration || 10),
        passingMarks: Number(passingMarks || 0),
        questions: cleaned,
        status: "published",
      });
      notify("Quiz created and published!", "success");
      onClose();
      onSaved();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title="Create Quiz"
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="quizBuildForm" className="btn btn-primary">
            Create &amp; Publish Quiz
          </button>
        </>
      }
    >
      <form id="quizBuildForm" onSubmit={save}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Quiz Title</label>
          <input
            className="form-control"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Description</label>
          <input
            className="form-control"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="row g-3 mb-3">
          <div className="col-6">
            <label className="form-label fw-semibold">Duration (minutes)</label>
            <input
              type="number"
              min={1}
              className="form-control"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>
          <div className="col-6">
            <label className="form-label fw-semibold">Passing Marks</label>
            <input
              type="number"
              min={0}
              className="form-control"
              value={passingMarks}
              onChange={(e) => setPassingMarks(e.target.value)}
            />
          </div>
        </div>
        <hr />
        {questions.map((q, qi) => (
          <div className="card bg-light border p-3 mb-3" key={qi}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong>Question {qi + 1}</strong>
              {questions.length > 1 && (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qi))}
                >
                  Remove
                </button>
              )}
            </div>
            <input
              className="form-control mb-2"
              required
              placeholder="Enter question prompt..."
              value={q.questionText}
              onChange={(e) => updateQuestion(qi, { questionText: e.target.value })}
            />
            <div className="row g-2 mb-2">
              {q.options.map((opt, oi) => (
                <div className="col-sm-6" key={oi}>
                  <input
                    className="form-control form-control-sm"
                    placeholder={`Option ${oi + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const opts = [...q.options];
                      opts[oi] = e.target.value;
                      updateQuestion(qi, { options: opts });
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="row g-2">
              <div className="col-6">
                <label className="form-label small fw-semibold mb-1">Correct Option</label>
                <select
                  className="form-select form-select-sm"
                  value={q.correctOptionIndex}
                  onChange={(e) =>
                    updateQuestion(qi, { correctOptionIndex: Number(e.target.value) })
                  }
                >
                  {q.options.map((_, oi) => (
                    <option key={oi} value={oi}>
                      Option {oi + 1}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-6">
                <label className="form-label small fw-semibold mb-1">Marks</label>
                <input
                  type="number"
                  min={1}
                  className="form-control form-control-sm"
                  value={q.marks}
                  onChange={(e) => updateQuestion(qi, { marks: Number(e.target.value || 1) })}
                />
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() =>
            setQuestions((prev) => [
              ...prev,
              { questionText: "", options: ["", "", "", ""], correctOptionIndex: 0, marks: 1 },
            ])
          }
        >
          + Add Question
        </button>
      </form>
    </Modal>
  );
}

function QuizTakerModal({ quiz, onClose, onResult, notify }) {
  const [selected, setSelected] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    const answers = Object.entries(selected).map(([questionId, selectedOptionIndex]) => ({
      questionId,
      selectedOptionIndex: Number(selectedOptionIndex),
    }));
    if (!answers.length) {
      notify("Please answer at least one question", "error");
      return;
    }
    try {
      const res = await api.submitQuizAttempt(quiz._id, answers);
      notify(res.message, res.attempt.isPassed ? "success" : "error");
      onResult(res);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <Modal
      title={quiz.title}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="takeQuizForm" className="btn btn-primary">
            Submit Answers
          </button>
        </>
      }
    >
      <div className="small text-muted mb-3">
        {quiz.questionCount} questions &middot; {quiz.totalMarks} marks &middot; Passing score:{" "}
        {quiz.passingMarks}
      </div>
      <form id="takeQuizForm" onSubmit={submit}>
        {quiz.questions.map((q, idx) => (
          <div className="mb-4" key={q._id}>
            <div className="fw-bold mb-2">
              {idx + 1}. {q.questionText}{" "}
              <span className="text-muted fw-normal small">
                ({q.marks || 1} mark{(q.marks || 1) > 1 ? "s" : ""})
              </span>
            </div>
            {q.options.map((opt, oi) => (
              <label
                key={oi}
                className="d-flex align-items-center gap-2 border rounded px-3 py-2 mb-2"
                style={{ cursor: "pointer" }}
              >
                <input
                  className="form-check-input mt-0"
                  type="radio"
                  name={`q-${q._id}`}
                  checked={selected[q._id] === oi}
                  onChange={() => setSelected((prev) => ({ ...prev, [q._id]: oi }))}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ))}
      </form>
    </Modal>
  );
}

function StudentsTab({ courseId, notify }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getCourseStudents(courseId);
        setStudents(res.students || []);
      } catch (err) {
        notify(err.message, "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId]);

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="card border shadow-sm text-center p-5 rounded-4">
        <h5 className="fw-bold mb-0">No enrolled students yet</h5>
      </div>
    );
  }

  return (
    <div className="card border shadow-sm rounded-4 overflow-hidden">
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Student</th>
              <th>Email</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Enrolled</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s._id}>
                <td>
                  <strong>{s.studentId.fullName}</strong>
                </td>
                <td className="text-muted">{s.studentId.email}</td>
                <td>
                  <span className={`badge text-capitalize ${statusBadgeClass(s.status)}`}>
                    {s.status}
                  </span>
                </td>
                <td style={{ minWidth: 180 }}>
                  <div className="d-flex justify-content-between small mb-1">
                    <span>
                      {s.completedLessons}/{s.totalLessons}
                    </span>
                    <strong>{s.progressPercent}%</strong>
                  </div>
                  <div className="progress" style={{ height: 7 }}>
                    <div
                      className="progress-bar bg-success"
                      style={{ width: `${s.progressPercent}%` }}
                    />
                  </div>
                </td>
                <td className="text-muted small">{formatDate(s.enrolledAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
