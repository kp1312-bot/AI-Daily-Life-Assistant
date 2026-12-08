import React from "react";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

import {
  Bar,
  Doughnut,
  Line,
} from "react-chartjs-2";

import styles from "./GoalAnalytics.module.css";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
  Filler
);

function GoalAnalytics({ goals = [] }) {
  const completed = goals.filter(
    (goal) => Number(goal.progress) === 100
  ).length;

  const active = goals.filter(
    (goal) =>
      Number(goal.progress) > 0 &&
      Number(goal.progress) < 100
  ).length;

  const pending = goals.filter(
    (goal) => Number(goal.progress) === 0
  ).length;

  const total = goals.length;

  const averageProgress = total
    ? Math.round(
        goals.reduce(
          (sum, goal) => sum + Number(goal.progress),
          0
        ) / total
      )
    : 0;

  const completionRate = total
    ? Math.round((completed / total) * 100)
    : 0;

  // Goal Status Chart
  const statusData = {
    labels: ["Completed", "Active", "Pending"],
    datasets: [
      {
        data: [completed, active, pending],
        backgroundColor: [
          "#16a34a",
          "#3b82f6",
          "#f59e0b",
        ],
        borderWidth: 2,
      },
    ],
  };

  // Goal Progress Chart
  const progressData = {
    labels: goals.map((goal) => goal.title),
    datasets: [
      {
        label: "Progress (%)",
        data: goals.map((goal) => Number(goal.progress)),
        backgroundColor: "#6366f1",
        borderRadius: 8,
      },
    ],
  };

  // Monthly Goal Creation Chart
  const monthlyCounts = Array(12).fill(0);

  goals.forEach((goal) => {
    if (goal.created_at) {
      const date = new Date(goal.created_at);

      if (!Number.isNaN(date.getTime())) {
        monthlyCounts[date.getMonth()] += 1;
      }
    }
  });

  const monthlyData = {
    labels: [
      "Jan", "Feb", "Mar", "Apr",
      "May", "Jun", "Jul", "Aug",
      "Sep", "Oct", "Nov", "Dec",
    ],
    datasets: [
      {
        label: "Goals Created",
        data: monthlyCounts,
        borderColor: "#8b5cf6",
        backgroundColor: "rgba(139, 92, 246, 0.15)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
      },
    },
  };

  return (
    <div className={styles.container}>

      <div className={styles.header}>
        <h2>📊 Goal Analytics</h2>
        <p>Understand your goal progress and performance.</p>
      </div>

      {/* Analytics Summary */}
      <div className={styles.summary}>

        <div className={styles.card}>
          <h3>Total Goals</h3>
          <h2>{total}</h2>
        </div>

        <div className={styles.card}>
          <h3>Completion Rate</h3>
          <h2>{completionRate}%</h2>
        </div>

        <div className={styles.card}>
          <h3>Average Progress</h3>
          <h2>{averageProgress}%</h2>
        </div>

        <div className={styles.card}>
          <h3>Completed</h3>
          <h2>{completed}</h2>
        </div>

      </div>

      {/* Charts */}
      <div className={styles.chartGrid}>

        {/* Status Chart */}
        <div className={styles.chartCard}>
          <h3>Goal Status Distribution</h3>

          <div className={styles.chart}>
            {total === 0 ? (
              <p>No goal data available yet.</p>
            ) : (
              <Doughnut
                data={statusData}
                options={commonOptions}
              />
            )}
          </div>
        </div>

        {/* Progress Chart */}
        <div className={styles.chartCard}>
          <h3>Individual Goal Progress</h3>

          <div className={styles.chart}>
            {total === 0 ? (
              <p>No goal data available yet.</p>
            ) : (
              <Bar
                data={progressData}
                options={{
                  ...commonOptions,
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 100,
                      title: {
                        display: true,
                        text: "Progress (%)",
                      },
                    },
                  },
                }}
              />
            )}
          </div>
        </div>

        {/* Monthly Chart */}
        <div className={styles.chartCard}>
          <h3>Monthly Goal Creation</h3>

          <div className={styles.chart}>
            <Line
              data={monthlyData}
              options={{
                ...commonOptions,
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      precision: 0,
                    },
                  },
                },
              }}
            />
          </div>
        </div>

      </div>

    </div>
  );
}

export default GoalAnalytics;