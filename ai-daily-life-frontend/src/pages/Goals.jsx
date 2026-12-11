
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import GoalAnalytics from "./GoalAnalytics";
import styles from "./Goals.module.css";

const API_URL = "https://ai-daily-life-assistant-79rl.onrender.com/api/goals/";

const categories = [
  { value: "career", label: "Career" },
  { value: "education", label: "Education" },
  { value: "health", label: "Health & Fitness" },
  { value: "financial", label: "Financial" },
  { value: "personal", label: "Personal" },
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ===================================
// AUTHENTICATION / USER IDENTIFICATION
// ===================================

const getUserKey = () => {
  const token = localStorage.getItem("access_token");

  if (!token) return "guest";

  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) return "guest";

    const normalized = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const payload = JSON.parse(
      atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="))
    );

    const userId =
      payload.user_id ||
      payload.userId ||
      payload.sub ||
      payload.username;

    if (userId) {
      return String(userId);
    }

    // Fallback for tokens without a user identifier.
    let hash = 0;

    for (let i = 0; i < token.length; i++) {
      hash = (hash * 31 + token.charCodeAt(i)) | 0;
    }

    return `session_${Math.abs(hash)}`;
  } catch (error) {
    console.error("Unable to identify logged-in user:", error);
    return "guest";
  }
};

// ===================================
// DATE HELPERS
// ===================================

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getToday() {
  return formatDate(new Date());
}

function parseDate(dateString) {
  if (!dateString) return null;

  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day);
}

// ===================================
// MAIN COMPONENT
// ===================================

