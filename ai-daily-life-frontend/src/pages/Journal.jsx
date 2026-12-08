import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import styles from "./Journal.module.css";

const API_URL = "/api/journals/";

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const moods = [
  { value: "Happy", emoji: "😊" },
  { value: "Excited", emoji: "🤩" },
  { value: "Calm", emoji: "😌" },
  { value: "Sad", emoji: "😔" },
  { value: "Stressed", emoji: "😟" },
  { value: "Angry", emoji: "😠" },
];

function Journal() {
  const [journals, setJournals] = useState([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("");
  const [journalDate, setJournalDate] = useState(getToday());

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [filterMood, setFilterMood] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  // Fetch journals
  useEffect(() => {
    fetchJournals();
  }, []);

  const fetchJournals = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(API_URL);
      const data = response.data;

      setJournals(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      console.error("Journal loading error:", err);
      setError("Unable to load journals. Please check your login.");
    } finally {
      setLoading(false);
    }
  };

  // Word counter
  const wordCount = content.trim()
    ? content.trim().split(/\s+/).length
    : 0;

  // Statistics
  const totalWords = journals.reduce((total, journal) => {
    return total + (
      journal.content.trim()
        ? journal.content.trim().split(/\s+/).length
        : 0
    );
  }, 0);

  const moodCount = journals.reduce((total, journal) => {
    if (journal.mood) {
      total[journal.mood] = (total[journal.mood] || 0) + 1;
    }
    return total;
  }, {});

  const mostCommonMood = Object.entries(moodCount).sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0] || "Not available";

  const todayCount = journals.filter(
    (journal) => journal.journal_date === getToday()
  ).length;

  // Search, filter and sorting
  const filteredJournals = useMemo(() => {
    let result = [...journals];

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter(
        (journal) =>
          journal.title.toLowerCase().includes(query) ||
          journal.content.toLowerCase().includes(query)
      );
    }

    if (filterMood) {
      result = result.filter(
        (journal) => journal.mood === filterMood
      );
    }

    if (filterDate) {
      result = result.filter(
        (journal) => journal.journal_date === filterDate
      );
    }

    result.sort((a, b) => {
      const comparison = a.journal_date.localeCompare(b.journal_date);

      return sortOrder === "newest"
        ? -comparison
        : comparison;
    });

    return result;
  }, [journals, search, filterMood, filterDate, sortOrder]);

  // Reset form
  const resetForm = () => {
    setTitle("");
    setContent("");
    setMood("");
    setJournalDate(getToday());
    setEditingId(null);
    setError("");
  };

  // Create or update journal
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!title.trim() || !content.trim()) {
      setError("Please enter a title and journal content.");
      return;
    }

    if (!journalDate) {
      setError("Please select a journal date.");
      return;
    }

    const journalData = {
      title: title.trim(),
      content: content.trim(),
      mood,
      journal_date: journalDate,
    };

    try {
      setSaving(true);

      if (editingId) {
        await api.patch(
          `${API_URL}${editingId}/`,
          journalData
        );

        setSuccess("Journal updated successfully!");
      } else {
        await api.post(API_URL, journalData);

        setSuccess("Journal saved successfully!");
      }

      resetForm();
      await fetchJournals();
    } catch (err) {
      console.error("Journal saving error:", err);

      const detail = err.response?.data;
      setError(
        typeof detail === "string"
          ? detail
          : "Unable to save journal. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit journal
  const handleEdit = (journal) => {
    setEditingId(journal.id);
    setTitle(journal.title);
    setContent(journal.content);
    setMood(journal.mood || "");
    setJournalDate(journal.journal_date);

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete journal
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this journal?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`${API_URL}${id}/`);

      if (editingId === id) {
        resetForm();
      }

      setSuccess("Journal deleted successfully!");
      await fetchJournals();
    } catch (err) {
      console.error("Journal deletion error:", err);
      setError("Unable to delete journal.");
    }
  };

  // Export journals
  const exportJournals = () => {
    if (filteredJournals.length === 0) {
      setError("There are no journals to export.");
      return;
    }

    const text = filteredJournals.map((journal) => {
      return `
================================
${journal.title}
Date: ${journal.journal_date}
Mood: ${journal.mood || "Not selected"}

${journal.content}

================================
`;
    }).join("\n");

    const blob = new Blob([text], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "my-daily-journal.txt";
    link.click();

    URL.revokeObjectURL(url);
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setFilterMood("");
    setFilterDate("");
    setSortOrder("newest");
  };

  return (
    <div className={styles.journalPage}>

      {/* Header */}
      <div className={styles.header}>
        <div>
          <span className={styles.headerTag}>PERSONAL SPACE</span>
          <h1>My Daily Journal 📖</h1>
          <p>Capture your thoughts, memories and everyday moments.</p>
        </div>

        <button
          className={styles.exportBtn}
          onClick={exportJournals}
          type="button"
        >
          ↓ Export Journal
        </button>
      </div>

      {/* Statistics */}
      <div className={styles.statsGrid}>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>📚</span>
          <p>Total Journals</p>
          <h2>{journals.length}</h2>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>✍️</span>
          <p>Total Words</p>
          <h2>{totalWords.toLocaleString()}</h2>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>📅</span>
          <p>Today's Entries</p>
          <h2>{todayCount}</h2>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>😊</span>
          <p>Common Mood</p>
          <h2 className={styles.moodStat}>
            {mostCommonMood}
          </h2>
        </div>

      </div>

      {/* Messages */}
      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      {success && (
        <div className={styles.successMessage}>
          {success}
        </div>
      )}

      {/* Journal Form */}
      <div className={styles.formCard}>

        <div className={styles.sectionHeader}>
          <div>
            <h2>
              {editingId ? "✏️ Edit Journal" : "📝 Create New Journal"}
            </h2>
            <p>Take a moment to write about your day.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>

          <div className={styles.formGroup}>
            <label>Journal Title</label>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your journal a title..."
              maxLength={200}
            />
          </div>

          <div className={styles.formRow}>

            <div className={styles.formGroup}>
              <label>Journal Date</label>

              <input
                type="date"
                value={journalDate}
                onChange={(e) => setJournalDate(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>How are you feeling?</label>

              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
              >
                <option value="">Select your mood</option>

                {moods.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.emoji} {item.value}
                  </option>
                ))}
              </select>
            </div>

          </div>

          <div className={styles.formGroup}>
            <label>Your Thoughts</label>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write about your day, thoughts, achievements and experiences..."
              rows="8"
            />

            <div className={styles.wordCounter}>
              <span>{wordCount} words</span>
              <span>{content.length} characters</span>
            </div>
          </div>

          <div className={styles.formButtons}>

            <button
              type="submit"
              className={styles.saveBtn}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Journal"
                  : "Save Journal"}
            </button>

            {editingId && (
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={resetForm}
              >
                Cancel
              </button>
            )}

          </div>

        </form>
      </div>

      {/* Journal History */}
      <div className={styles.historySection}>

        <div className={styles.historyHeader}>
          <div>
            <h2>📖 Journal History</h2>
            <p>Explore your memories and previous entries.</p>
          </div>

          <span className={styles.entryCount}>
            {filteredJournals.length} Entries
          </span>
        </div>

        {/* Search and Filters */}
        <div className={styles.filterCard}>

          <input
            type="search"
            placeholder="🔍 Search journals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filterMood}
            onChange={(e) => setFilterMood(e.target.value)}
          >
            <option value="">All Moods</option>

            {moods.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <button
            type="button"
            className={styles.clearBtn}
            onClick={clearFilters}
          >
            Clear
          </button>

        </div>

        {/* Journal Entries */}
        {loading ? (
          <div className={styles.emptyState}>
            Loading your journals...
          </div>
        ) : filteredJournals.length === 0 ? (

          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📔</div>
            <h3>No journals found</h3>
            <p>Create a new journal or change your search filters.</p>
          </div>

        ) : (

          <div className={styles.journalGrid}>

            {filteredJournals.map((journal) => {

              const selectedMood = moods.find(
                (item) => item.value === journal.mood
              );

              return (
                <div
                  className={styles.journalCard}
                  key={journal.id}
                >

                  <div className={styles.cardTop}>
                    <span className={styles.cardDate}>
                      📅 {journal.journal_date}
                    </span>

                    <span className={styles.cardMood}>
                      {selectedMood
                        ? `${selectedMood.emoji} ${selectedMood.value}`
                        : "No mood"}
                    </span>
                  </div>

                  <h3>{journal.title}</h3>

                  <p className={styles.cardContent}>
                    {journal.content}
                  </p>

                  <div className={styles.cardFooter}>

                    <span>
                      {journal.content.trim()
                        ? journal.content.trim().split(/\s+/).length
                        : 0} words
                    </span>

                    <div className={styles.cardActions}>

                      <button
                        type="button"
                        className={styles.editBtn}
                        onClick={() => handleEdit(journal)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className={styles.deleteBtn}
                        onClick={() => handleDelete(journal.id)}
                      >
                        Delete
                      </button>

                    </div>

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

export default Journal;