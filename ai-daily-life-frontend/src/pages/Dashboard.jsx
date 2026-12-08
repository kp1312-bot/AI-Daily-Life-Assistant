import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import styles from "./Dashboard.module.css";

function getArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [reminders, setReminders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const results = await Promise.allSettled([
        api.get("/task/"),
        api.get("/api/notes/"),
        api.get("/api/reminders/"),
      ]);

      const [taskResult, noteResult, reminderResult] = results;

      if (taskResult.status === "fulfilled") {
  setTasks(getArray(taskResult.value.data));
} else {
  const response = taskResult.reason?.response;

  console.error("Task API error:", {
    status: response?.status,
    data: response?.data,
  });

  const message =
    response?.data?.detail ||
    response?.data?.error ||
    `Task API failed with status ${response?.status || "unknown"}`;

  throw new Error(message);
}

      if (noteResult.status === "fulfilled") {
        setNotes(getArray(noteResult.value.data));
      } else {
        console.error("Notes loading failed:", noteResult.reason);
        setNotes([]);
      }

      if (reminderResult.status === "fulfilled") {
        setReminders(getArray(reminderResult.value.data));
      } else {
        console.error("Reminders loading failed:", reminderResult.reason);
        setReminders([]);
      }
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Date information
  const today = new Date();

  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  // Task statistics
  const completedTasks = tasks.filter(
    (task) => task.is_completed
  ).length;

  const pendingTasks = tasks.length - completedTasks;

  const highPriorityTasks = tasks.filter(
    (task) =>
      !task.is_completed &&
      task.priority?.toLowerCase() === "high"
  ).length;

  const overdueTasks = tasks.filter((task) => {
    if (!task.due_date || task.is_completed) return false;

    return new Date(task.due_date) < todayStart;
  });

  const progress = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  // Today's pending tasks
  const todayTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (!task.due_date || task.is_completed) return false;

      const dueDate = new Date(task.due_date);

      return dueDate >= todayStart && dueDate < tomorrowStart;
    });
  }, [tasks]);

  // Upcoming tasks
  const upcomingTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (!task.due_date || task.is_completed) return false;

        return new Date(task.due_date) >= tomorrowStart;
      })
      .sort(
        (a, b) =>
          new Date(a.due_date) - new Date(b.due_date)
      )
      .slice(0, 5);
  }, [tasks]);

  // Recent tasks
  const recentTasks = useMemo(() => {
    return [...tasks]
      .sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      )
      .slice(0, 5);
  }, [tasks]);

  // Upcoming reminders
  const upcomingReminders = useMemo(() => {
    return reminders
      .filter((reminder) => {
        if (reminder.is_completed || !reminder.reminder_time) {
          return false;
        }

        return new Date(reminder.reminder_time) >= new Date();
      })
      .sort(
        (a, b) =>
          new Date(a.reminder_time) -
          new Date(b.reminder_time)
      )
      .slice(0, 5);
  }, [reminders]);

  // Greeting
  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";

    return "Good Evening";
  };

  // Date formatting
  const formatDate = (date) => {
    if (!date) return "No due date";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date) => {
    if (!date) return "No date";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getPriorityClass = (priority) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return styles.high;
      case "low":
        return styles.low;
      default:
        return styles.medium;
    }
  };

  const currentDate = today.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Loading screen
  if (loading) {
    return (
      <div className={styles.loading}>
        <h2>🚀 Loading Dashboard...</h2>
        <p>Preparing your productivity overview.</p>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>

      {/* WELCOME HEADER */}
      <section className={styles.header}>
        <div>
          <h1>{getGreeting()} 👋</h1>
          <p>Welcome to your AI Daily Life Assistant.</p>
          <span>📅 {currentDate}</span>
        </div>

        <button
          className={styles.refreshButton}
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
        >
          {refreshing ? "⏳ Refreshing..." : "↻ Refresh"}
        </button>
      </section>

      {/* ERROR MESSAGE */}
      {error && (
        <div className={styles.error}>
          <span>{error}</span>

          <button onClick={() => fetchDashboardData(true)}>
            Try Again
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <section className={styles.stats}>

        <div className={styles.card}>
          <div className={styles.cardIcon}>📋</div>
          <h3>Total Tasks</h3>
          <h2>{tasks.length}</h2>
          <p>All your tasks</p>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>✅</div>
          <h3>Completed Tasks</h3>
          <h2>{completedTasks}</h2>
          <p>Successfully completed</p>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>⏳</div>
          <h3>Pending Tasks</h3>
          <h2>{pendingTasks}</h2>
          <p>Tasks remaining</p>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>🔥</div>
          <h3>High Priority</h3>
          <h2>{highPriorityTasks}</h2>
          <p>Important pending tasks</p>
        </div>

      </section>

      {/* PRODUCTIVITY PROGRESS */}
      <section className={styles.progressCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>📈 Productivity Overview</h2>
            <p>Track your task completion progress.</p>
          </div>

          <h2 className={styles.progressValue}>{progress}%</h2>
        </div>

        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            className={styles.progressFill}
            style={{ width: `${progress}%` }}
          />
        </div>

        <p>
          You completed {completedTasks} out of {tasks.length} tasks.
        </p>
      </section>

      {/* TODAY'S OVERVIEW */}
      <section className={styles.stats}>

        <div className={styles.card}>
          <div className={styles.cardIcon}>📅</div>
          <h3>Today's Tasks</h3>
          <h2>{todayTasks.length}</h2>
          <p>Due today</p>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>⚠️</div>
          <h3>Overdue Tasks</h3>
          <h2>{overdueTasks.length}</h2>
          <p>Need your attention</p>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>📝</div>
          <h3>Total Notes</h3>
          <h2>{notes.length}</h2>
          <p>Saved notes</p>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>🔔</div>
          <h3>Total Reminders</h3>
          <h2>{reminders.length}</h2>
          <p>Saved reminders</p>
        </div>

      </section>

      {/* TODAY'S TASKS */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>📅 Today's Tasks</h2>
            <p>Tasks scheduled for today.</p>
          </div>

          <Link to="/tasks" className={styles.viewAll}>
            View All →
          </Link>
        </div>

        {todayTasks.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>🎉 No pending tasks due today!</h3>
            <p>Enjoy your day or create a new task.</p>
            <Link to="/tasks">Create Task</Link>
          </div>
        ) : (
          <div className={styles.taskList}>
            {todayTasks.map((task) => (
              <div className={styles.taskItem} key={task.id}>
                <div>
                  <h3>{task.title}</h3>
                  <p>{task.description || "No description"}</p>
                </div>

                <span className={getPriorityClass(task.priority)}>
                  {task.priority || "Medium"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* UPCOMING TASKS */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>🚀 Upcoming Tasks</h2>
            <p>Your next scheduled activities.</p>
          </div>

          <Link to="/tasks" className={styles.viewAll}>
            Manage Tasks →
          </Link>
        </div>

        {upcomingTasks.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>🎉 No upcoming tasks</h3>
            <p>You don't have any future tasks scheduled.</p>
          </div>
        ) : (
          <div className={styles.taskList}>
            {upcomingTasks.map((task) => (
              <div className={styles.taskItem} key={task.id}>
                <div>
                  <h3>{task.title}</h3>
                  <p>Due: {formatDate(task.due_date)}</p>
                </div>

                <span className={getPriorityClass(task.priority)}>
                  {task.priority || "Medium"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* UPCOMING REMINDERS */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>🔔 Upcoming Reminders</h2>
            <p>Don't forget your important activities.</p>
          </div>

          <Link to="/reminders" className={styles.viewAll}>
            View Reminders →
          </Link>
        </div>

        {upcomingReminders.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>✨ No upcoming reminders</h3>
            <p>Create reminders to organize your day.</p>
            <Link to="/reminders">Add Reminder</Link>
          </div>
        ) : (
          <div className={styles.taskList}>
            {upcomingReminders.map((reminder) => (
              <div className={styles.taskItem} key={reminder.id}>
                <div>
                  <h3>{reminder.title}</h3>
                  <p>
                    {reminder.description || "Important reminder"}
                  </p>
                  <p>⏰ {formatDateTime(reminder.reminder_time)}</p>
                </div>

                <span className={styles.pendingBadge}>
                  Upcoming
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RECENT TASKS */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>🕒 Recent Tasks</h2>
            <p>Your latest task activities.</p>
          </div>

          <Link to="/tasks" className={styles.viewAll}>
            Manage Tasks →
          </Link>
        </div>

        {recentTasks.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>No tasks available</h3>
            <p>Start by creating your first task.</p>
            <Link to="/tasks">Create Task</Link>
          </div>
        ) : (
          <div className={styles.taskList}>
            {recentTasks.map((task) => (
              <div className={styles.taskItem} key={task.id}>
                <div>
                  <h3>{task.title}</h3>
                  <p>Created: {formatDate(task.created_at)}</p>
                </div>

                <span
                  className={
                    task.is_completed
                      ? styles.completed
                      : styles.pendingBadge
                  }
                >
                  {task.is_completed ? "Completed" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* QUICK ACTIONS */}
      <section className={styles.section}>
        <h2>⚡ Quick Actions</h2>
        <p>Access your productivity tools quickly.</p>

        <div className={styles.quickActions}>

          <Link to="/tasks" className={styles.actionCard}>
            <span>📋</span>
            <h3>Manage Tasks</h3>
            <p>Create and organize your daily tasks.</p>
          </Link>

          <Link to="/notes" className={styles.actionCard}>
            <span>📝</span>
            <h3>My Notes</h3>
            <p>Save your important ideas and thoughts.</p>
          </Link>

          <Link to="/reminders" className={styles.actionCard}>
            <span>⏰</span>
            <h3>Reminders</h3>
            <p>Never miss important events.</p>
          </Link>

          <Link to="/chat" className={styles.actionCard}>
            <span>🤖</span>
            <h3>AI Assistant</h3>
            <p>Get help and smart suggestions from AI.</p>
          </Link>

          <Link to="/routine" className={styles.actionCard}>
            <span>📅</span>
            <h3>Daily Routine</h3>
            <p>Generate your personalized daily plan.</p>
          </Link>

          <Link to="/english" className={styles.actionCard}>
            <span>📚</span>
            <h3>English Learning</h3>
            <p>Improve your English skills with AI.</p>
          </Link>

        </div>
      </section>

      {/* FOOTER */}
      <footer style={{
        textAlign: "center",
        padding: "20px 10px",
        color: "#94a3b8",
        fontSize: "12px"
      }}>
        AI Daily Life Assistant · Your productivity, organized intelligently.
      </footer>

    </div>
  );
}

export default Dashboard;