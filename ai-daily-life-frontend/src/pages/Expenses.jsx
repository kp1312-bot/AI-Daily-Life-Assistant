
import React, { useEffect, useState } from "react";
import axios from "axios";
import styles from "./Expenses.module.css";
import ExpenseCharts from "./ExpenseCharts";

const API_URL = "https://ai-daily-life-assistant-79rl.onrender.com/api/expenses/";

function Expenses() {
  const [transactions, setTransactions] = useState([]);

  // FORM STATES
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  // OTHER STATES
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // FILTER STATES
  const [filterMonth, setFilterMonth] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // AUTH HEADERS
  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("access_token")}`,
  });

  // LOAD TRANSACTIONS
  const fetchTransactions = async () => {
    try {
      setLoading(true);

      const response = await axios.get(API_URL, {
        headers: getHeaders(),
      });

      setTransactions(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load transactions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // RESET FORM
  const resetForm = () => {
    setTitle("");
    setAmount("");
    setType("expense");
    setCategory("");
    setDescription("");
    setDate(new Date().toISOString().split("T")[0]);
    setEditingId(null);
  };

  // ADD OR UPDATE TRANSACTION
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const transactionData = {
      title,
      amount,
      transaction_type: type,
      category,
      description,
      date,
    };

    setSaving(true);

    try {
      if (editingId) {
        await axios.put(
          `${API_URL}${editingId}/`,
          transactionData,
          { headers: getHeaders() }
        );

        setSuccess("Transaction updated successfully!");
      } else {
        await axios.post(API_URL, transactionData, {
          headers: getHeaders(),
        });

        setSuccess("Transaction added successfully!");
      }

      resetForm();
      await fetchTransactions();
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
          data?.amount?.[0] ||
          data?.title?.[0] ||
          "Unable to save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  // EDIT TRANSACTION
  const handleEdit = (transaction) => {
    setTitle(transaction.title);
    setAmount(transaction.amount);
    setType(transaction.transaction_type);
    setCategory(transaction.category);
    setDescription(transaction.description || "");
    setDate(transaction.date);
    setEditingId(transaction.id);

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // DELETE TRANSACTION
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API_URL}${id}/`, {
        headers: getHeaders(),
      });

      setSuccess("Transaction deleted successfully!");

      if (editingId === id) {
        resetForm();
      }

      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete transaction."
      );
    }
  };

  // FILTER TRANSACTIONS
  const filteredTransactions = transactions.filter((item) => {
    const transactionDate = new Date(
      item.date + "T00:00:00"
    );

    const monthMatches =
      filterMonth === "all" ||
      transactionDate.getMonth() + 1 === Number(filterMonth);

    const yearMatches =
      filterYear === "all" ||
      transactionDate.getFullYear() === Number(filterYear);

    const search = searchTerm.trim().toLowerCase();

    const titleMatches = (item.title || "")
      .toLowerCase()
      .includes(search);

    const categoryMatches = (item.category || "")
      .toLowerCase()
      .includes(search);

    const searchMatches =
      search === "" || titleMatches || categoryMatches;

    return monthMatches && yearMatches && searchMatches;
  });

  // FILTERED SUMMARY
  const filteredIncome = filteredTransactions
    .filter((item) => item.transaction_type === "income")
    .reduce((total, item) => total + Number(item.amount), 0);

  const filteredExpense = filteredTransactions
    .filter((item) => item.transaction_type === "expense")
    .reduce((total, item) => total + Number(item.amount), 0);

  const filteredBalance = filteredIncome - filteredExpense;

  // AVAILABLE YEARS
  const years = [
    ...new Set(
      transactions.map((item) =>
        new Date(item.date + "T00:00:00").getFullYear()
      )
    ),
  ].sort((a, b) => b - a);

  // CATEGORY-WISE EXPENSE REPORT
  const categoryExpenses = filteredTransactions
    .filter((item) => item.transaction_type === "expense")
    .reduce((result, item) => {
      const categoryName = item.category || "Other";
      const expenseAmount = Number(item.amount);

      result[categoryName] =
        (result[categoryName] || 0) + expenseAmount;

      return result;
    }, {});

  // FORMAT CURRENCY
  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);

  // EXPORT TRANSACTIONS TO CSV
  const exportToCSV = () => {
    if (filteredTransactions.length === 0) {
      alert("No transactions available to export.");
      return;
    }

    const headers = [
      "Title",
      "Amount",
      "Type",
      "Category",
      "Description",
      "Date",
    ];

    const rows = filteredTransactions.map((item) => [
      item.title,
      item.amount,
      item.transaction_type,
      item.category,
      item.description || "",
      item.date,
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "expense-report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setSuccess("CSV report downloaded successfully!");
  };

  // RESET FILTERS
  const resetFilters = () => {
    setFilterMonth("all");
    setFilterYear("all");
    setSearchTerm("");
  };

  return (
    <div className={styles.container}>

      {/* HEADER */}
      <div className={styles.header}>
        <div>
          <h1>Expense Tracker 💰</h1>
          <p>Manage your income and expenses easily.</p>
        </div>
      </div>

      {/* FILTERS */}
      <div className={styles.filterSection}>
        <h3>Filter Transactions 📅</h3>

        <div className={styles.filterControls}>
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
          >
            <option value="all">All Months</option>
            <option value="1">January</option>
            <option value="2">February</option>
            <option value="3">March</option>
            <option value="4">April</option>
            <option value="5">May</option>
            <option value="6">June</option>
            <option value="7">July</option>
            <option value="8">August</option>
            <option value="9">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
            <option value="12">December</option>
          </select>

          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
          >
            <option value="all">All Years</option>

            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <button type="button" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <span>Total Income</span>
          <h2>{formatCurrency(filteredIncome)}</h2>
          <div className={styles.incomeIcon}>📈</div>
        </div>

        <div className={styles.summaryCard}>
          <span>Total Expenses</span>
          <h2>{formatCurrency(filteredExpense)}</h2>
          <div className={styles.expenseIcon}>📉</div>
        </div>

        <div className={styles.summaryCard}>
          <span>Available Balance</span>
          <h2>{formatCurrency(filteredBalance)}</h2>
          <div className={styles.balanceIcon}>💳</div>
        </div>
      </div>

      {/* CHARTS */}
      <ExpenseCharts transactions={filteredTransactions} />

      {/* CATEGORY REPORT */}
      <div className={styles.historyCard}>
        <h2>Category-wise Expense Report 📊</h2>

        {Object.keys(categoryExpenses).length === 0 ? (
          <p className={styles.message}>
            No expense records available for this selection.
          </p>
        ) : (
          <div className={styles.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Total Amount</th>
                  <th>Percentage</th>
                </tr>
              </thead>

              <tbody>
                {Object.entries(categoryExpenses)
                  .sort((a, b) => b[1] - a[1])
                  .map(([categoryName, categoryAmount]) => {
                    const percentage =
                      filteredExpense > 0
                        ? (categoryAmount / filteredExpense) * 100
                        : 0;

                    return (
                      <tr key={categoryName}>
                        <td>{categoryName}</td>
                        <td>{formatCurrency(categoryAmount)}</td>
                        <td>
                          <strong>
                            {percentage.toFixed(1)}%
                          </strong>

                          <div
                            style={{
                              height: "8px",
                              background: "#e5e7eb",
                              borderRadius: "10px",
                              marginTop: "6px",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${percentage}%`,
                                height: "100%",
                                background: "#4f46e5",
                                borderRadius: "10px",
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD TRANSACTION FORM */}
      <div className={styles.formCard}>
        <h2>
          {editingId ? "Edit Transaction" : "Add New Transaction"}
        </h2>

        {error && <p className={styles.error}>{error}</p>}
        {success && <p className={styles.success}>{success}</p>}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>Transaction Title</label>
              <input
                type="text"
                placeholder="e.g. Monthly Salary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label>Amount (₹)</label>
              <input
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0.01"
                step="0.01"
                required
              />
            </div>

            <div className={styles.field}>
              <label>Transaction Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>

            <div className={styles.field}>
              <label>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option value="">Select Category</option>
                <option value="Food">Food</option>
                <option value="Travel">Travel</option>
                <option value="Shopping">Shopping</option>
                <option value="Bills">Bills</option>
                <option value="Education">Education</option>
                <option value="Health">Health</option>
                <option value="Salary">Salary</option>
                <option value="Business">Business</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className={styles.field}>
              <label>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label>Description</label>
              <input
                type="text"
                placeholder="Optional description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.formActions}>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                ? "Update Transaction"
                : "Add Transaction"}
            </button>

            {editingId && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* TRANSACTION HISTORY */}
      <div className={styles.historyCard}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px",
          }}
        >
          <h2>Transaction History</h2>

          <button
            type="button"
            onClick={exportToCSV}
            style={{
              padding: "11px 18px",
              background: "#15803d",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            📥 Export CSV
          </button>
        </div>

        {/* SEARCH */}
        <div className={styles.field}>
          <label>Search Transactions</label>

          <input
            type="text"
            placeholder="Search by title or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {loading ? (
          <p className={styles.message}>
            Loading transactions...
          </p>
        ) : transactions.length === 0 ? (
          <p className={styles.message}>
            No transactions yet. Add your first transaction!
          </p>
        ) : filteredTransactions.length === 0 ? (
          <p className={styles.message}>
            No matching transactions found.
          </p>
        ) : (
          <div className={styles.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.title}</td>
                    <td>{transaction.category}</td>
                    <td>{transaction.date}</td>

                    <td>
                      <span
                        className={
                          transaction.transaction_type === "income"
                            ? styles.incomeBadge
                            : styles.expenseBadge
                        }
                      >
                        {transaction.transaction_type}
                      </span>
                    </td>

                    <td className={styles.amount}>
                      {transaction.transaction_type === "income"
                        ? "+"
                        : "-"}
                      {formatCurrency(Number(transaction.amount))}
                    </td>

                    <td>
                      <div className={styles.actionButtons}>
                        <button
                          className={styles.editButton}
                          onClick={() => handleEdit(transaction)}
                        >
                          Edit
                        </button>

                        <button
                          className={styles.deleteButton}
                          onClick={() => handleDelete(transaction.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

export default Expenses;
