
import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import styles from "./Sidebar.module.css";

const navigation = [
  {
    heading: "MAIN MENU",
    links: [
      { name: "Home", path: "/", icon: "🏠", end: true },
      { name: "Dashboard", path: "/dashboard", icon: "📊" },
      { name: "Analytics", path: "/analytics", icon: "📈" },
      { name: "My Profile", path: "/profile", icon: "👤" },
    ],
  },
  {
    heading: "PRODUCTIVITY",
    links: [
      { name: "My Tasks", path: "/tasks", icon: "✅" },
      { name: "My Notes", path: "/notes", icon: "📝" },
      { name: "Reminders", path: "/reminders", icon: "🔔" },
      { name: "Smart Calendar", path: "/calendar", icon: "📅" },
      { name: "Habit Tracker", path: "/habits", icon: "🎯" },
      { name: "Daily Journal", path: "/journal", icon: "📖" },
    ],
  },
  {
    heading: "AI ASSISTANT",
    links: [
      { name: "AI Chat", path: "/chat", icon: "🤖" },
      { name: "AI Interview Coach", path: "/ai-live-trainer", icon: "🎤" },
      { name: "Daily Routine", path: "/routine", icon: "⏰" },
      { name: "English Learning", path: "/english", icon: "📚" },
    ],
  },
  {
    heading: "PERSONAL MANAGEMENT",
    links: [
      { name: "Goal Tracker", path: "/goals", icon: "🏆" },
      { name: "Expense Tracker", path: "/expenses", icon: "💰" },
      { name: "Pomodoro Timer", path: "/pomodoro", icon: "⏳" },
    ],
  },
  {
    heading: "ACCOUNT SETTINGS",
    links: [
      { name: "Change Password", path: "/change-password", icon: "🔐" },
    ],
  },
];

function getUsername() {
  return localStorage.getItem("username") || "User";
}

