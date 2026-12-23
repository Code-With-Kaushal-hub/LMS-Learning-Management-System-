# LearnHub — Full-Stack Learning Management System (LMS)

LearnHub is a full-stack Learning Management System built with **Node.js**, **Express 5**, **MongoDB / Mongoose 9**, and a **React 18 + Vite 6 + Bootstrap 5.3** frontend served by Express.

---

## Project Structure

```text
lms/
├── backend/
│   ├── config/
│   │   ├── env.js                     # Loads backend/.env reliably
│   │   └── db.js                      # MongoDB connection helper
│   ├── controller/
│   │   ├── auth.controller.js         # Register, login, logout, me, getAllUser
│   │   ├── user.controller.js         # Profile, password, admin user management & stats
│   │   ├── course.controller.js       # Course CRUD, filters, review status, cascade delete
│   │   ├── module.controller.js       # Module CRUD
│   │   ├── lesson.controller.js       # Lesson CRUD & access control
│   │   ├── enrollment.controller.js   # Enroll, unenroll, my enrollments, course roster
│   │   ├── progress.controller.js     # Lesson completion & auto-complete course
│   │   ├── assignment.controller.js   # Assignment CRUD, submissions & grading
│   │   ├── quiz.controller.js         # Quiz CRUD & auto-graded attempts
│   │   └── notification.controller.js # Fetch & mark notifications read
│   ├── middleware/
│   │   └── isAuthenticated.js         # isAuthenticated, optionalAuth, authorizeRoles
│   ├── Models/
│   │   ├── user.model.js
│   │   ├── course.model.js
│   │   ├── module.model.js
│   │   ├── lesson.model.js
│   │   ├── enrolment.model.js
│   │   ├── lessonProgress.model.js
│   │   ├── assignment.model.js
│   │   ├── assignmentSubmission.model.js
│   │   ├── quiz.model.js
│   │   ├── quizAttempt.model.js
│   │   └── notification.model.js
│   ├── routes/
│   │   ├── auth.route.js              # /api/auth
│   │   ├── user.route.js              # /api/user
│   │   ├── course.route.js            # /api/course
│   │   ├── module.route.js            # /api/module
│   │   ├── lesson.route.js            # /api/lesson
│   │   ├── enrollment.route.js        # /api/enrollment
│   │   ├── progress.route.js          # /api/progress
│   │   ├── assignment.route.js        # /api/assignment
│   │   ├── quiz.route.js              # /api/quiz
│   │   └── notification.route.js      # /api/notification
│   ├── utils/
│   │   └── notify.js                  # Notification creation helpers
│   ├── .env                           # Environment variables (keep private)
│   ├── package.json
│   ├── seed.js                        # Idempotent demo data seeder
│   └── server.js                      # Express entry point
├── frontend/
│   ├── index.html                     # Vite entry HTML
│   ├── package.json                   # React, Bootstrap, Vite dependencies
│   ├── vite.config.js                 # Vite config with /api proxy to :3000
│   └── src/
│       ├── main.jsx                   # React root + Bootstrap CSS/JS imports
│       ├── App.jsx                    # Router, auth bootstrap, layout
│       ├── index.css                  # Light theme tokens on top of Bootstrap
│       ├── api.js                     # Fetch wrapper for all /api endpoints
│       ├── utils.js                   # Helpers & badge mappings
│       └── components/                # Single folder containing all React components
│           ├── AdminPage.jsx
│           ├── AuthPages.jsx
│           ├── CatalogPage.jsx
│           ├── CourseDetailPage.jsx
│           ├── CourseFormModal.jsx
│           ├── InstructorPage.jsx
│           ├── Modal.jsx
│           ├── MyLearningPage.jsx
│           ├── Navbar.jsx
│           ├── NotificationsPage.jsx
│           ├── ProfilePage.jsx
│           └── Toasts.jsx
├── .gitignore
└── README.md
```

---

## Features

### Student
- Browse and search published courses (filter by category and level)
- Enroll / unenroll in courses
- Interactive course player for **article**, **video** (YouTube/Vimeo embed), and **resource** lessons
- Free preview lessons before enrollment
- Lesson completion tracking with automatic course completion at 100%
- Submit assignments (`text`, `link`, or file URL) and view grades & feedback
- Take quizzes with instant auto-scoring and full answer breakdown
- **My Learning** dashboard with progress bars and stats
- Notifications and profile / password management

