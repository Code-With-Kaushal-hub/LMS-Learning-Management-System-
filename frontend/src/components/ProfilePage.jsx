import { useEffect, useState } from "react";
import { api } from "../api.js";
import { initials, safeUrl } from "../utils.js";

export default function ProfilePage({ user, setUser, navigate, notify }) {
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("#/login");
      return;
    }
    setFullName(user.fullName || "");
    setEmail(user.email || "");
    setAvatarUrl(user.avatarUrl || "");
  }, [user]);

  if (!user) return null;

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.updateProfile({ fullName, email, avatarUrl });
      setUser(res.user);
      notify("Profile updated!", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const updatePassword = async (e) => {
    e.preventDefault();
    try {
      await api.changePassword({ oldPassword, newPassword });
      setOldPassword("");
      setNewPassword("");
      notify("Password changed successfully!", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="h2 fw-bold mb-1">Profile &amp; Security</h1>
        <p className="text-muted mb-0">Manage your account details and password.</p>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="card border shadow-sm rounded-4 p-4 h-100">
            <div className="d-flex align-items-center gap-3 mb-4">
              {safeUrl(user.avatarUrl) ? (
                <img
                  src={safeUrl(user.avatarUrl)}
                  alt=""
                  className="avatar-circle avatar-circle-lg"
                />
              ) : (
                <span className="avatar-circle avatar-circle-lg">
                  {initials(user.fullName)}
                </span>
              )}
              <div>
                <h5 className="fw-bold mb-1">{user.fullName}</h5>
                <span className="badge bg-primary-soft text-capitalize">{user.role}</span>
              </div>
            </div>

            <form onSubmit={saveProfile}>
              <div className="mb-3">
                <label className="form-label fw-semibold">Full name</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  minLength={2}
                  maxLength={60}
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="mb-4">
                <label className="form-label fw-semibold">Avatar URL (optional)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="https://..."
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary fw-semibold">
                Save Profile
              </button>
            </form>
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="card border shadow-sm rounded-4 p-4 h-100">
            <h5 className="fw-bold mb-3">Change Password</h5>
            <form onSubmit={updatePassword}>
              <div className="mb-3">
                <label className="form-label fw-semibold">Current password</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />
              </div>
              <div className="mb-4">
                <label className="form-label fw-semibold">New password (min 8 characters)</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-outline-secondary fw-semibold">
                Update Password
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
