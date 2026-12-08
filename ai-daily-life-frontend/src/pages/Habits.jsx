import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import styles from "./Habits.module.css";

const categories = ["Health", "Fitness", "Study", "Work", "Personal"];

const categoryIcons = {
  Health: "❤️",
  Fitness: "💪",
  Study: "📚",
  Work: "💻",
  Personal: "🌱",
};

const achievements = [
  {
    name: "7-Day Starter",
    days: 7,
    icon: "🥉",
    description: "Complete a habit for 7 consecutive days.",
  },
  {
    name: "15-Day Champion",
    days: 15,
    icon: "🥈",
    description: "Complete a habit for 15 consecutive days.",
  },
  {
    name: "30-Day Master",
    days: 30,
    icon: "🥇",
    description: "Complete a habit for 30 consecutive days.",
  },
  {
    name: "100-Day Legend",
    days: 100,
    icon: "🏆",
    description: "Complete a habit for 100 consecutive days.",
  },
];

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function Habits() {
  const [habits, setHabits] = useState([]);
  const [completions, setCompletions] = useState([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Personal");
  const [targetDays, setTargetDays] = useState(7);

  const [reminderTime, setReminderTime] = useState("08:00");
  const [reminderEnabled, setReminderEnabled] = useState(false);

  const [notificationPermission, setNotificationPermission] = useState(
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [currentMonth, setCurrentMonth] = useState(
    new Date().getMonth()
  );

  const [currentYear, setCurrentYear] = useState(
    new Date().getFullYear()
  );

  const today = getLocalDate();

  // ----------------------------------
  // FETCH HABITS AND COMPLETIONS
  // ----------------------------------

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [habitResponse, completionResponse] = await Promise.all([
        api.get("/api/habits/"),
        api.get("/api/habit-completions/"),
      ]);

      const habitData = habitResponse.data;
      const completionData = completionResponse.data;

      setHabits(
        Array.isArray(habitData)
          ? habitData
          : habitData.results || []
      );

      setCompletions(
        Array.isArray(completionData)
          ? completionData
          : completionData.results || []
      );
    } catch (err) {
      console.error("Habit loading error:", err);
      setError("Unable to load habits. Please check your backend server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ----------------------------------
  // BROWSER NOTIFICATIONS
  // ----------------------------------

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      setError("Your browser does not support notifications.");
      return false;
    }

    try {
      let permission = Notification.permission;

      if (permission !== "granted") {
        permission = await Notification.requestPermission();
      }

      setNotificationPermission(permission);

      if (permission !== "granted") {
        setError("Please allow notifications in your browser settings.");
        return false;
      }

      setError("");
      setSuccess("Browser notifications enabled!");

      return true;
    } catch (err) {
      console.error("Notification permission error:", err);
      setError("Unable to enable browser notifications.");
      return false;
    }
  };

  // ----------------------------------
  // CHECK HABIT REMINDERS
  // ----------------------------------

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      notificationPermission !== "granted"
    ) {
      return;
    }

    const checkReminders = () => {
      const now = new Date();

      const currentTime = `${String(now.getHours()).padStart(
        2,
        "0"
      )}:${String(now.getMinutes()).padStart(2, "0")}`;

      const currentDate = getLocalDate(now);

      habits.forEach((habit) => {
        if (
          !habit.is_active ||
          !habit.reminder_enabled ||
          !habit.reminder_time
        ) {
          return;
        }

        const habitTime = habit.reminder_time.slice(0, 5);

        if (habitTime !== currentTime) {
          return;
        }

        const alreadyCompleted = completions.some(
          (item) =>
            String(item.habit) === String(habit.id) &&
            item.completed_on === currentDate
        );

        if (alreadyCompleted) {
          return;
        }

        // Include reminder time in key.
        // This allows a changed reminder time to work.
        const notificationKey =
          `habit-reminder-${habit.id}-${currentDate}-${habitTime}`;

        if (localStorage.getItem(notificationKey)) {
          return;
        }

        try {
          const notification = new Notification("⏰ Habit Reminder", {
            body: `Time to complete: ${habit.name}`,
            icon: "/favicon.ico",
            tag: notificationKey,
          });

          notification.onclick = () => {
            window.focus();
            notification.close();
          };

          localStorage.setItem(notificationKey, "sent");

          console.log(`Reminder sent for: ${habit.name}`);
        } catch (err) {
          console.error("Notification display error:", err);
        }
      });
    };

    checkReminders();

    // Check every 5 seconds.
    const interval = setInterval(checkReminders, 5000);

    return () => clearInterval(interval);
  }, [habits, completions, notificationPermission]);

  // ----------------------------------
  // GET COMPLETION
  // ----------------------------------

  const getCompletion = (habitId, date = today) => {
    return completions.find(
      (item) =>
        String(item.habit) === String(habitId) &&
        item.completed_on === date
    );
  };

  // ----------------------------------
  // CURRENT STREAK
  // ----------------------------------

  const getStreak = (habitId) => {
    const dates = new Set(
      completions
        .filter((item) => String(item.habit) === String(habitId))
        .map((item) => item.completed_on)
    );

    let currentDate = new Date(`${today}T12:00:00`);

    if (!dates.has(getLocalDate(currentDate))) {
      currentDate.setDate(currentDate.getDate() - 1);

      if (!dates.has(getLocalDate(currentDate))) {
        return 0;
      }
    }

    let streak = 0;

    while (dates.has(getLocalDate(currentDate))) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    }

    return streak;
  };

  // ----------------------------------
  // LONGEST STREAK
  // ----------------------------------

  const getLongestStreak = (habitId) => {
    const dates = [
      ...new Set(
        completions
          .filter((item) => String(item.habit) === String(habitId))
          .map((item) => item.completed_on)
      ),
    ].sort();

    let longest = 0;
    let current = 0;
    let previousDate = null;

    dates.forEach((dateString) => {
      const date = new Date(`${dateString}T12:00:00`);

      if (previousDate) {
        const difference = Math.round(
          (date - previousDate) / (1000 * 60 * 60 * 24)
        );

        current = difference === 1 ? current + 1 : 1;
      } else {
        current = 1;
      }

      longest = Math.max(longest, current);
      previousDate = date;
    });

    return longest;
  };

  // ----------------------------------
  // ADD NEW HABIT
  // ----------------------------------

  const handleAddHabit = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Please enter a habit name.");
      return;
    }

    if (reminderEnabled && !reminderTime) {
      setError("Please select a reminder time.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (reminderEnabled) {
        const allowed = await enableNotifications();

        if (!allowed) {
          return;
        }
      }

      await api.post("/api/habits/", {
        name: name.trim(),
        description: description.trim(),
        category,
        target_days: Number(targetDays),
        reminder_time: reminderEnabled ? reminderTime : null,
        reminder_enabled: reminderEnabled,
      });

      setName("");
      setDescription("");
      setCategory("Personal");
      setTargetDays(7);
      setReminderTime("08:00");
      setReminderEnabled(false);

      setSuccess("Your new habit has been added!");

      await fetchData();
    } catch (err) {
      console.error("Add habit error:", err);
      setError("Unable to add habit. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------
  // COMPLETE OR UNDO HABIT
  // ----------------------------------

  const toggleCompletion = async (habitId) => {
    const existing = getCompletion(habitId);

    try {
      setError("");
      setSuccess("");

      if (existing) {
        await api.delete(
          `/api/habit-completions/${existing.id}/`
        );

        setCompletions((previous) =>
          previous.filter((item) => item.id !== existing.id)
        );

        setSuccess("Habit completion removed.");
      } else {
        const response = await api.post(
          "/api/habit-completions/",
          {
            habit: habitId,
            completed_on: today,
          }
        );

        setCompletions((previous) => [
          response.data,
          ...previous,
        ]);

        setSuccess("Great job! Habit completed for today.");
      }
    } catch (err) {
      console.error("Completion error:", err);

      setError(
        err.response?.data?.completed_on?.[0] ||
          "Unable to update completion. Please try again."
      );
    }
  };

  // ----------------------------------
  // PAUSE OR ACTIVATE HABIT
  // ----------------------------------

  const toggleHabitStatus = async (habit) => {
    try {
      setError("");

      await api.patch(`/api/habits/${habit.id}/`, {
        is_active: !habit.is_active,
      });

      await fetchData();

      setSuccess(
        habit.is_active ? "Habit paused." : "Habit activated."
      );
    } catch (err) {
      console.error("Habit status error:", err);
      setError("Unable to update habit status.");
    }
  };

  // ----------------------------------
  // UPDATE REMINDER SETTINGS
  // ----------------------------------

  const updateHabitReminder = async (habit, updates) => {
    try {
      setError("");
      setSuccess("");

      await api.patch(`/api/habits/${habit.id}/`, updates);

      setHabits((previous) =>
        previous.map((item) =>
          item.id === habit.id
            ? { ...item, ...updates }
            : item
        )
      );

      setSuccess("Reminder settings updated.");
    } catch (err) {
      console.error("Reminder update error:", err);
      setError("Unable to update reminder settings.");
    }
  };

  // ----------------------------------
  // TOGGLE REMINDER
  // ----------------------------------

  const toggleReminder = async (habit) => {
    const enable = !habit.reminder_enabled;

    if (enable) {
      if (!habit.reminder_time) {
        setError("Please select a reminder time first.");
        return;
      }

      const allowed = await enableNotifications();

      if (!allowed) {
        return;
      }
    }

    await updateHabitReminder(habit, {
      reminder_enabled: enable,
    });
  };

  // ----------------------------------
  // DELETE HABIT
  // ----------------------------------

  const deleteHabit = async (habitId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this habit and its completion history?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/api/habits/${habitId}/`);

      setHabits((previous) =>
        previous.filter((habit) => habit.id !== habitId)
      );

      setCompletions((previous) =>
        previous.filter(
          (item) => String(item.habit) !== String(habitId)
        )
      );

      setSuccess("Habit deleted successfully.");
    } catch (err) {
      console.error("Delete habit error:", err);
      setError("Unable to delete habit.");
    }
  };

  // ----------------------------------
  // DASHBOARD STATISTICS
  // ----------------------------------

  const activeHabits = habits.filter((habit) => habit.is_active);

  const completedToday = activeHabits.filter((habit) =>
    getCompletion(habit.id)
  ).length;

  const totalActive = activeHabits.length;

  const todayProgress =
    totalActive > 0
      ? Math.round((completedToday / totalActive) * 100)
      : 0;

  const totalCompletions = completions.length;

  const bestStreak = habits.reduce(
    (best, habit) =>
      Math.max(best, getLongestStreak(habit.id)),
    0
  );

  const enabledReminderCount = habits.filter(
    (habit) => habit.reminder_enabled && habit.is_active
  ).length;

  // ----------------------------------
  // WEEKLY ACTIVITY
  // ----------------------------------

  const weeklyData = useMemo(() => {
    const result = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const dateString = getLocalDate(date);

      const count = completions.filter(
        (item) => item.completed_on === dateString
      ).length;

      result.push({
        date: dateString,
        day: date.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        count,
      });
    }

    return result;
  }, [completions]);

  const maxWeeklyCount = Math.max(
    1,
    ...weeklyData.map((day) => day.count)
  );

  // ----------------------------------
  // MONTHLY CALENDAR
  // ----------------------------------

  const calendarData = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);

    const daysInMonth = new Date(
      currentYear,
      currentMonth + 1,
      0
    ).getDate();

    const startingDay = firstDay.getDay();

    const days = [];

    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth, day);
      const dateString = getLocalDate(date);

      const count = completions.filter(
        (item) => item.completed_on === dateString
      ).length;

      days.push({
        day,
        date: dateString,
        count,
      });
    }

    return days;
  }, [currentMonth, currentYear, completions]);

  const monthlyCompletedDays = calendarData.filter(
    (day) => day && day.count > 0
  ).length;

  const changeMonth = (direction) => {
    const newDate = new Date(
      currentYear,
      currentMonth + direction,
      1
    );

    setCurrentMonth(newDate.getMonth());
    setCurrentYear(newDate.getFullYear());
  };

  // ----------------------------------
  // ACHIEVEMENTS
  // ----------------------------------

  const achievementData = achievements.map((achievement) => {
    const unlockedHabits = habits.filter(
      (habit) =>
        getLongestStreak(habit.id) >= achievement.days
    );

    return {
      ...achievement,
      unlocked: unlockedHabits.length > 0,
      unlockedCount: unlockedHabits.length,
    };
  });

  const unlockedAchievements = achievementData.filter(
    (achievement) => achievement.unlocked
  ).length;

  const overallAchievementProgress = Math.round(
    (unlockedAchievements / achievements.length) * 100
  );

  // ----------------------------------
  // LOADING SCREEN
  // ----------------------------------

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.loader}></div>
        <p>Loading your habits...</p>
      </div>
    );
  }

  // ----------------------------------
  // MAIN UI
  // ----------------------------------

  return (
    <div className={styles.habitsPage}>
      {/* HEADER */}

      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            PERSONAL PRODUCTIVITY
          </span>

          <h1>Habit Tracker</h1>

          <p>
            Build better habits, stay consistent and achieve your goals.
          </p>
        </div>

        <div className={styles.headerIcon}>🎯</div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className={styles.error}>
          <span>⚠️</span> {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className={styles.success}>
          <span>✓</span> {success}
          <button onClick={() => setSuccess("")}>×</button>
        </div>
      )}

      {/* NOTIFICATION SETTINGS */}

      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          padding: "20px",
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "15px",
          flexWrap: "wrap",
          border: "1px solid #e5e7eb",
        }}
      >
        <div>
          <h3 style={{ margin: "0 0 6px" }}>
            🔔 Habit Notifications
          </h3>

          <p style={{ margin: 0, color: "#64748b" }}>
            {notificationPermission === "granted"
              ? `${enabledReminderCount} active habit reminder(s). Notifications are allowed.`
              : notificationPermission === "denied"
              ? "Notifications are blocked. Allow them in your browser settings."
              : notificationPermission === "unsupported"
              ? "Your browser does not support notifications."
              : "Allow browser notifications to receive your habit reminders."}
          </p>
        </div>

        <button
          type="button"
          onClick={enableNotifications}
          disabled={
            notificationPermission === "granted" ||
            notificationPermission === "unsupported"
          }
          style={{
            padding: "11px 18px",
            border: "none",
            borderRadius: "9px",
            background:
              notificationPermission === "granted"
                ? "#dcfce7"
                : "#2563eb",
            color:
              notificationPermission === "granted"
                ? "#166534"
                : "#ffffff",
            cursor: "pointer",
            fontWeight: "600",
          }}
        >
          {notificationPermission === "granted"
            ? "✓ Notifications Enabled"
            : notificationPermission === "denied"
            ? "Permission Blocked"
            : notificationPermission === "unsupported"
            ? "Not Supported"
            : "Enable Notifications"}
        </button>
      </section>

      {/* STATISTICS */}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🎯</div>
          <div>
            <span>Total Habits</span>
            <h2>{habits.length}</h2>
            <small>All your habits</small>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🔥</div>
          <div>
            <span>Completed Today</span>
            <h2>{completedToday}/{totalActive}</h2>
            <small>Active habits</small>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>⭐</div>
          <div>
            <span>Best Streak</span>
            <h2>{bestStreak}</h2>
            <small>Consecutive days</small>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏆</div>
          <div>
            <span>Achievements</span>
            <h2>
              {unlockedAchievements}/{achievements.length}
            </h2>
            <small>Badges unlocked</small>
          </div>
        </div>
      </div>

      {/* TODAY'S PROGRESS */}

      <section className={styles.progressCard}>
        <div className={styles.progressHeader}>
          <div>
            <span className={styles.sectionLabel}>
              DAILY PERFORMANCE
            </span>

            <h2>Today's Progress</h2>

            <p>
              {completedToday} of {totalActive} active habits completed
            </p>
          </div>

          <div className={styles.progressPercentage}>
            {todayProgress}%
          </div>
        </div>

        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${todayProgress}%` }}
          ></div>
        </div>

        <div className={styles.progressFooter}>
          <span>Keep going! Small steps create big results.</span>
          <span>
            {todayProgress === 100
              ? "🎉 Perfect day!"
              : "💪 You can do it!"}
          </span>
        </div>
      </section>

      {/* MAIN CONTENT */}

      <div className={styles.contentGrid}>
        {/* CREATE HABIT */}

        <section className={styles.formCard}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionLabel}>
                GET STARTED
              </span>

              <h2>Create New Habit</h2>
            </div>

            <span className={styles.sectionIcon}>➕</span>
          </div>

          <form onSubmit={handleAddHabit}>
            <label>Habit Name</label>

            <input
              type="text"
              placeholder="Example: Read for 30 minutes"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={200}
              required
            />

            <label>Description</label>

            <textarea
              placeholder="Why is this habit important?"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows="3"
            />

            <label>Category</label>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {categoryIcons[item]} {item}
                </option>
              ))}
            </select>

            <label>Weekly Target</label>

            <select
              value={targetDays}
              onChange={(event) =>
                setTargetDays(Number(event.target.value))
              }
            >
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <option key={day} value={day}>
                  {day} {day === 1 ? "day" : "days"} per week
                </option>
              ))}
            </select>

            {/* NEW HABIT REMINDER */}

            <div
              style={{
                marginTop: "18px",
                padding: "15px",
                background: "#f8fafc",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  cursor: "pointer",
                  marginBottom: "12px",
                }}
              >
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(event) =>
                    setReminderEnabled(event.target.checked)
                  }
                  style={{ width: "17px", height: "17px" }}
                />

                <strong>🔔 Enable Daily Reminder</strong>
              </label>

              {reminderEnabled && (
                <>
                  <label>Reminder Time</label>

                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(event) =>
                      setReminderTime(event.target.value)
                    }
                    required
                  />

                  <small style={{ color: "#64748b" }}>
                    You will receive a browser notification at this time.
                  </small>
                </>
              )}
            </div>

            <button
              type="submit"
              className={styles.addButton}
              disabled={saving}
            >
              {saving ? "Adding Habit..." : "+ Add New Habit"}
            </button>
          </form>
        </section>

        {/* HABIT LIST */}

        <section className={styles.habitSection}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionLabel}>
                YOUR ROUTINE
              </span>

              <h2>My Habits</h2>
            </div>

            <span className={styles.sectionIcon}>📋</span>
          </div>

          {habits.length === 0 ? (
            <div className={styles.emptyState}>
              <div>🌱</div>
              <h3>No habits yet</h3>
              <p>
                Create your first habit and start building a better routine.
              </p>
            </div>
          ) : (
            <div className={styles.habitList}>
              {habits.map((habit) => {
                const completed = Boolean(getCompletion(habit.id));

                const currentStreak = getStreak(habit.id);
                const longestStreak = getLongestStreak(habit.id);

                return (
                  <article
                    key={habit.id}
                    className={`${styles.habitCard} ${
                      !habit.is_active ? styles.inactive : ""
                    }`}
                  >
                    <div className={styles.habitIcon}>
                      {categoryIcons[habit.category] || "🌱"}
                    </div>

                    <div className={styles.habitInfo}>
                      <div className={styles.habitTitleRow}>
                        <h3>{habit.name}</h3>

                        {completed && (
                          <span className={styles.completedBadge}>
                            ✓ Done
                          </span>
                        )}
                      </div>

                      <p>
                        {habit.description || "No description added."}
                      </p>

                      <div className={styles.habitMeta}>
                        <span>{habit.category}</span>

                        <span>
                          🎯 {habit.target_days} days/week
                        </span>

                        <span>
                          🔥 {currentStreak} day streak
                        </span>

                        <span>⭐ Best: {longestStreak}</span>
                      </div>

                      <span
                        className={
                          habit.is_active
                            ? styles.activeBadge
                            : styles.pausedBadge
                        }
                      >
                        {habit.is_active ? "● Active" : "Ⅱ Paused"}
                      </span>

                      {/* EXISTING HABIT REMINDER */}

                      <div
                        style={{
                          marginTop: "14px",
                          padding: "12px",
                          background: "#f8fafc",
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "7px",
                              margin: 0,
                            }}
                          >
                            <input
                              type="time"
                              value={
                                habit.reminder_time
                                  ? habit.reminder_time.slice(0, 5)
                                  : ""
                              }
                              onChange={(event) =>
                                updateHabitReminder(habit, {
                                  reminder_time:
                                    event.target.value || null,
                                  reminder_enabled: event.target.value
                                    ? habit.reminder_enabled
                                    : false,
                                })
                              }
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => toggleReminder(habit)}
                            disabled={!habit.is_active}
                            style={{
                              padding: "8px 13px",
                              border: "none",
                              borderRadius: "8px",
                              background: habit.reminder_enabled
                                ? "#dcfce7"
                                : "#e2e8f0",
                              color: habit.reminder_enabled
                                ? "#166534"
                                : "#475569",
                              cursor: habit.is_active
                                ? "pointer"
                                : "not-allowed",
                              fontWeight: "600",
                            }}
                          >
                            {habit.reminder_enabled
                              ? "🔔 Reminder ON"
                              : "🔕 Reminder OFF"}
                          </button>
                        </div>

                        <small
                          style={{
                            display: "block",
                            marginTop: "8px",
                            color: "#64748b",
                          }}
                        >
                          {habit.reminder_enabled
                            ? `Daily reminder at ${habit.reminder_time?.slice(0, 5)}`
                            : "Set a time and turn on the reminder."}
                        </small>
                      </div>
                    </div>

                    {/* HABIT ACTIONS */}

                    <div className={styles.habitActions}>
                      {habit.is_active && (
                        <button
                          className={
                            completed
                              ? styles.undoButton
                              : styles.completeButton
                          }
                          onClick={() => toggleCompletion(habit.id)}
                        >
                          {completed ? "Undo" : "✓ Complete"}
                        </button>
                      )}

                      <button
                        className={styles.pauseButton}
                        onClick={() => toggleHabitStatus(habit)}
                      >
                        {habit.is_active ? "Pause" : "Activate"}
                      </button>

                      <button
                        className={styles.deleteButton}
                        onClick={() => deleteHabit(habit.id)}
                        title="Delete habit"
                      >
                        🗑
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ACHIEVEMENTS */}

      <section className={styles.achievementSection}>
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionLabel}>
              REWARDS & MILESTONES
            </span>

            <h2>Achievement Center</h2>

            <p>Build consistency and unlock special rewards.</p>
          </div>

          <div className={styles.achievementScore}>
            🏆 {unlockedAchievements}/{achievements.length}
          </div>
        </div>

        <div className={styles.achievementProgress}>
          <div>
            <span>Achievement Progress</span>
            <strong>{overallAchievementProgress}%</strong>
          </div>

          <div className={styles.progressTrack}>
            <div
              className={styles.achievementProgressFill}
              style={{
                width: `${overallAchievementProgress}%`,
              }}
            ></div>
          </div>
        </div>

        <div className={styles.achievementGrid}>
          {achievementData.map((achievement) => (
            <div
              key={achievement.days}
              className={`${styles.achievementCard} ${
                achievement.unlocked
                  ? styles.unlockedAchievement
                  : styles.lockedAchievement
              }`}
            >
              <div className={styles.achievementIcon}>
                {achievement.icon}
              </div>

              <h3>{achievement.name}</h3>

              <p>{achievement.description}</p>

              <span className={styles.achievementStatus}>
                {achievement.unlocked
                  ? `✓ Unlocked (${achievement.unlockedCount} habit${
                      achievement.unlockedCount > 1 ? "s" : ""
                    })`
                  : `🔒 ${achievement.days} days required`}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* WEEKLY ACTIVITY */}

      <section className={styles.analyticsCard}>
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionLabel}>
              LAST 7 DAYS
            </span>

            <h2>Weekly Activity</h2>

            <p>Your daily habit completion history.</p>
          </div>

          <span className={styles.sectionIcon}>📊</span>
        </div>

        <div className={styles.weeklyChart}>
          {weeklyData.map((day) => (
            <div className={styles.chartColumn} key={day.date}>
              <span className={styles.chartValue}>
                {day.count}
              </span>

              <div className={styles.chartBarArea}>
                <div
                  className={styles.chartBar}
                  style={{
                    height: `${
                      day.count === 0
                        ? 4
                        : (day.count / maxWeeklyCount) * 100
                    }%`,
                  }}
                  title={`${day.count} completions`}
                ></div>
              </div>

              <span className={styles.chartDay}>{day.day}</span>
            </div>
          ))}
        </div>

        <div className={styles.weeklySummary}>
          <div>
            <strong>
              {weeklyData.reduce(
                (sum, day) => sum + day.count,
                0
              )}
            </strong>

            <span>Total completions this week</span>
          </div>

          <div>
            <strong>{totalCompletions}</strong>
            <span>All-time completions</span>
          </div>
        </div>
      </section>

      {/* MONTHLY CALENDAR */}

      <section className={styles.calendarCard}>
        <div className={styles.calendarHeader}>
          <div>
            <span className={styles.sectionLabel}>
              CONSISTENCY TRACKER
            </span>

            <h2>Monthly Calendar</h2>

            <p>See the days when you completed your habits.</p>
          </div>

          <div className={styles.monthNavigation}>
            <button onClick={() => changeMonth(-1)}>‹</button>

            <strong>
              {new Date(
                currentYear,
                currentMonth
              ).toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </strong>

            <button onClick={() => changeMonth(1)}>›</button>
          </div>
        </div>

        <div className={styles.calendarGrid}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
            (day) => (
              <div className={styles.calendarWeekday} key={day}>
                {day}
              </div>
            )
          )}

          {calendarData.map((day, index) => {
            if (!day) {
              return (
                <div
                  className={styles.calendarEmpty}
                  key={`empty-${index}`}
                ></div>
              );
            }

            const isToday = day.date === today;
            const isFuture = day.date > today;

            let dayClass = "";

            if (day.count > 0) {
              dayClass = styles.calendarCompleted;
            } else if (isToday) {
              dayClass = styles.calendarToday;
            } else if (!isFuture) {
              dayClass = styles.calendarMissed;
            }

            return (
              <div
                key={day.date}
                className={`${styles.calendarDay} ${dayClass}`}
                title={
                  day.count > 0
                    ? `${day.count} habit completions`
                    : day.date
                }
              >
                <span>{day.day}</span>

                {day.count > 0 && (
                  <small>{day.count} ✓</small>
                )}
              </div>
            );
          })}
        </div>

        <div className={styles.calendarFooter}>
          <div>
            <strong>{monthlyCompletedDays}</strong>
            <span>Active days this month</span>
          </div>

          <div className={styles.calendarLegend}>
            <span>
              <i className={styles.legendCompleted}></i> Completed
            </span>

            <span>
              <i className={styles.legendMissed}></i> No completion
            </span>

            <span>
              <i className={styles.legendToday}></i> Today
            </span>
          </div>
        </div>
      </section>

      {/* MOTIVATION */}

      <div className={styles.motivationCard}>
        <div className={styles.motivationIcon}>🚀</div>

        <div>
          <h2>Consistency is the key to success!</h2>

          <p>
            Every small action you take today builds a better tomorrow.
            Keep showing up for yourself.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Habits;