function Goals() {
  const [userKey] = useState(getUserKey);

  // User-specific localStorage keys
  const HISTORY_KEY = `goalReminderHistory_${userKey}`;

  const getNotificationKey = (goalId) =>
    `goal-notification_${userKey}_${goalId}_${getToday()}`;

  // ===================================
  // MAIN STATES
  // ===================================

  const [goals, setGoals] = useState([]);
  const [reminderGoals, setReminderGoals] = useState([]);

  const [reminderHistory, setReminderHistory] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(HISTORY_KEY)
      ) || [];
    } catch {
      return [];
    }
  });

  // Goal form states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("personal");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [targetDate, setTargetDate] = useState("");
  const [progress, setProgress] = useState(0);

  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderDaysBefore, setReminderDaysBefore] = useState(1);

  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  // Calendar states
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());

  const [selectedDate, setSelectedDate] = useState(() =>
    getToday()
  );

  // ===================================
  // AUTHENTICATION HEADERS
  // ===================================

  const getHeaders = () => {
    const token = localStorage.getItem("access_token");

    return {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    };
  };

  // ===================================
  // CATEGORY HELPERS
  // ===================================

  const getCategoryLabel = (value) => {
    const found = categories.find(
      (item) => item.value === value
    );

    return found ? found.label : value;
  };

  // ===================================
  // DEADLINE STATUS
  // ===================================

  const getDeadlineStatus = (goal) => {
    if (
      Number(goal.progress) === 100 ||
      goal.status === "completed"
    ) {
      return {
        text: "Completed",
        className: styles.completed,
      };
    }

    if (!goal.target_date) {
      return {
        text: "No deadline",
        className: styles.noDeadline,
      };
    }

    const today = getToday();

    if (goal.target_date < today) {
      return {
        text: "Overdue",
        className: styles.overdue,
      };
    }

    if (goal.target_date === today) {
      return {
        text: "Due Today",
        className: styles.dueToday,
      };
    }

    return {
      text: "Upcoming",
      className: styles.upcoming,
    };
  };

  // ===================================
  // REMINDER HISTORY
  // USER-WISE STORAGE
  // ===================================

  const saveReminderHistory = (goal) => {
    const historyItem = {
      id: `${goal.id}-${getToday()}`,
      goalId: goal.id,
      title: goal.title,
      date: getToday(),
      message: `Reminder: ${goal.title} is approaching its target date.`,
    };

    setReminderHistory((previous) => {
      const alreadyExists = previous.some(
        (item) => item.id === historyItem.id
      );

      if (alreadyExists) return previous;

      const updated = [historyItem, ...previous];

      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updated)
      );

      return updated;
    });
  };

  // ===================================
  // BROWSER NOTIFICATIONS
  // USER-WISE NOTIFICATION KEYS
  // ===================================

  const showGoalNotifications = (items) => {
    if (!("Notification" in window)) return;

    if (Notification.permission !== "granted") return;

    items.forEach((goal) => {
      if (
        Number(goal.progress) === 100 ||
        goal.status === "completed"
      ) {
        return;
      }

      const notificationKey = getNotificationKey(goal.id);

      if (localStorage.getItem(notificationKey)) return;

      try {
        new Notification("Goal Reminder", {
          body: `${goal.title} is approaching its target date.`,
          icon: "/favicon.ico",
        });

        localStorage.setItem(notificationKey, "true");

        saveReminderHistory(goal);
      } catch (error) {
        console.error("Notification error:", error);
      }
    });
  };

  // ===================================
  // ENABLE NOTIFICATIONS
  // ===================================

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      alert("Your browser does not support notifications.");
      return;
    }

    try {
      const permission = await Notification.requestPermission();

      if (permission === "granted") {
        alert("Browser notifications enabled!");

        showGoalNotifications(reminderGoals);
      } else {
        alert("Notification permission was not granted.");
      }
    } catch (error) {
      console.error(error);
      alert("Unable to enable notifications.");
    }
  };

  // ===================================
  // FETCH GOALS
  // ===================================

  const fetchGoals = async () => {
    try {
      const response = await axios.get(
        API_URL,
        getHeaders()
      );

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setGoals(data);
    } catch (error) {
      console.error("Error fetching goals:", error);

      if (error.response?.status === 401) {
        alert("Your login session may have expired. Please login again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ===================================
  // FETCH GOAL REMINDERS
  // ===================================

  const fetchGoalReminders = async () => {
    try {
      const response = await axios.get(
        `${API_URL}reminders/`,
        getHeaders()
      );

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setReminderGoals(data);

      showGoalNotifications(data);
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  };

  // ===================================
  // INITIAL DATA LOADING
  // ===================================

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      setLoading(true);

      // Load this user's reminder history
      try {
        const savedHistory = JSON.parse(
          localStorage.getItem(HISTORY_KEY)
        ) || [];

        if (active) {
          setReminderHistory(savedHistory);
        }
      } catch {
        if (active) {
          setReminderHistory([]);
        }
      }

      await Promise.all([
        fetchGoals(),
        fetchGoalReminders(),
      ]);
    };

    loadData();

    return () => {
      active = false;
    };
  }, []);

  // ===================================
  // CLEAR FORM
  // ===================================

  const clearForm = () => {
    setTitle("");
    setDescription("");
    setCategory("personal");
    setTargetDate("");
    setProgress(0);
    setReminderEnabled(false);
    setReminderDaysBefore(1);
    setEditId(null);
  };

  // ===================================
  // ADD / UPDATE GOAL
  // ===================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!title.trim()) {
      alert("Please enter a goal title.");
      return;
    }

    if (progress < 0 || progress > 100) {
      alert("Progress must be between 0 and 100.");
      return;
    }

    if (saving) return;

    const goalData = {
      title: title.trim(),
      description,
      category,
      target_date: targetDate || null,
      progress: Number(progress),
      reminder_enabled: reminderEnabled,
      reminder_days_before: Number(reminderDaysBefore),
    };

    setSaving(true);

    try {
      if (editId) {
        await axios.put(
          `${API_URL}${editId}/`,
          goalData,
          getHeaders()
        );

        alert("Goal updated successfully!");
      } else {
        await axios.post(
          API_URL,
          goalData,
          getHeaders()
        );

        alert("Goal added successfully!");
      }

      clearForm();

      await Promise.all([
        fetchGoals(),
        fetchGoalReminders(),
      ]);
    } catch (error) {
      console.error("Error saving goal:", error);

      alert(
        error.response?.data?.detail ||
        "Unable to save goal. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // ===================================
  // EDIT GOAL
  // ===================================

  const editGoal = (goal) => {
    setEditId(goal.id);

    setTitle(goal.title);
    setDescription(goal.description || "");
    setCategory(goal.category || "personal");
    setTargetDate(goal.target_date || "");
    setProgress(Number(goal.progress || 0));

    setReminderEnabled(
      Boolean(goal.reminder_enabled)
    );

    setReminderDaysBefore(
      Number(goal.reminder_days_before ?? 1)
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ===================================
  // DELETE GOAL
  // ===================================

  const deleteGoal = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this goal?"
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(
        `${API_URL}${id}/`,
        getHeaders()
      );

      alert("Goal deleted successfully!");

      await Promise.all([
        fetchGoals(),
        fetchGoalReminders(),
      ]);
    } catch (error) {
      console.error("Error deleting goal:", error);

      alert(
        error.response?.data?.detail ||
        "Unable to delete goal."
      );
    }
  };

  // ===================================
  // UPDATE GOAL PROGRESS
  // ===================================

  const updateProgress = async (goal, value) => {
    const newProgress = Number(value);

    if (newProgress < 0 || newProgress > 100) return;

    try {
      await axios.patch(
        `${API_URL}${goal.id}/`,
        {
          progress: newProgress,
        },
        getHeaders()
      );

      await Promise.all([
        fetchGoals(),
        fetchGoalReminders(),
      ]);
    } catch (error) {
      console.error("Error updating progress:", error);

      alert("Unable to update progress.");

      await fetchGoals();
    }
  };

  // ===================================
  // CLEAR REMINDER HISTORY
  // ===================================

  const clearReminderHistory = () => {
    const confirmClear = window.confirm(
      "Do you want to clear reminder history?"
    );

    if (!confirmClear) return;

    localStorage.removeItem(HISTORY_KEY);

    setReminderHistory([]);
  };

  // ===================================
  // CATEGORY FILTER
  // ===================================

  const filteredGoals =
    categoryFilter === "all"
      ? goals
      : goals.filter(
          (goal) => goal.category === categoryFilter
        );

  // ===================================
  // SUMMARY CALCULATIONS
  // ===================================

  const completedGoals = goals.filter(
    (goal) =>
      Number(goal.progress) === 100 ||
      goal.status === "completed"
  ).length;

  const activeGoals = goals.filter(
    (goal) =>
      Number(goal.progress) > 0 &&
      Number(goal.progress) < 100
  ).length;

  const pendingGoals = goals.filter(
    (goal) => Number(goal.progress) === 0
  ).length;

  const overdueGoals = goals.filter(
    (goal) =>
      goal.target_date &&
      goal.target_date < getToday() &&
      Number(goal.progress) < 100
  );

  const dueTodayGoals = goals.filter(
    (goal) =>
      goal.target_date === getToday() &&
      Number(goal.progress) < 100
  );

  const upcomingGoals = goals.filter(
    (goal) =>
      goal.target_date &&
      goal.target_date > getToday() &&
      Number(goal.progress) < 100
  );

  const overallProgress =
    goals.length > 0
      ? Math.round(
          goals.reduce(
            (total, goal) =>
              total + Number(goal.progress || 0),
            0
          ) / goals.length
        )
      : 0;

  // ===================================
  // PERFORMANCE INSIGHTS
  // ===================================

  const bestGoal = [...goals]
    .filter((goal) => Number(goal.progress) > 0)
    .sort(
      (a, b) =>
        Number(b.progress) - Number(a.progress)
    )[0];

  const lowProgressGoals = goals.filter(
    (goal) =>
      Number(goal.progress) <= 30 &&
      Number(goal.progress) < 100
  );

  const performanceSuggestions = [];

  if (overdueGoals.length > 0) {
    performanceSuggestions.push(
      `You have ${overdueGoals.length} overdue goal(s). Review their deadlines and update your plans.`
    );
  }

  if (lowProgressGoals.length > 0) {
    performanceSuggestions.push(
      `${lowProgressGoals.length} goal(s) have progress below or equal to 30%. Try working on one small task each day.`
    );
  }

  if (completedGoals > 0) {
    performanceSuggestions.push(
      `Great work! You have completed ${completedGoals} goal(s). Keep building this habit.`
    );
  }

  if (goals.length === 0) {
    performanceSuggestions.push(
      "Create your first goal and start tracking your progress."
    );
  }

  if (
    goals.length > 0 &&
    overdueGoals.length === 0 &&
    lowProgressGoals.length === 0
  ) {
    performanceSuggestions.push(
      "Your goals are progressing well. Keep following your plan."
    );
  }

  // ===================================
  // ACHIEVEMENT BADGES
  // ===================================

  const achievements = [
    {
      title: "First Goal",
      description: "Create your first goal.",
      icon: "🎯",
      unlocked: goals.length >= 1,
    },
    {
      title: "Goal Starter",
      description: "Create 5 goals.",
      icon: "🚀",
      unlocked: goals.length >= 5,
    },
    {
      title: "Goal Master",
      description: "Complete 5 goals.",
      icon: "🏆",
      unlocked: completedGoals >= 5,
    },
    {
      title: "Perfect Progress",
      description: "Reach 100% progress on a goal.",
      icon: "⭐",
      unlocked: completedGoals >= 1,
    },
  ];

  // ===================================
  // GOAL CALENDAR
  // ===================================

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(
      year,
      month + 1,
      0
    ).getDate();

    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= totalDays; day++) {
      days.push(day);
    }

    return days;
  }, [calendarMonth]);

  const previousMonth = () => {
    setCalendarMonth(
      new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth() - 1,
        1
      )
    );
  };

  const nextMonth = () => {
    setCalendarMonth(
      new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth() + 1,
        1
      )
    );
  };

  const goToCurrentMonth = () => {
    const today = new Date();

    setCalendarMonth(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      )
    );

    setSelectedDate(getToday());
  };

  const getGoalsForDate = (dateString) => {
    return goals.filter(
      (goal) => goal.target_date === dateString
    );
  };

  const selectedDateGoals = getGoalsForDate(selectedDate);

  const calendarMonthName = calendarMonth.toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric",
    }
  );

  const getCalendarGoalClass = (goal) => {
    if (
      Number(goal.progress) === 100 ||
      goal.status === "completed"
    ) {
      return styles.calendarGoalCompleted;
    }

    if (goal.target_date < getToday()) {
      return styles.calendarGoalOverdue;
    }

    return styles.calendarGoalUpcoming;
  };

  // ===================================
  // CALENDAR UI
  // ===================================

  const renderCalendar = () => (
    <section className={styles.calendarSection}>
      <div className={styles.calendarHeader}>
        <h2>📅 Goal Calendar</h2>

        <div className={styles.calendarNavigation}>
          <button
            type="button"
            onClick={previousMonth}
          >
            ❮
          </button>

          <strong>{calendarMonthName}</strong>

          <button
            type="button"
            onClick={nextMonth}
          >
            ❯
          </button>

          <button
            type="button"
            onClick={goToCurrentMonth}
          >
            Today
          </button>
        </div>
      </div>

      <div className={styles.calendarGrid}>
        {weekdays.map((day) => (
          <div
            key={day}
            className={styles.calendarDayName}
          >
            {day}
          </div>
        ))}

        {calendarDays.map((day, index) => {
          if (!day) {
            return (
              <div
                key={`empty-${index}`}
                className={styles.calendarDateEmpty}
              />
            );
          }

          const dateObject = new Date(
            calendarMonth.getFullYear(),
            calendarMonth.getMonth(),
            day
          );

          const dateString = formatDate(dateObject);

          const dateGoals = getGoalsForDate(dateString);

          const isToday = dateString === getToday();

          const isSelected = dateString === selectedDate;

          return (
            <button
              type="button"
              key={dateString}
              onClick={() => setSelectedDate(dateString)}
              className={[
                styles.calendarDate,
                isToday ? styles.calendarDateToday : "",
                isSelected ? styles.calendarDateSelected : "",
              ].join(" ")}
            >
              <div className={styles.calendarDateNumber}>
                {day}
              </div>

              {dateGoals.slice(0, 2).map((goal) => (
                <span
                  key={goal.id}
                  className={`${styles.calendarGoal} ${getCalendarGoalClass(goal)}`}
                  title={goal.title}
                >
                  {goal.title}
                </span>
              ))}

              {dateGoals.length > 2 && (
                <span className={styles.calendarMore}>
                  +{dateGoals.length - 2} more
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className={styles.calendarLegend}>
        <span>
          <i
            className={`${styles.legendDot} ${styles.legendUpcoming}`}
          />
          Upcoming
        </span>

        <span>
          <i
            className={`${styles.legendDot} ${styles.legendOverdue}`}
          />
          Overdue
        </span>

        <span>
          <i
            className={`${styles.legendDot} ${styles.legendCompleted}`}
          />
          Completed
        </span>
      </div>

      <div className={styles.selectedDateGoals}>
        <h3>
          Goals for{" "}
          {parseDate(selectedDate)?.toLocaleDateString(
            "en-IN",
            {
              day: "numeric",
              month: "long",
              year: "numeric",
            }
          )}
        </h3>

        {selectedDateGoals.length === 0 ? (
          <p className={styles.empty}>
            No goals scheduled for this date.
          </p>
        ) : (
          <div className={styles.goalGrid}>
            {selectedDateGoals.map((goal) => {
              const deadline = getDeadlineStatus(goal);

              return (
                <div
                  className={styles.goalCard}
                  key={goal.id}
                >
                  <h3>{goal.title}</h3>

                  <p>
                    {goal.description ||
                      "No description available."}
                  </p>

                  <span
                    className={`${styles.deadline} ${deadline.className}`}
                  >
                    {deadline.text}
                  </span>

                  <div className={styles.progressInfo}>
                    <strong>Progress</strong>
                    <strong>{goal.progress}%</strong>
                  </div>

                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{
                        width: `${goal.progress}%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => editGoal(goal)}
                  >
                    Edit Goal
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );

  // ===================================
  // MAIN UI
  // ===================================

  return (
    <div className={styles.container}>

      {/* HEADER */}

      <div className={styles.header}>
        <h1>🎯 Goal Tracker</h1>

        <p>
          Set your goals, track your progress, and achieve
          more every day.
        </p>
      </div>

      {/* SUMMARY */}

      <div className={styles.summary}>
        <div className={styles.card}>
          <h3>Total Goals</h3>
          <h2>{goals.length}</h2>
        </div>

        <div className={styles.card}>
          <h3>Completed Goals</h3>
          <h2>{completedGoals}</h2>
        </div>

        <div className={styles.card}>
          <h3>Active Goals</h3>
          <h2>{activeGoals}</h2>
        </div>

        <div className={styles.card}>
          <h3>Pending Goals</h3>
          <h2>{pendingGoals}</h2>
        </div>
      </div>

      {/* OVERALL PROGRESS */}

      <div className={styles.formCard}>
        <h2>📊 Overall Goal Progress</h2>

        <div className={styles.progressInfo}>
          <strong>Your Overall Progress</strong>
          <strong>{overallProgress}%</strong>
        </div>

        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{
              width: `${overallProgress}%`,
            }}
          />
        </div>
      </div>

      {/* PERFORMANCE INSIGHTS */}

      <div className={styles.formCard}>
        <h2>💡 Goal Performance Insights</h2>

        {bestGoal && (
          <div>
            <h3>🏆 Best Performing Goal</h3>

            <p>
              {bestGoal.title} - {bestGoal.progress}%
              completed.
            </p>
          </div>
        )}

        <h3>📌 Suggestions</h3>

        {performanceSuggestions.map(
          (suggestion, index) => (
            <p key={index}>• {suggestion}</p>
          )
        )}
      </div>

      {/* ANALYTICS */}

      <GoalAnalytics goals={goals} />

      {/* ACHIEVEMENTS */}

      <div className={styles.formCard}>
        <h2>🏅 Achievement Badges</h2>

        <div className={styles.achievementGrid}>
          {achievements.map((achievement) => (
            <div
              key={achievement.title}
              className={`${styles.achievementCard} ${
                achievement.unlocked
                  ? styles.achievementUnlocked
                  : styles.achievementLocked
              }`}
            >
              <div className={styles.achievementIcon}>
                {achievement.icon}
              </div>

              <h3>{achievement.title}</h3>

              <p>{achievement.description}</p>

              <strong>
                {achievement.unlocked
                  ? "Unlocked ✓"
                  : "Locked 🔒"}
              </strong>
            </div>
          ))}
        </div>
      </div>

      {/* DEADLINE ALERTS */}

      <div className={styles.formCard}>
        <h2>⏰ Deadline Alerts</h2>

        <p>Overdue Goals: {overdueGoals.length}</p>

        <p>Due Today: {dueTodayGoals.length}</p>

        <p>Upcoming Goals: {upcomingGoals.length}</p>
      </div>

      {/* CALENDAR */}

      {renderCalendar()}

      {/* BROWSER NOTIFICATIONS */}

      <div className={styles.formCard}>
        <h2>🔔 Browser Notifications</h2>

        <p>
          Enable browser notifications to receive goal
          reminders while this application is open.
        </p>

        <button
          type="button"
          onClick={enableNotifications}
        >
          Enable Notifications
        </button>

        {reminderGoals.length > 0 && (
          <p>
            You have {reminderGoals.length} goal
            reminder(s).
          </p>
        )}
      </div>

      {/* REMINDER HISTORY */}

      <div className={styles.formCard}>
        <h2>📜 Reminder History</h2>

        {reminderHistory.length === 0 ? (
          <p>No reminder history available.</p>
        ) : (
          reminderHistory.map((item) => (
            <p key={item.id}>
              🔔 {item.message} ({item.date})
            </p>
          ))
        )}

        {reminderHistory.length > 0 && (
          <button
            type="button"
            onClick={clearReminderHistory}
          >
            Clear Reminder History
          </button>
        )}
      </div>

      {/* ADD / EDIT GOAL FORM */}

      <div className={styles.formCard}>
        <h2>
          {editId ? "✏️ Update Goal" : "➕ Add New Goal"}
        </h2>

        <form onSubmit={handleSubmit}>
          <label>Goal Title</label>

          <input
            type="text"
            placeholder="Enter your goal"
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            required
          />

          <label>Description</label>

          <textarea
            placeholder="Enter goal description"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
          />

          <label>Category</label>

          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >
            {categories.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>

          <label>Target Date</label>

          <input
            type="date"
            value={targetDate}
            onChange={(event) =>
              setTargetDate(event.target.value)
            }
          />

          <label>Progress: {progress}%</label>

          <input
            type="range"
            min="0"
            max="100"
            value={progress}
            onChange={(event) =>
              setProgress(Number(event.target.value))
            }
          />

          <label>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(event) =>
                setReminderEnabled(event.target.checked)
              }
            />

            Enable Goal Reminder
          </label>

          <label>Reminder Days Before</label>

          <input
            type="number"
            min="0"
            max="365"
            value={reminderDaysBefore}
            onChange={(event) =>
              setReminderDaysBefore(
                Number(event.target.value)
              )
            }
            disabled={!reminderEnabled}
          />

          <div className={styles.buttons}>
            <button
              type="submit"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editId
                ? "Update Goal"
                : "Add Goal"}
            </button>

            {editId && (
              <button
                type="button"
                onClick={clearForm}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* GOAL LIST */}

      <div className={styles.goalSection}>
        <h2>📋 My Goals</h2>

        {/* CATEGORY FILTER */}

        <div className={styles.formCard}>
          <label>Filter by Category</label>

          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
          >
            <option value="all">All Categories</option>

            {categories.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className={styles.empty}>
            Loading goals...
          </p>
        ) : filteredGoals.length === 0 ? (
          <p className={styles.empty}>
            No goals found. Add your first goal!
          </p>
        ) : (
          <div className={styles.goalGrid}>
            {filteredGoals.map((goal) => {
              const deadline = getDeadlineStatus(goal);

              return (
                <div
                  className={styles.goalCard}
                  key={goal.id}
                >
                  <h3>{goal.title}</h3>

                  <p>
                    {goal.description ||
                      "No description available."}
                  </p>

                  <p>
                    <strong>Category:</strong>{" "}
                    {getCategoryLabel(goal.category)}
                  </p>

                  <p>
                    <strong>Target Date:</strong>{" "}
                    {goal.target_date || "Not set"}
                  </p>

                  <span
                    className={`${styles.deadline} ${deadline.className}`}
                  >
                    {deadline.text}
                  </span>

                  <span className={styles.status}>
                    {goal.status?.replace("_", " ") ||
                      "Pending"}
                  </span>

                  <div className={styles.progressInfo}>
                    <strong>Progress</strong>
                    <strong>{goal.progress}%</strong>
                  </div>

                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{
                        width: `${goal.progress}%`,
                      }}
                    />
                  </div>

                  <label>Update Progress</label>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={goal.progress}
                    onChange={(event) =>
                      updateProgress(
                        goal,
                        event.target.value
                      )
                    }
                  />

                  {goal.reminder_enabled && (
                    <p>🔔 Reminder enabled</p>
                  )}

                  <div className={styles.goalButtons}>
                    <button
                      type="button"
                      onClick={() => editGoal(goal)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Goals;
