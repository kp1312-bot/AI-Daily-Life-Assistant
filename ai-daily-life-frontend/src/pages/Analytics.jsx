import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import styles from "./Analytics.module.css";

function Analytics() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/task/");
      const data = response.data;

      setTasks(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Analytics error:", err);
      setError("Unable to load analytics. Please check your backend.");
    } finally {
      setLoading(false);
    }
  };

  const analytics = useMemo(() => {
    const now = new Date();

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 6);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfPreviousMonth = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );
    const startOfNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    const completedTasks = tasks.filter((task) => task.is_completed);
    const pendingTasks = tasks.filter((task) => !task.is_completed);

    const completedWithDate = completedTasks
      .filter((task) => task.completed_at)
      .map((task) => ({
        ...task,
        completedDate: new Date(task.completed_at),
      }))
      .filter((task) => !Number.isNaN(task.completedDate.getTime()));

    const completedThisWeek = completedWithDate.filter(
      (task) => task.completedDate >= startOfWeek &&
        task.completedDate <= now
    );

    const completedToday = completedWithDate.filter(
      (task) => task.completedDate >= startOfToday &&
        task.completedDate <= now
    );

    const completedThisMonth = completedWithDate.filter(
      (task) => task.completedDate >= startOfMonth &&
        task.completedDate < startOfNextMonth
    );

    const createdThisMonth = tasks.filter((task) => {
      if (!task.created_at) return false;
      const date = new Date(task.created_at);
      return date >= startOfMonth && date < startOfNextMonth;
    });

    const completedPreviousMonth = completedWithDate.filter(
      (task) =>
        task.completedDate >= startOfPreviousMonth &&
        task.completedDate < startOfMonth
    );

    const completionRate = tasks.length
      ? Math.round((completedTasks.length / tasks.length) * 100)
      : 0;

    const weeklyData = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + index);

      const count = completedWithDate.filter((task) => {
        return task.completedDate.toDateString() === date.toDateString();
      }).length;

      return {
        label: date.toLocaleDateString("en-IN", { weekday: "short" }),
        date: date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
        count,
      };
    });

    const maxWeekly = Math.max(
      ...weeklyData.map((day) => day.count),
      1
    );

    const priorityData = ["High", "Medium", "Low"].map((priority) => {
      const count = tasks.filter(
        (task) =>
          (task.priority || "Medium").toLowerCase() ===
          priority.toLowerCase()
      ).length;

      return {
        label: priority,
        count,
        percentage: tasks.length
          ? Math.round((count / tasks.length) * 100)
          : 0,
      };
    });

    const weekdayCounts = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ].map((day) => ({
      day,
      count: completedWithDate.filter(
        (task) =>
          task.completedDate.toLocaleDateString("en-US", {
            weekday: "long",
          }) === day
      ).length,
    }));

    const bestDay = [...weekdayCounts].sort(
      (a, b) => b.count - a.count
    )[0];

    const previousMonthCount = completedPreviousMonth.length;
    const currentMonthCount = completedThisMonth.length;

    let monthlyChange = 0;

    if (previousMonthCount === 0 && currentMonthCount > 0) {
      monthlyChange = 100;
    } else if (previousMonthCount > 0) {
      monthlyChange = Math.round(
        ((currentMonthCount - previousMonthCount) /
          previousMonthCount) *
          100
      );
    }

    return {
      total: tasks.length,
      completed: completedTasks.length,
      pending: pendingTasks.length,
      completionRate,
      completedToday: completedToday.length,
      completedThisWeek: completedThisWeek.length,
      completedThisMonth: currentMonthCount,
      createdThisMonth: createdThisMonth.length,
      previousMonthCount,
      monthlyChange,
      weeklyData,
      maxWeekly,
      priorityData,
      bestDay,
      averageWeekly:
        Math.round((completedThisWeek.length / 7) * 10) / 10,
    };
  }, [tasks]);

  if (loading) {
    return (
      <div className={styles.centerMessage}>
        <div className={styles.loader}></div>
        <p>Loading your analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.centerMessage}>
        <p className={styles.error}>{error}</p>
        <button onClick={fetchAnalytics} className={styles.retryButton}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={styles.analyticsPage}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>PERFORMANCE OVERVIEW</span>
          <h1>Analytics Dashboard</h1>
          <p>Track your productivity and task completion progress.</p>
        </div>

        <button className={styles.refreshButton} onClick={fetchAnalytics}>
          ↻ Refresh
        </button>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📋</div>
          <span>Total Tasks</span>
          <h2>{analytics.total}</h2>
          <small>All your tasks</small>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>✅</div>
          <span>Completed</span>
          <h2>{analytics.completed}</h2>
          <small>Successfully finished</small>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>⏳</div>
          <span>Pending</span>
          <h2>{analytics.pending}</h2>
          <small>Tasks remaining</small>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>📈</div>
          <span>Completion Rate</span>
          <h2>{analytics.completionRate}%</h2>
          <small>Overall progress</small>
        </div>
      </div>

      <div className={styles.insightGrid}>
        <div className={styles.insightCard}>
          <span className={styles.insightIcon}>🌞</span>
          <div>
            <span>Completed Today</span>
            <h3>{analytics.completedToday}</h3>
          </div>
        </div>

        <div className={styles.insightCard}>
          <span className={styles.insightIcon}>📅</span>
          <div>
            <span>This Week</span>
            <h3>{analytics.completedThisWeek}</h3>
          </div>
        </div>

        <div className={styles.insightCard}>
          <span className={styles.insightIcon}>🏆</span>
          <div>
            <span>This Month</span>
            <h3>{analytics.completedThisMonth}</h3>
          </div>
        </div>

        <div className={styles.insightCard}>
          <span className={styles.insightIcon}>⚡</span>
          <div>
            <span>Daily Average</span>
            <h3>{analytics.averageWeekly}</h3>
          </div>
        </div>
      </div>

      <div className={styles.mainGrid}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Weekly Completion Activity</h2>
              <p>Tasks completed during the last 7 days</p>
            </div>
            <span className={styles.badge}>Last 7 Days</span>
          </div>

          <div className={styles.weeklyChart}>
            {analytics.weeklyData.map((day) => (
              <div className={styles.barColumn} key={day.label + day.date}>
                <span className={styles.barValue}>{day.count}</span>

                <div className={styles.barTrack}>
                  <div
                    className={styles.bar}
                    style={{
                      height: `${(day.count / analytics.maxWeekly) * 100}%`,
                    }}
                  ></div>
                </div>

                <strong>{day.label}</strong>
                <small>{day.date}</small>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Task Priority</h2>
              <p>Distribution of your tasks</p>
            </div>
          </div>

          <div className={styles.priorityList}>
            {analytics.priorityData.map((item) => (
              <div className={styles.priorityItem} key={item.label}>
                <div className={styles.priorityInfo}>
                  <strong>{item.label}</strong>
                  <span>
                    {item.count} tasks ({item.percentage}%)
                  </span>
                </div>

                <div className={styles.progressTrack}>
                  <div
                    className={`${styles.progressBar} ${
                      styles[item.label.toLowerCase()]
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className={styles.mainGrid}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Overall Progress</h2>
              <p>Your task completion performance</p>
            </div>
          </div>

          <div className={styles.completionSection}>
            <div
              className={styles.circularProgress}
              style={{
                background: `conic-gradient(#4f46e5 ${
                  analytics.completionRate * 3.6
                }deg, #e9edf5 0deg)`,
              }}
            >
              <div className={styles.circleInner}>
                <strong>{analytics.completionRate}%</strong>
                <span>Completed</span>
              </div>
            </div>

            <div className={styles.progressDetails}>
              <div>
                <span className={styles.dotCompleted}></span>
                Completed <strong>{analytics.completed}</strong>
              </div>
              <div>
                <span className={styles.dotPending}></span>
                Pending <strong>{analytics.pending}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Productivity Insights</h2>
              <p>Your completion habits</p>
            </div>
          </div>

          <div className={styles.productivityList}>
            <div className={styles.productivityItem}>
              <span>🏆</span>
              <div>
                <small>Most Productive Day</small>
                <h3>
                  {analytics.bestDay.count > 0
                    ? analytics.bestDay.day
                    : "No data yet"}
                </h3>
                <p>{analytics.bestDay.count} tasks completed</p>
              </div>
            </div>

            <div className={styles.productivityItem}>
              <span>📊</span>
              <div>
                <small>Weekly Average</small>
                <h3>{analytics.averageWeekly} tasks/day</h3>
                <p>Based on the last 7 days</p>
              </div>
            </div>

            <div className={styles.productivityItem}>
              <span>🎯</span>
              <div>
                <small>Monthly Performance</small>
                <h3>
                  {analytics.monthlyChange > 0 ? "+" : ""}
                  {analytics.monthlyChange}%
                </h3>
                <p>Compared with last month</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2>Monthly Productivity Report</h2>
            <p>
              {new Date().toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <span className={styles.badge}>Monthly Report</span>
        </div>

        <div className={styles.monthlyGrid}>
          <div className={styles.monthlyCard}>
            <span>Tasks Created</span>
            <h2>{analytics.createdThisMonth}</h2>
          </div>

          <div className={styles.monthlyCard}>
            <span>Tasks Completed</span>
            <h2>{analytics.completedThisMonth}</h2>
          </div>

          <div className={styles.monthlyCard}>
            <span>Completed Last Month</span>
            <h2>{analytics.previousMonthCount}</h2>
          </div>

          <div className={styles.monthlyCard}>
            <span>Monthly Change</span>
            <h2 className={analytics.monthlyChange >= 0 ? styles.positive : styles.negative}>
              {analytics.monthlyChange > 0 ? "+" : ""}
              {analytics.monthlyChange}%
            </h2>
          </div>
        </div>
      </section>

      <div className={styles.footerNote}>
        <span>💡</span>
        Analytics uses actual completion dates. Older tasks completed before
        completion tracking was added may not appear in date-based reports.
      </div>
    </div>
  );
}

export default Analytics;