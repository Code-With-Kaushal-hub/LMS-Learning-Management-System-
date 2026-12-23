import { useState } from "react";
import { api } from "../api.js";

export function LoginPage({ onAuthSuccess, navigate, notify }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.login({ email, password });
      await onAuthSuccess(res.user);
      notify(`Welcome back, ${res.user.fullName}!`, "success");
      navigate(
        res.user.role === "admin"
          ? "#/admin"
          : res.user.role === "instructor"
            ? "#/instructor"
            : "#/my-learning"
      );
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="row justify-content-center py-4">
      <div className="col-12 col-sm-10 col-md-7 col-lg-5">
        <div className="card border shadow-sm rounded-4 p-4 p-md-5">
          <h2 className="fw-bold mb-1">Welcome back</h2>
          <p className="text-muted mb-4">Sign in to continue your courses and track progress.</p>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Email address</label>
              <input
                type="email"
                className="form-control"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="mb-4">
              <label className="form-label fw-semibold">Password</label>
              <input
                type="password"
                className="form-control"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary w-100 fw-semibold" disabled={busy}>
              {busy ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-muted small mt-3 mb-0">
            Don't have an account?{" "}
            <a
              href="#/register"
              className="text-primary fw-semibold text-decoration-none"
              onClick={(e) => {
                e.preventDefault();
                navigate("#/register");
              }}
            >
              Create one
            </a>
          </p>

          <hr className="my-4" />
          <div className="small text-muted">
            Demo accounts (password: <code>Password123!</code>):<br />
            <code>student@learnhub.com</code> &middot; <code>instructor@learnhub.com</code> &middot;{" "}
            <code>admin@learnhub.com</code>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ onAuthSuccess, navigate, notify }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.register({ fullName, email, password, role });
      await onAuthSuccess(res.user);
      notify("Account created successfully!", "success");
      navigate(res.user.role === "instructor" ? "#/instructor" : "#/catalog");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="row justify-content-center py-4">
      <div className="col-12 col-sm-10 col-md-7 col-lg-5">
        <div className="card border shadow-sm rounded-4 p-4 p-md-5">
          <h2 className="fw-bold mb-1">Create your account</h2>
          <p className="text-muted mb-4">Join LearnHub as a learner or an instructor.</p>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Full name</label>
              <input
                type="text"
                className="form-control"
                required
                minLength={2}
                maxLength={60}
                placeholder="Jane Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Email address</label>
              <input
                type="email"
                className="form-control"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Password (min 8 characters)</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={8}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="mb-4">
              <label className="form-label fw-semibold">I want to join as</label>
              <select
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="student">Student — Enroll &amp; learn</option>
                <option value="instructor">Instructor — Create &amp; teach courses</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary w-100 fw-semibold" disabled={busy}>
              {busy ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-muted small mt-3 mb-0">
            Already have an account?{" "}
            <a
              href="#/login"
              className="text-primary fw-semibold text-decoration-none"
              onClick={(e) => {
                e.preventDefault();
                navigate("#/login");
              }}
            >
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