### Instructor
- **Instructor Studio** to create, edit, and delete courses
- Build curriculum: add/edit/delete **Modules** and **Lessons**
- Create, publish, and delete **Assignments**, inspect student submissions, and grade with feedback
- Create multi-question **Quizzes**, publish/unpublish, and delete
- View enrolled student roster with per-student progress bars
- Submit courses for admin review (and view rejection reasons if rejected)

### Admin
- **Admin Console** with live platform stats (users, courses, pending reviews, enrollments)
- Approve & publish or reject courses (with rejection reason)
- Manage users: change roles (`student`, `instructor`, `admin`), suspend/activate accounts, or delete users

---

## Setup & Running Locally

### 1. Install dependencies & build frontend
Run these inside `lms/`:

```powershell
cd frontend
npm install
npm run build
```

```powershell
cd ..\backend
npm install
```

### 2. Configure `backend/.env`
`backend/.env` holds:

```env
PORT=3000
secret_key="your-long-random-jwt-secret"
Mongo_URL="mongodb+srv://<username>:<password>@<cluster-host>/"
# or local MongoDB:
# Mongo_URL="mongodb://127.0.0.1:27017/lms"
```

> **Note:** Never commit `.env` to Git (it is already ignored in `.gitignore`).

### 3. Seed demo data (optional, safe to re-run)
Inside `backend/`:

```powershell
npm run seed
```

Demo accounts (password for all three: **`Password123!`**):

| Role       | Email                    | Password       |
| ---------- | ------------------------ | -------------- |
| Admin      | `admin@learnhub.com`     | `Password123!` |
| Instructor | `instructor@learnhub.com`| `Password123!` |
| Student    | `student@learnhub.com`   | `Password123!` |

### 4. Start the backend server
Inside `backend/`:

```powershell
npm run dev
```

Open **http://localhost:3000** in your browser.

### 5. Optional: Frontend live dev server (hot reload)
In a second terminal inside `frontend/`:

```powershell
npm run dev
```

Opens **http://localhost:5173** and proxies `/api` to `http://localhost:3000`. Run `npm run build` in `frontend/` to update the production build served on `:3000`.

---

## API Overview

| Group         | Base Path            | Key Endpoints |
| ------------- | -------------------- | ------------- |
| Health        | `/api/health`        | `GET /` |
| Auth          | `/api/auth`          | `POST /register`, `POST /login`, `GET\|POST /logout`, `GET /me` |
| Users         | `/api/user`          | `PUT /updateProfile`, `PUT /changePassword`, `GET /allUsers` *(admin)*, `GET /admin/stats` *(admin)*, `PATCH /status/:userId` *(admin)*, `PATCH /role/:userId` *(admin)*, `DELETE /deleteUser/:userId` *(admin)* |
| Courses       | `/api/course`        | `GET /getAllCourses`, `GET /getCourseById/:courseId`, `GET /myCourses`, `GET /admin/allCourses` *(admin)*, `POST /createCourse`, `PUT /updateCourse/:courseId`, `PATCH /status/:courseId`, `DELETE /deleteCourse/:courseId` |
| Modules       | `/api/module`        | `POST /course/:courseId`, `GET /course/:courseId`, `PUT /:moduleId`, `DELETE /:moduleId` |
| Lessons       | `/api/lesson`        | `POST /module/:moduleId`, `GET /:lessonId`, `PUT /:lessonId`, `DELETE /:lessonId` |
| Enrollments   | `/api/enrollment`    | `POST /course/:courseId`, `GET /my`, `DELETE /course/:courseId`, `GET /course/:courseId/students` |
| Progress      | `/api/progress`      | `PUT /lesson/:lessonId`, `GET /course/:courseId` |
| Assignments   | `/api/assignment`    | `POST /course/:courseId`, `GET /course/:courseId`, `PUT /:assignmentId`, `DELETE /:assignmentId`, `POST /:assignmentId/submit`, `GET /:assignmentId/submissions`, `PATCH /submission/:submissionId/grade` |
| Quizzes       | `/api/quiz`          | `POST /course/:courseId`, `GET /course/:courseId`, `POST /:quizId/attempt`, `PATCH /:quizId/status`, `DELETE /:quizId` |
| Notifications | `/api/notification`  | `GET /`, `PATCH /read-all`, `PATCH /:notificationId/read` |

---

## Troubleshooting

- **`ENOENT: Could not read package.json`**: Make sure you run `npm` commands inside `backend/` or `frontend/`, not the root `lms/` folder.
- **Green files in VS Code**: Normal for untracked Git files — `.gitignore` already hides `node_modules/`, `dist/`, and `.env`.
- **Database disconnected (`503`)**: Check `Mongo_URL` in `backend/.env` and ensure MongoDB Atlas / local MongoDB is reachable.
