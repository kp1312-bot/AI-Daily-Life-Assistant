import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import styles from "./DailyRoutine.module.css";

const categories = [
  "Productivity",
  "Study",
  "Fitness",
  "Career",
  "Personal Development",
  "Balanced Lifestyle",
];

const goalSuggestions = [
  "Improve my programming skills and become a Python developer",
  "Prepare for IT interviews and improve communication",
  "Build a healthy daily fitness routine",
  "Learn English and improve my speaking skills",
  "Manage my time and become more productive",
  "Learn React and Django through daily practice",
];

function DailyRoutine() {
  const [goal, setGoal] = useState("");
  const [category, setCategory] = useState("Productivity");
  const [hours, setHours] = useState("8");
  const [wakeTime, setWakeTime] = useState("06:00");
  const [sleepTime, setSleepTime] = useState("22:00");

  const [routine, setRoutine] = useState("");
  const [history, setHistory] = useState([]);
  const [selectedRoutine, setSelectedRoutine] = useState(null);

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch saved routine history
  const fetchHistory = useCallback(async () => {
    try {
      const response = await api.get("/api/daily-routines/");

      setHistory(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (err) {
      console.error("History error:", err);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Automatically hide success message
  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => setSuccess(""), 3500);
    return () => clearTimeout(timer);
  }, [success]);

  // Generate AI routine
  const generateRoutine = async (e) => {
    e.preventDefault();

    if (!goal.trim()) {
      setError("Please enter your goal first.");
      return;
    }

    if (wakeTime === sleepTime) {
      setError("Wake-up time and sleep time cannot be the same.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");
      setRoutine("");
      setSelectedRoutine(null);

      const fullGoal = `
Create a realistic, detailed and personalized daily routine.

MY GOAL:
${goal.trim()}

CATEGORY:
${category}

AVAILABLE PRODUCTIVE HOURS:
${hours} hours

WAKE-UP TIME:
${wakeTime}

SLEEP TIME:
${sleepTime}

INSTRUCTIONS:
1. Create a practical timetable from wake-up to sleep.
2. Include exact time slots.
3. Include breaks and meal times.
4. Include exercise and personal development.
5. Give priority to my main goal.
6. Include learning and practice sessions if relevant.
7. Avoid unrealistic schedules.
8. Include a short morning and evening routine.
9. Add practical tips to stay consistent.
10. Make the response easy to read using headings and bullet points.

Create the best possible daily routine for me.
`;

      const response = await api.post("/daily-routine/", {
        goal: fullGoal,
      });

      const generatedRoutine =
        response.data.routine ||
        response.data.routine_plan ||
        response.data.response;

      if (!generatedRoutine) {
        throw new Error("The AI did not return a routine. Please try again.");
      }

      setRoutine(generatedRoutine);
      setSuccess("Your personalized daily routine is ready!");

      await fetchHistory();

    } catch (err) {
      console.error("Routine generation error:", err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.message ||
        "Unable to generate your routine. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Use a quick suggestion
  const selectSuggestion = (suggestion) => {
    setGoal(suggestion);
    setError("");
  };

  // Copy routine
  const copyRoutine = async (text) => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setSuccess("Routine copied successfully!");
    } catch {
      setError("Unable to copy. Please check browser permissions.");
    }
  };

  // Open saved routine
  const viewHistory = (item) => {
    setSelectedRoutine(item);
    setRoutine(item.routine_plan || "");
    setError("");
  };

  // Start a new routine
  const createNewRoutine = () => {
    setRoutine("");
    setSelectedRoutine(null);
    setGoal("");
    setError("");
    setSuccess("");
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "Recently created";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Recently created";
    }

    return parsedDate.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // Remove markdown symbols for simple display
  const renderRoutine = (text) => {
    return text.split("\n").map((line, index) => {
      const trimmed = line.trim();

      if (!trimmed) {
        return <div key={index} className={styles.lineSpace} />;
      }

      const isHeading =
        trimmed.startsWith("#") ||
        (trimmed.startsWith("**") && trimmed.endsWith("**"));

      const cleanText = trimmed
        .replace(/^#{1,6}\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/^[-*]\s*/, "• ");

      return isHeading ? (
        <h3 key={index} className={styles.routineHeading}>
          {cleanText}
        </h3>
      ) : (
        <p key={index} className={styles.routineLine}>
          {cleanText}
        </p>
      );
    });
  };

  const displayedRoutine = routine;

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.header}>
        <div>
          <div className={styles.headerBadge}>
            ✦ AI POWERED PLANNING
          </div>

          <h1>
            Daily <span>Routine</span>
          </h1>

          <p>
            Build better habits, organize your time and achieve your goals
            with your personal AI planner.
          </p>
        </div>

        <button
          type="button"
          className={styles.newButton}
          onClick={createNewRoutine}
        >
          ＋ New Routine
        </button>
      </header>

      {/* Alerts */}
      {error && (
        <div className={styles.error} role="alert">
          ⚠ {error}
          <button type="button" onClick={() => setError("")}>×</button>
        </div>
      )}

      {success && (
        <div className={styles.success} role="status">
          ✓ {success}
        </div>
      )}

      {/* Statistics */}
      <section className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📅</div>
          <div>
            <span>Saved Routines</span>
            <h2>{history.length}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>⏰</div>
          <div>
            <span>Daily Hours</span>
            <h2>{hours} hrs</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🎯</div>
          <div>
            <span>Selected Goal</span>
            <h2 className={styles.categoryValue}>{category}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🤖</div>
          <div>
            <span>AI Planner</span>
            <h2 className={styles.activeStatus}>Ready</h2>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <section className={styles.workspace}>
        {/* Form */}
        <div className={styles.formCard}>
          <div className={styles.formHeader}>
            <div>
              <span className={styles.sectionEyebrow}>
                PERSONALIZED PLANNING
              </span>
              <h2>Create Your Daily Plan</h2>
              <p>Tell AI about your goals and daily schedule.</p>
            </div>

            <div className={styles.formIcon}>✨</div>
          </div>

          <form onSubmit={generateRoutine}>
            {/* Goal */}
            <div className={styles.field}>
              <label htmlFor="routine-goal">
                What do you want to achieve?
              </label>

              <textarea
                id="routine-goal"
                rows={4}
                placeholder="Example: I want to become a Python full-stack developer and improve my communication skills..."
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* Suggestions */}
            <div className={styles.suggestions}>
              <span>Quick ideas:</span>

              <div className={styles.suggestionList}>
                {goalSuggestions.map((suggestion, index) => (
                  <button
                    type="button"
                    key={index}
                    onClick={() => selectSuggestion(suggestion)}
                    disabled={loading}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div className={styles.field}>
              <label htmlFor="routine-category">
                Select Your Category
              </label>

              <select
                id="routine-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={loading}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Available Hours */}
            <div className={styles.field}>
              <label htmlFor="routine-hours">
                Available Productive Hours
              </label>

              <select
                id="routine-hours"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                disabled={loading}
              >
                <option value="2">2 Hours</option>
                <option value="3">3 Hours</option>
                <option value="4">4 Hours</option>
                <option value="5">5 Hours</option>
                <option value="6">6 Hours</option>
                <option value="7">7 Hours</option>
                <option value="8">8 Hours</option>
                <option value="9">9 Hours</option>
                <option value="10">10 Hours</option>
              </select>
            </div>

            {/* Time Settings */}
            <div className={styles.timeGrid}>
              <div className={styles.field}>
                <label htmlFor="wake-time">🌅 Wake-up Time</label>
                <input
                  id="wake-time"
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="sleep-time">🌙 Sleep Time</label>
                <input
                  id="sleep-time"
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Generate */}
            <button
              type="submit"
              className={styles.generateButton}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className={styles.buttonSpinner}></span>
                  Creating Your AI Routine...
                </>
              ) : (
                <>✦ Generate My Daily Routine</>
              )}
            </button>
          </form>
        </div>

        {/* Information Card */}
        <aside className={styles.infoCard}>
          <div className={styles.infoIcon}>🧠</div>

          <span className={styles.sectionEyebrow}>
            YOUR PERSONAL AI PLANNER
          </span>

          <h2>Make every day count.</h2>

          <p>
            A good routine helps you use your time better, develop useful
            habits and stay focused on what matters.
          </p>

          <div className={styles.infoFeature}>
            <span>✓</span>
            Personalized timetable
          </div>

          <div className={styles.infoFeature}>
            <span>✓</span>
            Balanced breaks and activities
          </div>

          <div className={styles.infoFeature}>
            <span>✓</span>
            Goal-focused planning
          </div>

          <div className={styles.infoFeature}>
            <span>✓</span>
            Saved routine history
          </div>

          <div className={styles.infoFooter}>
            ✦ Small steps create big results.
          </div>
        </aside>
      </section>

      {/* Generated Routine */}
      {(displayedRoutine || loading) && (
        <section className={styles.resultSection}>
          <div className={styles.resultHeader}>
            <div>
              <span className={styles.sectionEyebrow}>
                YOUR PERSONALIZED PLAN
              </span>
              <h2>AI Generated Routine</h2>
              <p>Your daily plan, created around your goals.</p>
            </div>

            {displayedRoutine && (
              <div className={styles.resultActions}>
                <button
                  type="button"
                  className={styles.copyButton}
                  onClick={() => copyRoutine(displayedRoutine)}
                >
                  📋 Copy
                </button>

                <button
                  type="button"
                  className={styles.copyButton}
                  onClick={() => window.print()}
                >
                  🖨 Print
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className={styles.loadingCard}>
              <div className={styles.aiLoader}>✦</div>
              <h3>AI is planning your day...</h3>
              <p>Creating a personalized schedule based on your goals.</p>
              <div className={styles.loadingBar}>
                <span></span>
              </div>
            </div>
          ) : (
            <div className={styles.routineResult}>
              {renderRoutine(displayedRoutine)}
            </div>
          )}
        </section>
      )}

      {/* Routine History */}
      <section className={styles.historySection}>
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionEyebrow}>
              YOUR SAVED PLANS
            </span>
            <h2>Routine History</h2>
            <p>View your previously generated daily routines.</p>
          </div>

          <span className={styles.historyCount}>
            {history.length} SAVED
          </span>
        </div>

        {historyLoading ? (
          <div className={styles.emptyState}>
            Loading your routine history...
          </div>
        ) : history.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📅</div>
            <h3>No saved routines yet</h3>
            <p>Generate your first AI routine to see it here.</p>
          </div>
        ) : (
          <div className={styles.historyGrid}>
            {history.map((item) => (
              <article className={styles.historyCard} key={item.id}>
                <div className={styles.historyTop}>
                  <span className={styles.historyIcon}>📋</span>
                  <span className={styles.historyDate}>
                    {formatDate(item.created_at)}
                  </span>
                </div>

                <h3>{item.user_goal || "Personal Daily Routine"}</h3>

                <p>
                  {(item.routine_plan || "").slice(0, 140)}
                  {item.routine_plan?.length > 140 ? "..." : ""}
                </p>

                <button
                  type="button"
                  className={styles.viewButton}
                  onClick={() => viewHistory(item)}
                >
                  View Routine →
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Selected Routine Modal */}
      {selectedRoutine && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedRoutine(null)}
        >
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.sectionEyebrow}>
                  SAVED ROUTINE
                </span>
                <h2>Previous Daily Plan</h2>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setSelectedRoutine(null)}
              >
                ×
              </button>
            </div>

            <p className={styles.modalDate}>
              Created: {formatDate(selectedRoutine.created_at)}
            </p>

            <div className={styles.modalContent}>
              {renderRoutine(selectedRoutine.routine_plan || "")}
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.copyButton}
                onClick={() =>
                  copyRoutine(selectedRoutine.routine_plan || "")
                }
              >
                📋 Copy Routine
              </button>

              <button
                type="button"
                className={styles.viewButton}
                onClick={() => setSelectedRoutine(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DailyRoutine;