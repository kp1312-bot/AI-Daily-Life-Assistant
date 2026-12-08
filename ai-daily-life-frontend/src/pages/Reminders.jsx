
import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";

import api from "../services/api";
import styles from "./Reminders.module.css";

const API_URL = "/api/reminders/";

const categories = [
  "Personal",
  "Study",
  "Work",
  "Health",
  "Fitness",
  "Other",
];

const priorities = ["Low", "Medium", "High"];
const repeats = ["None", "Daily", "Weekly", "Monthly"];

function Reminders() {
  const [reminders, setReminders] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reminderTime, setReminderTime] = useState("");
  const [category, setCategory] = useState("Personal");
  const [priority, setPriority] = useState("Medium");
  const [repeat, setRepeat] = useState("None");

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const [notifiedIds, setNotifiedIds] = useState(() => new Set());

  // Fetch reminders from Django backend
  const fetchReminders = useCallback(async () => {
    try {
      setFetching(true);
      setError("");

      const response = await api.get(API_URL);

      console.log("Reminders API response:", response.data);

      const data = response.data;

      const reminderList = Array.isArray(data)
        ? data
        : Array.isArray(data.results)
        ? data.results
        : [];

      setReminders(reminderList);
    } catch (err) {
      console.error(
        "Reminder fetch error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.detail ||
          "Unable to load reminders. Please log in again if your session expired."
      );
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  // Reset form
  const resetForm = () => {
    setTitle("");
    setDescription("");
    setReminderTime("");
    setCategory("Personal");
    setPriority("Medium");
    setRepeat("None");
    setEditingId(null);
  };

  // Create or update reminder
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !reminderTime) {
      alert("Please enter reminder title and date/time.");
      return;
    }

    const selectedDate = new Date(reminderTime);

    if (Number.isNaN(selectedDate.getTime())) {
      alert("Please enter a valid date and time.");
      return;
    }

    if (!editingId && selectedDate <= new Date()) {
      alert("Please select a future date and time.");
      return;
    }

    const data = {
      title: title.trim(),
      description: description.trim(),
      reminder_time: selectedDate.toISOString(),
      category,
      priority,
      repeat,
    };

    try {
      setLoading(true);
      setError("");

      if (editingId) {
        await api.patch(`${API_URL}${editingId}/`, data);
      } else {
        await api.post(API_URL, data);
      }

      resetForm();
      await fetchReminders();
    } catch (err) {
      console.error(
        "Reminder save error:",
        err.response?.data || err
      );

      setError(
        JSON.stringify(
          err.response?.data || "Unable to save reminder."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Edit reminder
  const editReminder = (reminder) => {
    setEditingId(reminder.id);
    setTitle(reminder.title || "");
    setDescription(reminder.description || "");
    setCategory(reminder.category || "Personal");
    setPriority(reminder.priority || "Medium");
    setRepeat(reminder.repeat || "None");

    const date = new Date(reminder.reminder_time);

    if (!Number.isNaN(date.getTime())) {
      const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
      );

      setReminderTime(localDate.toISOString().slice(0, 16));
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete reminder
  const deleteReminder = async (id) => {
    if (!window.confirm("Delete this reminder permanently?")) {
      return;
    }

    try {
      await api.delete(`${API_URL}${id}/`);

      if (editingId === id) {
        resetForm();
      }

      await fetchReminders();
    } catch (err) {
      console.error(
        "Reminder delete error:",
        err.response?.data || err
      );

      alert(
        err.response?.data?.detail ||
          "Unable to delete reminder."
      );
    }
  };

  // Complete or undo reminder
  const completeReminder = async (reminder) => {
    try {
      await api.patch(`${API_URL}${reminder.id}/`, {
        is_completed: !reminder.is_completed,
      });

      await fetchReminders();
    } catch (err) {
      console.error(
        "Reminder update error:",
        err.response?.data || err
      );

      alert(
        err.response?.data?.detail ||
          "Unable to update reminder."
      );
    }
  };

  // Enable browser notifications
  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("Your browser does not support notifications.");
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      alert("Notifications enabled!");
    } else {
      alert("Notification permission was not granted.");
    }
  };

  // Browser notification checker
  useEffect(() => {
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const checkReminders = () => {
      const now = Date.now();

      reminders.forEach((reminder) => {
        const reminderDate = new Date(
          reminder.reminder_time
        ).getTime();

        if (
          !reminder.is_completed &&
          reminder.is_active !== false &&
          reminderDate <= now &&
          !notifiedIds.has(reminder.id)
        ) {
          new Notification(`⏰ ${reminder.title}`, {
            body: `${reminder.priority || "Medium"} priority • ${
              reminder.description ||
              "Your reminder time has arrived!"
            }`,
          });

          setNotifiedIds((previous) => {
            const updated = new Set(previous);
            updated.add(reminder.id);
            return updated;
          });
        }
      });
    };

    checkReminders();

    const interval = setInterval(checkReminders, 10000);

    return () => clearInterval(interval);
  }, [reminders, notifiedIds]);

  // Filter reminders
  const filteredReminders = useMemo(() => {
    const query = search.toLowerCase();

    return reminders.filter((reminder) => {
      const matchesSearch =
        (reminder.title || "").toLowerCase().includes(query) ||
        (reminder.description || "")
          .toLowerCase()
          .includes(query);

      const matchesCategory =
        filterCategory === "All" ||
        reminder.category === filterCategory;

      const matchesPriority =
        filterPriority === "All" ||
        reminder.priority === filterPriority;

      const date = new Date(reminder.reminder_time);
      const now = new Date();

      let matchesStatus = true;

      if (filterStatus === "Completed") {
        matchesStatus = reminder.is_completed;
      } else if (filterStatus === "Pending") {
        matchesStatus =
          !reminder.is_completed &&
          date >= now &&
          reminder.is_active !== false;
      } else if (filterStatus === "Overdue") {
        matchesStatus =
          !reminder.is_completed &&
          date < now &&
          reminder.is_active !== false;
      }

      return (
        matchesSearch &&
        matchesCategory &&
        matchesPriority &&
        matchesStatus
      );
    });
  }, [
    reminders,
    search,
    filterCategory,
    filterPriority,
    filterStatus,
  ]);

  // Statistics
  const now = new Date();

  const completedCount = reminders.filter(
    (r) => r.is_completed
  ).length;

  const pendingCount = reminders.filter(
    (r) =>
      !r.is_completed &&
      r.is_active !== false &&
      new Date(r.reminder_time) >= now
  ).length;

  const overdueCount = reminders.filter(
    (r) =>
      !r.is_completed &&
      r.is_active !== false &&
      new Date(r.reminder_time) < now
  ).length;

  const highPriorityCount = reminders.filter(
    (r) => r.priority === "High" && !r.is_completed
  ).length;

  const completionRate = reminders.length
    ? Math.round(
        (completedCount / reminders.length) * 100
      )
    : 0;

  // Format date
  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const getStatus = (reminder) => {
    if (reminder.is_completed) return "Completed";
    if (reminder.is_active === false) return "Inactive";

    return new Date(reminder.reminder_time) < now
      ? "Overdue"
      : "Upcoming";
  };

  return (
    <div className={styles.remindersPage}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            SMART PRODUCTIVITY
          </span>

          <h1>My Reminders ⏰</h1>

          <p>
            Organize your time and never miss important activities.
          </p>
        </div>

        <button
          className={styles.notificationButton}
          onClick={requestNotificationPermission}
        >
          🔔 Enable Notifications
        </button>
      </div>

      {error && (
        <div className={styles.errorMessage}>
          {error}
          <button onClick={fetchReminders}>Retry</button>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📋</div>
          <h2>{reminders.length}</h2>
          <p>Total Reminders</p>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🕒</div>
          <h2>{pendingCount}</h2>
          <p>Upcoming</p>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>⚠️</div>
          <h2>{overdueCount}</h2>
          <p>Overdue</p>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🔥</div>
          <h2>{highPriorityCount}</h2>
          <p>High Priority</p>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>✅</div>
          <h2>{completedCount}</h2>
          <p>Completed</p>
        </div>
      </div>

      <div className={styles.createCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>📈 Productivity Overview</h2>
            <p>Your reminder completion progress.</p>
          </div>

          <h2>{completionRate}%</h2>
        </div>

        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>

      <div className={styles.createCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>
              {editingId
                ? "✏️ Edit Reminder"
                : "➕ Create New Reminder"}
            </h2>

            <p>Schedule your important activities.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label>Reminder Title *</label>

            <input
              type="text"
              placeholder="Example: Complete Django project"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Description</label>

            <textarea
              placeholder="Enter reminder details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="4"
            />
          </div>

          <div className={styles.formGroup}>
            <label>Date & Time *</label>

            <input
              type="datetime-local"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              required
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Category</label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>Priority</label>

              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {priorities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>Repeat</label>

              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
              >
                {repeats.map((item) => (
                  <option key={item} value={item}>
                    {item === "None" ? "No Repeat" : item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.formButtons}>
            <button
              type="submit"
              className={styles.saveButton}
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : editingId
                ? "Update Reminder"
                : "+ Create Reminder"}
            </button>

            {editingId && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className={styles.searchSection}>
        <div>
          <h2>🔍 Find Reminders</h2>
          <p>Search and filter your saved reminders.</p>
        </div>

        <input
          type="text"
          placeholder="Search title or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className={styles.formRow}>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Pending">Upcoming</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="All">All Categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
          >
            <option value="All">All Priorities</option>

            {priorities.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.savedSection}>
        <div className={styles.listHeader}>
          <div>
            <h2>All Reminders</h2>
            <p>{filteredReminders.length} reminders found</p>
          </div>
        </div>

        {fetching ? (
          <div className={styles.emptyState}>
            <h3>Loading reminders...</h3>
          </div>
        ) : filteredReminders.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📭</div>
            <h3>No Reminders Found</h3>
            <p>Create a reminder or change your filters.</p>
          </div>
        ) : (
          <div className={styles.remindersGrid}>
            {filteredReminders.map((reminder) => {
              const status = getStatus(reminder);

              return (
                <div
                  className={`${styles.reminderCard} ${
                    reminder.is_completed
                      ? styles.completedCard
                      : ""
                  }`}
                  key={reminder.id}
                >
                  <div className={styles.cardTop}>
                    <span className={styles.reminderIcon}>
                      ⏰
                    </span>

                    <span
                      className={`${styles.status} ${
                        status === "Completed"
                          ? styles.completed
                          : status === "Overdue"
                          ? styles.overdue
                          : styles.upcoming
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <h3>{reminder.title}</h3>

                  <p className={styles.description}>
                    {reminder.description ||
                      "No description provided."}
                  </p>

                  <div className={styles.reminderDate}>
                    📅 {formatDate(reminder.reminder_time)}
                  </div>

                  <div className={styles.reminderMeta}>
                    <span>
                      📁 {reminder.category || "Personal"}
                    </span>

                    <span>
                      🎯 {reminder.priority || "Medium"} Priority
                    </span>

                    <span>
                      🔁{" "}
                      {reminder.repeat === "None" ||
                      !reminder.repeat
                        ? "No Repeat"
                        : reminder.repeat}
                    </span>
                  </div>

                  <div className={styles.actions}>
                    <button
                      className={styles.completeButton}
                      onClick={() => completeReminder(reminder)}
                    >
                      {reminder.is_completed
                        ? "↩ Undo"
                        : "✓ Complete"}
                    </button>

                    <button
                      className={styles.editButton}
                      onClick={() => editReminder(reminder)}
                    >
                      ✏️ Edit
                    </button>

                    <button
                      className={styles.deleteButton}
                      onClick={() => deleteReminder(reminder.id)}
                    >
                      🗑 Delete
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

export default Reminders;
