import React, { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
} from "chart.js";

import { Bar, Doughnut, Line } from "react-chartjs-2";
import styles from "./ExpenseCharts.module.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title
);

function ExpenseCharts({ transactions = [] }) {

  // INCOME VS EXPENSE
  const summaryData = useMemo(() => ({
    labels: ["Income", "Expenses"],
    datasets: [
      {
        label: "Amount (₹)",
        data: [
          transactions
            .filter((item) => item.transaction_type === "income")
            .reduce((sum, item) => sum + Number(item.amount), 0),

          transactions
            .filter((item) => item.transaction_type === "expense")
            .reduce((sum, item) => sum + Number(item.amount), 0),
        ],
        backgroundColor: ["#16a34a", "#ef4444"],
        borderRadius: 8,
      },
    ],
  }), [transactions]);

  // CATEGORY-WISE EXPENSES
  const categoryData = useMemo(() => {
    const categoryTotals = {};

    transactions
      .filter((item) => item.transaction_type === "expense")
      .forEach((item) => {
        categoryTotals[item.category] =
          (categoryTotals[item.category] || 0) + Number(item.amount);
      });

    return {
      labels: Object.keys(categoryTotals),
      datasets: [
        {
          data: Object.values(categoryTotals),
          backgroundColor: [
            "#6366f1",
            "#f59e0b",
            "#10b981",
            "#ec4899",
            "#8b5cf6",
            "#06b6d4",
            "#f97316",
            "#64748b",
          ],
          borderWidth: 2,
        },
      ],
    };
  }, [transactions]);

  // MONTHLY EXPENSES
  const monthlyData = useMemo(() => {
    const monthlyTotals = {};

    transactions
      .filter((item) => item.transaction_type === "expense")
      .forEach((item) => {
        const month = item.date.slice(0, 7);

        monthlyTotals[month] =
          (monthlyTotals[month] || 0) + Number(item.amount);
      });

    const sortedMonths = Object.keys(monthlyTotals).sort();

    return {
      labels: sortedMonths,
      datasets: [
        {
          label: "Monthly Expenses (₹)",
          data: sortedMonths.map((month) => monthlyTotals[month]),
          borderColor: "#6366f1",
          backgroundColor: "rgba(99, 102, 241, 0.15)",
          fill: true,
          tension: 0.4,
        },
      ],
    };
  }, [transactions]);

  const options = {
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
        <h2>Expense Analytics 📊</h2>
        <p>Understand your financial activities visually.</p>
      </div>

      <div className={styles.chartGrid}>

        <div className={styles.chartCard}>
          <h3>Income vs Expenses</h3>
          <div className={styles.chartArea}>
            <Bar data={summaryData} options={options} />
          </div>
        </div>

        <div className={styles.chartCard}>
          <h3>Category-wise Expenses</h3>

          <div className={styles.chartArea}>
            {categoryData.labels.length > 0 ? (
              <Doughnut data={categoryData} options={options} />
            ) : (
              <p className={styles.empty}>No expense data available.</p>
            )}
          </div>
        </div>

        <div className={styles.chartCard}>
          <h3>Monthly Expense Trend</h3>

          <div className={styles.chartArea}>
            {monthlyData.labels.length > 0 ? (
              <Line data={monthlyData} options={options} />
            ) : (
              <p className={styles.empty}>No monthly data available.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default ExpenseCharts;