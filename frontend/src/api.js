const BASE_URL = "/api";

async function request(endpoint, options = {}) {
  const config = {
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body !== "string") {
    config.body = JSON.stringify(config.body);
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, config);
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request("/health"),

  // Auth
  register: (body) => request("/auth/register", { method: "POST", body }),
  login: (body) => request("/auth/login", { method: "POST", body }),
  logout: () => request("/auth/logout", { method: "GET" }),
  me: () => request("/auth/me"),

  // User
  updateProfile: (body) => request("/user/updateProfile", { method: "PUT", body }),
  changePassword: (body) => request("/user/changePassword", { method: "PUT", body }),
  getAllUsers: () => request("/user/allUsers"),
  getAdminStats: () => request("/user/admin/stats"),
  updateUserStatus: (userId, status) =>
    request(`/user/status/${userId}`, { method: "PATCH", body: { status } }),
  updateUserRole: (userId, role) =>
    request(`/user/role/${userId}`, { method: "PATCH", body: { role } }),
  deleteUser: (userId) => request(`/user/deleteUser/${userId}`, { method: "DELETE" }),

  // Courses
  getAllCourses: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/course/getAllCourses${qs ? `?${qs}` : ""}`);
  },
  getMyCourses: () => request("/course/myCourses"),
  getAdminAllCourses: () => request("/course/admin/allCourses"),
  getCourseById: (courseId) => request(`/course/getCourseById/${courseId}`),
  createCourse: (body) => request("/course/createCourse", { method: "POST", body }),
  updateCourse: (courseId, body) =>
    request(`/course/updateCourse/${courseId}`, { method: "PUT", body }),
  updateCourseStatus: (courseId, body) =>
    request(`/course/status/${courseId}`, { method: "PATCH", body }),
  deleteCourse: (courseId) => request(`/course/deleteCourse/${courseId}`, { method: "DELETE" }),

  // Modules
  createModule: (courseId, body) =>
    request(`/module/course/${courseId}`, { method: "POST", body }),
  updateModule: (moduleId, body) =>
    request(`/module/${moduleId}`, { method: "PUT", body }),
  deleteModule: (moduleId) => request(`/module/${moduleId}`, { method: "DELETE" }),

  // Lessons
  createLesson: (moduleId, body) =>
    request(`/lesson/module/${moduleId}`, { method: "POST", body }),
  getLessonById: (lessonId) => request(`/lesson/${lessonId}`),
  updateLesson: (lessonId, body) =>
    request(`/lesson/${lessonId}`, { method: "PUT", body }),
  deleteLesson: (lessonId) => request(`/lesson/${lessonId}`, { method: "DELETE" }),

  // Enrollments & Progress
  enroll: (courseId) => request(`/enrollment/course/${courseId}`, { method: "POST" }),
  unenroll: (courseId) => request(`/enrollment/course/${courseId}`, { method: "DELETE" }),
  getMyEnrollments: () => request("/enrollment/my"),
  getCourseStudents: (courseId) => request(`/enrollment/course/${courseId}/students`),
  toggleLessonProgress: (lessonId, isCompleted) =>
    request(`/progress/lesson/${lessonId}`, { method: "PUT", body: { isCompleted } }),

  // Assignments
  getCourseAssignments: (courseId) => request(`/assignment/course/${courseId}`),
  createAssignment: (courseId, body) =>
    request(`/assignment/course/${courseId}`, { method: "POST", body }),
  updateAssignment: (assignmentId, body) =>
    request(`/assignment/${assignmentId}`, { method: "PUT", body }),
  deleteAssignment: (assignmentId) =>
    request(`/assignment/${assignmentId}`, { method: "DELETE" }),
  submitAssignment: (assignmentId, body) =>
    request(`/assignment/${assignmentId}/submit`, { method: "POST", body }),
  getSubmissions: (assignmentId) => request(`/assignment/${assignmentId}/submissions`),
  gradeSubmission: (submissionId, body) =>
    request(`/assignment/submission/${submissionId}/grade`, { method: "PATCH", body }),

  // Quizzes
  getCourseQuizzes: (courseId) => request(`/quiz/course/${courseId}`),
  createQuiz: (courseId, body) => request(`/quiz/course/${courseId}`, { method: "POST", body }),
  submitQuizAttempt: (quizId, answers) =>
    request(`/quiz/${quizId}/attempt`, { method: "POST", body: { answers } }),
  updateQuizStatus: (quizId, status) =>
    request(`/quiz/${quizId}/status`, { method: "PATCH", body: { status } }),
  deleteQuiz: (quizId) => request(`/quiz/${quizId}`, { method: "DELETE" }),

  // Notifications
  getNotifications: () => request("/notification"),
  markNotificationRead: (id) => request(`/notification/${id}/read`, { method: "PATCH" }),
  markAllNotificationsRead: () => request("/notification/read-all", { method: "PATCH" }),
};
