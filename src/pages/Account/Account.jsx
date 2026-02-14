import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../../api/axios";
import { useAuth } from "../../components/AuthContext/AuthContext";
import "./Account.css";

function getInitials(user) {
  if (!user) return "U";
  if (user.name) {
    const parts = user.name.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
    return initials || "U";
  }
  if (user.email) {
    return user.email[0].toUpperCase();
  }
  return "U";
}

function Account() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [avatarUploading, setAvatarUploading] = useState(false);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  useEffect(() => {
    setName(user?.name || "");
    setPhone(user?.phone || "");
  }, [user]);

  useEffect(() => {
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const res = await axios.get("/wells");
        setHistory(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingHistory(false);
      }
    };

    loadHistory();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await axios.patch("/auth/me", { name, phone });
      updateUser(res.data);
      alert("Profile updated");
    } catch (err) {
      console.error(err);
      alert("Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert("New password and confirmation do not match");
      return;
    }

    setSavingPassword(true);
    try {
      await axios.post("/auth/change-password", {
        oldPassword,
        newPassword,
      });
      alert("Password updated");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to change password");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    setAvatarUploading(true);
    try {
      const res = await axios.post("/auth/avatar", formData);
      updateUser(res.data.user);
    } catch (err) {
      console.error(err);
      alert("Failed to upload avatar");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleDeleteHistoryItem = async (id) => {
    if (!window.confirm("Delete this well from history?")) return;
    try {
      await axios.delete(`/wells/${id}`);
      setHistory((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete well");
    }
  };

  const handleDeleteAllHistory = async () => {
    if (
      !window.confirm(
        "Delete ALL wells from your history? This cannot be undone."
      )
    ) {
      return;
    }
    setDeletingAll(true);
    try {
      await axios.delete("/wells");
      setHistory([]);
    } catch (err) {
      console.error(err);
      alert("Failed to delete history");
    } finally {
      setDeletingAll(false);
    }
  };

  const initials = getInitials(user);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="hamburger"
            onClick={() => navigate("/")}
          >
            ←
          </button>
          <div className="logo">Account</div>
        </div>
        <div className="header-right">
          <div className="avatar">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={initials} />
            ) : (
              initials
            )}
          </div>
        </div>
      </header>

      <div className="app-body">
        <main className="main-panel">
          <div className="card account-card">
            <h2>Profile</h2>
            <div className="account-avatar-row">
              <label className="avatar-upload">
                <div className="avatar avatar-large">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={initials} />
                  ) : (
                    initials
                  )}
                </div>
                <span>
                  {avatarUploading ? "Uploading..." : "Change profile picture"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={avatarUploading}
                />
              </label>
            </div>

            <form onSubmit={handleSaveProfile} className="account-form">
              <label className="auth-label">
                Name
                <input
                  className="auth-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>

              <label className="auth-label">
                Email
                <input
                  className="auth-input"
                  type="email"
                  value={user?.email || ""}
                  disabled
                />
              </label>

              <label className="auth-label">
                Phone
                <input
                  className="auth-input"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>

              <div className="account-actions">
                <button
                  className="auth-button"
                  type="submit"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>

          <div className="card account-card">
            <h2>Change password</h2>
            <form onSubmit={handleChangePassword} className="account-form">
              <label className="auth-label">
                Old password
                <input
                  className="auth-input"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
              </label>

              <label className="auth-label">
                New password
                <input
                  className="auth-input"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </label>

              <label className="auth-label">
                Confirm new password
                <input
                  className="auth-input"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>

              <div className="account-actions">
                <button
                  className="auth-button"
                  type="submit"
                  disabled={savingPassword}
                >
                  {savingPassword ? "Updating..." : "Update password"}
                </button>
              </div>
            </form>
          </div>

          <div className="card account-card">
            <div className="account-header-row">
              <h2>Manage history</h2>
              <button
                type="button"
                className="danger-button"
                onClick={handleDeleteAllHistory}
                disabled={deletingAll || history.length === 0}
              >
                {deletingAll ? "Deleting..." : "Delete all"}
              </button>
            </div>

            {loadingHistory ? (
              <div className="account-history-empty">Loading history...</div>
            ) : history.length === 0 ? (
              <div className="account-history-empty">
                You don&apos;t have any saved wells yet.
              </div>
            ) : (
              <div className="account-history-list">
                {history.map((well) => (
                  <div
                    key={well.id}
                    className="account-history-item"
                  >
                    <span className="account-history-name">
                      {well.name}
                    </span>
                    <button
                      type="button"
                      className="well-item-delete"
                      onClick={() => handleDeleteHistoryItem(well.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card account-card">
            <button
              type="button"
              className="danger-button"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}

export default Account;
