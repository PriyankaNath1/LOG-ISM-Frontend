import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Upload from "../../components/Upload/Upload";
import WellList from "../../components/WellList/WellList";
import Plot from "../../components/Plot/Plot";
import WellInfo from "../../components/WellInfo/WellInfo";
import Chatbot from "../../components/Chatbot/Chatbot";
import { useAuth } from "../../components/AuthContext/AuthContext";
import "./Dashboard.css";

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

function Dashboard() {
  const [selectedWell, setSelectedWell] = useState(null);
  const [wellsVersion, setWellsVersion] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleWellCreated = () => {
    setWellsVersion((v) => v + 1);
  };

  const handleWellDeleted = (wellId) => {
    setSelectedWell((prev) => {
      if (prev && prev.wellId === wellId) {
        return null;
      }
      return prev;
    });
    setWellsVersion((v) => v + 1);
  };

  const initials = useMemo(() => getInitials(user), [user]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="hamburger"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            ☰
          </button>
          <div className="logo">LOG ISM</div>
        </div>

        <div className="header-right">
          <div
            className="avatar"
            onClick={() => setAvatarMenuOpen((open) => !open)}
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={initials} />
            ) : (
              initials
            )}
          </div>
          {avatarMenuOpen && (
            <div className="avatar-menu">
              <button
                type="button"
                className="avatar-menu-item"
                onClick={() => {
                  setAvatarMenuOpen(false);
                  navigate("/account");
                }}
              >
                Account
              </button>
              <button
                type="button"
                className="avatar-menu-item"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="app-body">
        {sidebarOpen && (
          <aside className="sidebar">
            <h2 className="sidebar-title">History</h2>
            <WellList
              onSelect={setSelectedWell}
              onDeleted={handleWellDeleted}
              refreshKey={wellsVersion}
            />
          </aside>
        )}

        <main className="main-panel">
          <Upload
            onUploaded={setSelectedWell}
            onWellCreated={handleWellCreated}
          />
          {selectedWell && <WellInfo well={selectedWell} />}
          {selectedWell && <Plot well={selectedWell} />}
        </main>
      </div>

      <Chatbot well={selectedWell} />
    </div>
  );
}

export default Dashboard;
