import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import styles from "./Layout.module.css";

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("username");

    navigate("/login");
  };

  return (
    <div className={styles.layout}>
      <button
        className={styles.menuButton}
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation menu"
      >
        ☰
      </button>

      {sidebarOpen && (
        <div
          className={styles.overlay}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div
        className={`${styles.sidebarWrapper} ${
          sidebarOpen ? styles.sidebarOpen : ""
        }`}
      >
        <Sidebar />
      </div>

      <main className={styles.content}>
        <div className={styles.topBar}>
          <span>AI Daily Life Assistant</span>

          <button
            className={styles.logoutButton}
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>

        <Outlet />
      </main>
    </div>
  );
}

export default Layout;