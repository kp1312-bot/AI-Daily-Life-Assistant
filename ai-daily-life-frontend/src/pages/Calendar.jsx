import { useEffect, useState } from "react";
import api from "../services/api";
import styles from "./Calendar.module.css";

function Calendar() {
  const [tasks, setTasks] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await api.get("/task/");
      const data = response.data;
      setTasks(Array.isArray(data) ? data : data.results || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Unable to load calendar tasks.");
    } finally {
      setLoading(false);
    }
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getTaskDate = (task) => {
    if (!task.due_date) return null;
    const date = new Date(task.due_date);
    if (Number.isNaN(date.getTime())) return null;
    return formatDate(date);
  };

  const getTasksForDate = (date) => {
    return tasks.filter((task) => getTaskDate(task) === formatDate(date));
  };

  const selectedTasks = getTasksForDate(selectedDate);

  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const calendarDays = [];

  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(new Date(year, month, day));
  }

  const todayString = formatDate(new Date());
  const selectedString = formatDate(selectedDate);

  const completedCount = tasks.filter(
    (task) => task.is_completed
  ).length;

  const pendingCount = tasks.filter(
    (task) => !task.is_completed
  ).length;

  const overdueCount = tasks.filter((task) => {
    const dueDate = getTaskDate(task);
    return dueDate && dueDate < todayString && !task.is_completed;
  }).length;

  if (loading) {
    return <div className={styles.message}>Loading calendar...</div>;
  }

  return (
    <div className={styles.calendarPage}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>PLAN YOUR DAYS</span>
          <h1>Smart Calendar</h1>
          <p>Manage your schedule and track important deadlines.</p>
        </div>

        <button className={styles.todayButton} onClick={goToToday}>
          Today
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <span>📋 Total Tasks</span>
          <h2>{tasks.length}</h2>
        </div>

        <div className={styles.statCard}>
          <span>✅ Completed</span>
          <h2>{completedCount}</h2>
        </div>

        <div className={styles.statCard}>
          <span>⏳ Pending</span>
          <h2>{pendingCount}</h2>
        </div>

        <div className={styles.statCard}>
          <span>⚠️ Overdue</span>
          <h2>{overdueCount}</h2>
        </div>
      </div>

      <div className={styles.calendarLayout}>
        <section className={styles.calendarCard}>
          <div className={styles.monthHeader}>
            <div>
              <h2>
                {currentDate.toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <p>Select a date to view its tasks.</p>
            </div>

            <div className={styles.monthControls}>
              <button onClick={previousMonth}>‹</button>
              <button onClick={nextMonth}>›</button>
            </div>
          </div>

          <div className={styles.weekDays}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day) => (
                <div key={day}>{day}</div>
              )
            )}
          </div>

          <div className={styles.calendarGrid}>
            {calendarDays.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} />;
              }

              const dateString = formatDate(date);
              const dateTasks = getTasksForDate(date);
              const isToday = dateString === todayString;
              const isSelected = dateString === selectedString;

              return (
                <button
                  key={dateString}
                  className={`${styles.day} ${
                    isToday ? styles.today : ""
                  } ${isSelected ? styles.selected : ""}`}
                  onClick={() => setSelectedDate(date)}
                >
                  <span>{date.getDate()}</span>

                  {dateTasks.length > 0 && (
                    <div className={styles.taskIndicators}>
                      {dateTasks.slice(0, 3).map((task) => (
                        <span
                          key={task.id}
                          className={
                            task.is_completed
                              ? styles.completedDot
                              : styles.pendingDot
                          }
                        />
                      ))}
                    </div>
                  )}

                  {dateTasks.length > 3 && (
                    <small>+{dateTasks.length - 3}</small>
                  )}
                </button>
              );
            })}
          </div>

          <div className={styles.legend}>
            <span><i className={styles.pendingDot} /> Pending</span>
            <span><i className={styles.completedDot} /> Completed</span>
            <span><i className={styles.todayDot} /> Today</span>
          </div>
        </section>

        <section className={styles.taskPanel}>
          <div className={styles.taskPanelHeader}>
            <span>SELECTED DATE</span>
            <h2>
              {selectedDate.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </h2>
            <p>{selectedTasks.length} scheduled tasks</p>
          </div>

          {selectedTasks.length === 0 ? (
            <div className={styles.emptyState}>
              <span>📭</span>
              <h3>No tasks scheduled</h3>
              <p>You have no tasks with a due date on this day.</p>
            </div>
          ) : (
            <div className={styles.taskList}>
              {selectedTasks.map((task) => (
                <div className={styles.taskItem} key={task.id}>
                  <div
                    className={`${styles.taskStatus} ${
                      task.is_completed
                        ? styles.statusCompleted
                        : styles.statusPending
                    }`}
                  >
                    {task.is_completed ? "✓" : "•"}
                  </div>

                  <div>
                    <h3>{task.title}</h3>
                    <p>
                      {task.priority || "Medium"} Priority
                    </p>
                    <span
                      className={
                        task.is_completed
                          ? styles.completedLabel
                          : styles.pendingLabel
                      }
                    >
                      {task.is_completed ? "Completed" : "Pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button className={styles.refreshButton} onClick={fetchTasks}>
            ↻ Refresh Tasks
          </button>
        </section>
      </div>
    </div>
  );
}

export default Calendar;