import { useState, useEffect, useCallback, useMemo } from "react";
import api from "../services/api";
import styles from "./Tasks.module.css";

function Tasks() {
  const [task, setTask] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  // Display useful API error messages
  const getErrorMessage = (err, defaultMessage) => {
    const status = err.response?.status;

    if (!err.response) {
      return "Cannot connect to Django. Check your backend server.";
    }

    if (status === 401 || status === 403) {
      return "Authentication failed. Please log in again.";
    }

    if (status === 404) {
      return "API endpoint not found. Check your Django URLs.";
    }

    return err.response?.data?.detail ||
      err.response?.data?.error ||
      defaultMessage;
  };

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    try {
      setError("");

      const token = localStorage.getItem("access");

      if (!token) {
        setTasks([]);
        setError("Please log in first. Your access token was not found.");
        return;
      }

      const response = await api.get("/task/");

      const data = response.data;

      setTasks(
        Array.isArray(data)
          ? data
          : Array.isArray(data.results)
          ? data.results
          : []
      );
    } catch (err) {
      console.error("Fetch tasks error:", err);
      setError(getErrorMessage(err, "Unable to load tasks."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Add task
  const addTask = async (e) => {
    e.preventDefault();

    if (!task.trim()) {
      setError("Please enter a task.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.post("/task/", {
        title: task.trim(),
        description: "",
      });

      setTask("");
      await fetchTasks();
    } catch (err) {
      console.error("Add task error:", err);
      setError(getErrorMessage(err, "Unable to add task."));
    } finally {
      setSaving(false);
    }
  };

  // Select task for editing
  const editTask = (item) => {
    setTask(item.title);
    setEditingId(item.id);
    setError("");
  };

  // Update task
  const updateTask = async (e) => {
    e.preventDefault();

    if (!task.trim()) {
      setError("Please enter a task.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.patch(`/api/tasks/${editingId}/`, {
        title: task.trim(),
      });

      setTask("");
      setEditingId(null);

      await fetchTasks();
    } catch (err) {
      console.error("Update task error:", err);
      setError(getErrorMessage(err, "Unable to update task."));
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setTask("");
    setEditingId(null);
    setError("");
  };

  // Complete task
  const completeTask = async (id) => {
    try {
      setError("");

      await api.put(`/task/${id}/complete/`);

      await fetchTasks();
    } catch (err) {
      console.error("Complete task error:", err);
      setError(getErrorMessage(err, "Unable to complete task."));
    }
  };

  // Delete task
  const deleteTask = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) return;

    try {
      setError("");

      await api.delete(`/task/${id}/delete/`);

      if (editingId === id) {
        cancelEdit();
      }

      await fetchTasks();
    } catch (err) {
      console.error("Delete task error:", err);
      setError(getErrorMessage(err, "Unable to delete task."));
    }
  };

  // Task statistics
  const completed = tasks.filter(
    (item) => item.is_completed
  ).length;

  const pending = tasks.length - completed;

  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  const highPriority = tasks.filter(
    (item) => item.priority === "High" && !item.is_completed
  ).length;

  // Search and filter
  const filteredTasks = useMemo(() => {
    return tasks.filter((item) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        item.title?.toLowerCase().includes(searchText) ||
        item.description?.toLowerCase().includes(searchText);

      const matchesFilter =
        filter === "All" ||
        (filter === "Pending" && !item.is_completed) ||
        (filter === "Completed" && item.is_completed);

      return matchesSearch && matchesFilter;
    });
  }, [tasks, search, filter]);

  return (
    <div className={styles.container}>

      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1>My Tasks</h1>
          <p>Organize your work and stay productive every day.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={fetchTasks}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div role="alert" className={styles.error}>
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className={styles.stats}>
        <div className={styles.card}>
          <span className={styles.cardIcon}>📋</span>
          <p>Total Tasks</p>
          <h2>{tasks.length}</h2>
        </div>

        <div className={styles.card}>
          <span className={styles.cardIcon}>⏳</span>
          <p>Pending Tasks</p>
          <h2>{pending}</h2>
        </div>

        <div className={styles.card}>
          <span className={styles.cardIcon}>✅</span>
          <p>Completed Tasks</p>
          <h2>{completed}</h2>
        </div>

        <div className={styles.card}>
          <span className={styles.cardIcon}>🔥</span>
          <p>High Priority</p>
          <h2>{highPriority}</h2>
        </div>
      </div>

      {/* Progress */}
      <div className={styles.progressCard}>
        <div className={styles.progressHeader}>
          <div>
            <h3>Task Progress</h3>
            <p>Keep moving towards your daily goals.</p>
          </div>

          <strong>{progress}%</strong>
        </div>

        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${progress}%` }}
          />
        </div>

        <small>
          {completed} of {tasks.length} tasks completed
        </small>
      </div>

      {/* Add / Update Task */}
      <div className={styles.formCard}>
        <h2>
          {editingId ? "✏️ Update Task" : "➕ Create New Task"}
        </h2>

        <form
          onSubmit={editingId ? updateTask : addTask}
          className={styles.form}
        >
          <input
            type="text"
            placeholder="What do you need to do today?"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            disabled={saving}
          />

          <button type="submit" disabled={saving}>
            {saving
              ? "Please wait..."
              : editingId
              ? "Update Task"
              : "Add Task"}
          </button>

          {editingId && (
            <button
              type="button"
              className={styles.cancelButton}
              onClick={cancelEdit}
              disabled={saving}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* Task List */}
      <div className={styles.taskList}>
        <div className={styles.listHeader}>
          <div>
            <h2>My Daily Tasks</h2>
            <p>Manage and track your activities.</p>
          </div>
        </div>

        {/* Search */}
        <input
          type="search"
          className={styles.search}
          placeholder="🔍 Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* Filters */}
        <div className={styles.filters}>
          {["All", "Pending", "Completed"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={
                filter === item
                  ? styles.activeFilter
                  : styles.filterButton
              }
            >
              {item}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading ? (
          <div className={styles.emptyState}>
            Loading your tasks...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className={styles.emptyState}>
            <span>📝</span>
            <h3>No tasks found</h3>
            <p>
              {search
                ? "Try another search."
                : "Add your first task to get started."}
            </p>
          </div>
        ) : (
          <div className={styles.taskItems}>
            {filteredTasks.map((item) => (
              <div key={item.id} className={styles.task}>
                <div className={styles.taskInfo}>
                  <button
                    type="button"
                    className={
                      item.is_completed
                        ? styles.checked
                        : styles.checkbox
                    }
                    onClick={() => completeTask(item.id)}
                    title="Mark as completed"
                    aria-label="Complete task"
                    disabled={item.is_completed}
                  >
                    {item.is_completed ? "✓" : ""}
                  </button>

                  <div>
                    <h3
                      className={
                        item.is_completed
                          ? styles.completed
                          : styles.taskTitle
                      }
                    >
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className={styles.description}>
                        {item.description}
                      </p>
                    )}

                    <div className={styles.taskMeta}>
                      <span>
                        {item.is_completed
                          ? "Completed"
                          : "Pending"}
                      </span>

                      {item.priority && (
                        <span className={styles.priority}>
                          {item.priority} Priority
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.actions}>
                  {!item.is_completed && (
                    <button
                      type="button"
                      onClick={() => editTask(item)}
                      className={styles.editButton}
                    >
                      Edit
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteTask(item.id)}
                    className={styles.deleteButton}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Tasks;