function getFavorites(username) {
  try {
    const saved = JSON.parse(
      localStorage.getItem(
        `sidebarFavorites_${encodeURIComponent(username)}`
      )
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function Sidebar({ onNavigate }) {
  const [username, setUsername] = useState(getUsername);
  const [search, setSearch] = useState("");
  const [showFavorites, setShowFavorites] = useState(false);

  const userKey = encodeURIComponent(username);

  const favoriteKey = `sidebarFavorites_${userKey}`;
  const themeKey = `sidebarTheme_${userKey}`;
  const collapsedKey = `sidebarCollapsed_${userKey}`;

  const [favorites, setFavorites] = useState(() =>
    getFavorites(getUsername())
  );

  const [darkMode, setDarkMode] = useState(
    () =>
      localStorage.getItem(
        `sidebarTheme_${encodeURIComponent(getUsername())}`
      ) !== "light"
  );

  const [collapsed, setCollapsed] = useState(
    () =>
      localStorage.getItem(
        `sidebarCollapsed_${encodeURIComponent(getUsername())}`
      ) === "true"
  );

  // Update username when the account changes
  useEffect(() => {
    const updateUsername = () => {
      const currentUsername = getUsername();
      setUsername(currentUsername);
    };

    window.addEventListener("storage", updateUsername);
    window.addEventListener("focus", updateUsername);

    return () => {
      window.removeEventListener("storage", updateUsername);
      window.removeEventListener("focus", updateUsername);
    };
  }, []);

  // Load separate settings for each user
  useEffect(() => {
    setFavorites(getFavorites(username));

    setDarkMode(
      localStorage.getItem(themeKey) !== "light"
    );

    setCollapsed(
      localStorage.getItem(collapsedKey) === "true"
    );
  }, [username, themeKey, collapsedKey]);

  // Add or remove favorites
  const toggleFavorite = (path) => {
    setFavorites((previous) => {
      const updated = previous.includes(path)
        ? previous.filter((item) => item !== path)
        : [...previous, path];

      localStorage.setItem(
        favoriteKey,
        JSON.stringify(updated)
      );

      return updated;
    });
  };

  // Switch theme
  const toggleTheme = () => {
    setDarkMode((previous) => {
      const updated = !previous;

      localStorage.setItem(
        themeKey,
        updated ? "dark" : "light"
      );

      return updated;
    });
  };

  // Collapse or expand sidebar
  const toggleCollapse = () => {
    setCollapsed((previous) => {
      const updated = !previous;

      localStorage.setItem(
        collapsedKey,
        String(updated)
      );

      return updated;
    });
  };

  // Search and favorite filtering
  const filteredNavigation = useMemo(() => {
    return navigation
      .map((section) => ({
        ...section,
        links: section.links.filter((link) => {
          const matchesSearch = link.name
            .toLowerCase()
            .includes(search.toLowerCase().trim());

          const matchesFavorite =
            !showFavorites ||
            favorites.includes(link.path);

          return matchesSearch && matchesFavorite;
        }),
      }))
      .filter((section) => section.links.length > 0);
  }, [search, showFavorites, favorites]);

  const initial = username.charAt(0).toUpperCase();

  return (
    <aside
      className={`${styles.sidebar} ${
        collapsed ? styles.collapsed : ""
      } ${darkMode ? styles.dark : styles.light}`}
    >
      {/* BRAND */}
      <div className={styles.brand}>
        <div className={styles.brandIcon}>🤖</div>

        {!collapsed && (
          <div className={styles.brandText}>
            <h2>AI Assistant</h2>
            <span>Smart Life Manager</span>
          </div>
        )}
      </div>

      {/* COLLAPSE BUTTON */}
      <button
        type="button"
        className={styles.collapseButton}
        onClick={toggleCollapse}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? "➜" : "⬅"}
      </button>

      {/* USER PROFILE */}
      <div className={styles.profile}>
        <div className={styles.profileAvatar}>
          {initial}
        </div>

        {!collapsed && (
          <div className={styles.profileInfo}>
            <h3>Welcome Back!</h3>
            <strong>{username}</strong>
            <p>✨ Your personal workspace</p>
          </div>
        )}
      </div>

      {/* SEARCH */}
      {!collapsed && (
        <div className={styles.searchBox}>
          <span>🔍</span>

          <input
            type="text"
            placeholder="Search menu..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setShowFavorites(false);
            }}
            aria-label="Search navigation menu"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      )}

      {/* FAVORITES */}
      <button
        type="button"
        className={`${styles.favoriteButton} ${
          showFavorites ? styles.favoriteActive : ""
        }`}
        onClick={() => {
          setShowFavorites((previous) => !previous);
          setSearch("");
        }}
        title="Show favorites"
        aria-pressed={showFavorites}
      >
        <span>⭐</span>

        {!collapsed && (
          <>
            <span>My Favorites</span>
            <span className={styles.favoriteCount}>
              {favorites.length}
            </span>
          </>
        )}
      </button>

      {/* NAVIGATION */}
      <nav
        className={styles.navigation}
        aria-label="Main navigation"
      >
        {filteredNavigation.length === 0 ? (
          <p className={styles.noResults}>
            {collapsed
              ? "—"
              : "No menu items found."}
          </p>
        ) : (
          filteredNavigation.map((section) => (
            <div
              className={styles.navSection}
              key={section.heading}
            >
              {!collapsed && (
                <p className={styles.sectionHeading}>
                  {section.heading}
                </p>
              )}

              {section.links.map((link) => (
                <div
                  className={styles.linkRow}
                  key={link.path}
                >
                  <NavLink
                    to={link.path}
                    end={link.end}
                    onClick={onNavigate}
                    title={collapsed ? link.name : ""}
                    className={({ isActive }) =>
                      `${styles.link} ${
                        isActive ? styles.active : ""
                      }`
                    }
                  >
                    <span className={styles.linkIcon}>
                      {link.icon}
                    </span>

                    {!collapsed && (
                      <span>{link.name}</span>
                    )}
                  </NavLink>

                  {!collapsed && (
                    <button
                      type="button"
                      className={`${styles.starButton} ${
                        favorites.includes(link.path)
                          ? styles.starred
                          : ""
                      }`}
                      onClick={() =>
                        toggleFavorite(link.path)
                      }
                      title={
                        favorites.includes(link.path)
                          ? "Remove favorite"
                          : "Add favorite"
                      }
                      aria-label={
                        favorites.includes(link.path)
                          ? `Remove ${link.name} from favorites`
                          : `Add ${link.name} to favorites`
                      }
                    >
                      {favorites.includes(link.path)
                        ? "★"
                        : "☆"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))
        )}
      </nav>

      {/* THEME SWITCH */}
      <button
        type="button"
        className={styles.themeButton}
        onClick={toggleTheme}
        title="Change theme"
        aria-label="Change sidebar theme"
      >
        <span>{darkMode ? "☀️" : "🌙"}</span>

        {!collapsed && (
          <span>
            {darkMode ? "Light Mode" : "Dark Mode"}
          </span>
        )}
      </button>

      {/* FOOTER */}
      <div className={styles.sidebarFooter}>
        <div className={styles.statusDot}></div>

        {!collapsed && (
          <span>AI Workspace Active</span>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
