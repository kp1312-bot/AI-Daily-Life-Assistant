import { useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Navbar.module.css";

function Navbar() {
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  const navigate = useNavigate();

  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handleSearch = (e) => {
    e.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(`/tasks?search=${encodeURIComponent(query)}`);
    setSearch("");
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.left}>
        <div className={styles.logoIcon}>🤖</div>

        <div>
          <h2 className={styles.logo}>AI Assistant</h2>
          <p className={styles.subtitle}>Smart Life Manager</p>
        </div>
      </div>

      <form className={styles.searchBox} onSubmit={handleSearch}>
        <span>🔍</span>

        <input
          type="search"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search tasks"
        />

        <button type="submit">Search</button>
      </form>

      <div className={styles.right}>
        <div className={styles.date}>
          <span>📅</span>
          <span>{currentDate}</span>
        </div>

        <button
          className={styles.notification}
          type="button"
          onClick={() => navigate("/reminders")}
          aria-label="Open reminders"
          title="Reminders"
        >
          🔔
        </button>

        <div className={styles.profileContainer}>
          <button
            className={styles.profileButton}
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
          >
            <div className={styles.profile}>K</div>
            <span className={styles.profileName}>My Account</span>
            <span>⌄</span>
          </button>

          {profileOpen && (
            <div className={styles.profileMenu}>
              <p className={styles.menuTitle}>My Workspace</p>

              <button
                type="button"
                onClick={() => {
                  navigate("/");
                  setProfileOpen(false);
                }}
              >
                🏠 Home
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate("/dashboard");
                  setProfileOpen(false);
                }}
              >
                📊 Dashboard
              </button>

              <button
                type="button"
                onClick={() => setProfileOpen(false)}
              >
                ⚙️ Settings (Coming Soon)
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;