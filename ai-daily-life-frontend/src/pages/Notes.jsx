import { useState, useEffect, useCallback, useMemo } from "react";
import api from "../services/api";
import styles from "./Notes.module.css";

function Notes() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedNote, setSelectedNote] = useState(null);

  const fetchNotes = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/api/notes/");

      setNotes(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (err) {
      console.error("Error fetching notes:", err);
      setError("Unable to load notes. Please check your Django server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  // Automatically hide success message
  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  // Word count
  const wordCount = useMemo(() => {
    return content.trim()
      ? content.trim().split(/\s+/).length
      : 0;
  }, [content]);

  // Create or update note
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("Please enter both title and note content.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        title: title.trim(),
        content: content.trim(),
      };

      if (editingId) {
        await api.patch(`/api/notes/${editingId}/`, payload);
        setSuccess("Your note has been updated successfully.");
      } else {
        await api.post("/api/notes/", payload);
        setSuccess("Your new note has been saved successfully.");
      }

      resetForm();
      await fetchNotes();
    } catch (err) {
      console.error("Error saving note:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to save note. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit note
  const editNote = (note) => {
    setTitle(note.title || "");
    setContent(note.content || "");
    setEditingId(note.id);
    setSelectedNote(null);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete note
  const deleteNote = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/api/notes/${id}/`);

      if (editingId === id) resetForm();
      if (selectedNote?.id === id) setSelectedNote(null);

      setSuccess("Note deleted successfully.");
      await fetchNotes();
    } catch (err) {
      console.error("Error deleting note:", err);
      setError("Unable to delete note. Please try again.");
    }
  };

  // Reset form
  const resetForm = () => {
    setTitle("");
    setContent("");
    setEditingId(null);
    setError("");
  };

  // Copy note
  const copyNote = async (note) => {
    try {
      await navigator.clipboard.writeText(
        `${note.title}\n\n${note.content}`
      );
      setSuccess("Note copied to clipboard.");
    } catch {
      setError("Unable to copy note. Check your browser permissions.");
    }
  };

  // Search and sort notes
  const filteredNotes = useMemo(() => {
    const query = search.toLowerCase().trim();

    const result = notes.filter((note) => {
      return (
        note.title?.toLowerCase().includes(query) ||
        note.content?.toLowerCase().includes(query)
      );
    });

    return result.sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at || 0).getTime();
      const dateB = new Date(b.updated_at || b.created_at || 0).getTime();

      if (sortBy === "oldest") return dateA - dateB;
      if (sortBy === "az") return (a.title || "").localeCompare(b.title || "");
      if (sortBy === "za") return (b.title || "").localeCompare(a.title || "");

      return dateB - dateA;
    });
  }, [notes, search, sortBy]);

  const totalWords = useMemo(() => {
    return notes.reduce((total, note) => {
      return total + (
        note.content?.trim()
          ? note.content.trim().split(/\s+/).length
          : 0
      );
    }, 0);
  }, [notes]);

  // Date formatting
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

  const getPreview = (text) => {
    if (!text) return "No content available.";
    return text.length > 180 ? `${text.slice(0, 180)}...` : text;
  };

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerBadge}>
            <span>✦</span> PERSONAL WORKSPACE
          </div>

          <h1>
            My <span>Notes</span>
          </h1>

          <p>
            Your personal space for ideas, knowledge, plans and inspiration.
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={fetchNotes}
          disabled={loading}
        >
          <span>↻</span> Refresh
        </button>
      </header>

      {/* Messages */}
      {error && (
        <div className={styles.error} role="alert">
          <span>⚠</span>
          {error}
          <button type="button" onClick={() => setError("")}>×</button>
        </div>
      )}

      {success && (
        <div className={styles.success} role="status">
          <span>✓</span> {success}
        </div>
      )}

      {/* Statistics */}
      <section className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📝</div>
          <div>
            <p>Total Notes</p>
            <h2>{notes.length}</h2>
            <span>Your saved knowledge</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🔍</div>
          <div>
            <p>Search Results</p>
            <h2>{filteredNotes.length}</h2>
            <span>Matching notes</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>📚</div>
          <div>
            <p>Total Words</p>
            <h2>{totalWords.toLocaleString()}</h2>
            <span>Words in your notes</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>✨</div>
          <div>
            <p>Latest Notes</p>
            <h2>{Math.min(notes.length, 5)}</h2>
            <span>Recently created</span>
          </div>
        </div>
      </section>

      {/* Create Note Workspace */}
      <section className={styles.workspace}>
        <div className={styles.formCard}>
          <div className={styles.formHeader}>
            <div>
              <span className={styles.sectionEyebrow}>
                {editingId ? "UPDATE YOUR CONTENT" : "YOUR IDEAS START HERE"}
              </span>

              <h2>
                {editingId ? "Edit your note" : "Create a new note"}
              </h2>

              <p>
                Write down something important before you forget it.
              </p>
            </div>

            <div className={styles.formIcon}>
              {editingId ? "✏️" : "✍️"}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label htmlFor="note-title">Note Title</label>

              <input
                id="note-title"
                type="text"
                placeholder="Give your note a meaningful title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                disabled={saving}
              />

              <span className={styles.fieldHint}>
                {title.length}/200 characters
              </span>
            </div>

            <div className={styles.field}>
              <label htmlFor="note-content">Your Content</label>

              <textarea
                id="note-content"
                placeholder="Start writing your thoughts, ideas, plans or important information..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={7}
                disabled={saving}
              />

              <div className={styles.contentFooter}>
                <span>{wordCount} words</span>
                <span>{content.length} characters</span>
              </div>
            </div>

            <div className={styles.formActions}>
              <button
                type="submit"
                className={styles.saveButton}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "✓ Update Note"
                  : "＋ Save Note"}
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

        {/* Writing Tips */}
        <aside className={styles.tipsCard}>
          <div className={styles.tipsIcon}>💡</div>
          <span className={styles.sectionEyebrow}>SMART WRITING</span>
          <h3>Make your notes useful.</h3>
          <p>
            A few simple habits can help you keep your knowledge organized.
          </p>

          <div className={styles.tipItem}>
            <span>01</span>
            <div>
              <strong>Use clear titles</strong>
              <p>Make your notes easy to find later.</p>
            </div>
          </div>

          <div className={styles.tipItem}>
            <span>02</span>
            <div>
              <strong>Keep ideas together</strong>
              <p>Write related information in one note.</p>
            </div>
          </div>

          <div className={styles.tipItem}>
            <span>03</span>
            <div>
              <strong>Review regularly</strong>
              <p>Update old notes when information changes.</p>
            </div>
          </div>

          <div className={styles.tipsFooter}>
            ✦ Your ideas deserve a place.
          </div>
        </aside>
      </section>

      {/* Notes Section */}
      <section className={styles.notesSection}>
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionEyebrow}>YOUR COLLECTION</span>
            <h2>All Notes</h2>
            <p>Explore and manage everything you have saved.</p>
          </div>

          <div className={styles.noteCount}>
            {filteredNotes.length} NOTES
          </div>
        </div>

        {/* Search and Sort */}
        <div className={styles.toolbar}>
          <div className={styles.searchWrapper}>
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search your notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <select
            className={styles.sortSelect}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort notes"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="az">Title A - Z</option>
            <option value="za">Title Z - A</option>
          </select>
        </div>

        {/* Notes */}
        {loading ? (
          <div className={styles.emptyState}>
            <div className={styles.loader}></div>
            <h3>Loading your workspace...</h3>
            <p>Getting your saved notes ready.</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📂</div>
            <h3>{search ? "No matching notes" : "Your workspace is empty"}</h3>
            <p>
              {search
                ? "Try another search keyword."
                : "Create your first note and start organizing your ideas."}
            </p>

            {search && (
              <button
                type="button"
                className={styles.emptyButton}
                onClick={() => setSearch("")}
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className={styles.notesGrid}>
            {filteredNotes.map((note, index) => (
              <article className={styles.noteCard} key={note.id}>
                <div className={styles.noteTop}>
                  <div className={styles.noteIcon}>
                    {index % 4 === 0
                      ? "📘"
                      : index % 4 === 1
                      ? "💡"
                      : index % 4 === 2
                      ? "📄"
                      : "✦"}
                  </div>

                  <span className={styles.noteNumber}>
                    NOTE {String(index + 1).padStart(2, "0")}
                  </span>

                  <button
                    type="button"
                    className={styles.moreButton}
                    onClick={() => setSelectedNote(note)}
                    aria-label="View note"
                  >
                    ↗
                  </button>
                </div>

                <h3>{note.title}</h3>

                <p className={styles.notePreview}>
                  {getPreview(note.content)}
                </p>

                <div className={styles.noteMeta}>
                  <span>◷ {formatDate(note.updated_at || note.created_at)}</span>
                  <span>
                    {note.content?.trim()
                      ? note.content.trim().split(/\s+/).length
                      : 0}{" "}
                    words
                  </span>
                </div>

                <div className={styles.noteActions}>
                  <button
                    type="button"
                    className={styles.viewButton}
                    onClick={() => setSelectedNote(note)}
                  >
                    View Note
                  </button>

                  <button
                    type="button"
                    className={styles.iconButton}
                    onClick={() => editNote(note)}
                    title="Edit note"
                    aria-label="Edit note"
                  >
                    ✏️
                  </button>

                  <button
                    type="button"
                    className={styles.iconButton}
                    onClick={() => copyNote(note)}
                    title="Copy note"
                    aria-label="Copy note"
                  >
                    📋
                  </button>

                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => deleteNote(note.id)}
                    title="Delete note"
                    aria-label="Delete note"
                  >
                    🗑️
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Note Preview Modal */}
      {selectedNote && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedNote(null)}
        >
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.sectionEyebrow}>NOTE PREVIEW</span>
                <h2 id="preview-title">{selectedNote.title}</h2>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setSelectedNote(null)}
                aria-label="Close preview"
              >
                ×
              </button>
            </div>

            <div className={styles.modalDate}>
              Last updated:{" "}
              {formatDate(selectedNote.updated_at || selectedNote.created_at)}
            </div>

            <div className={styles.modalContent}>
              {selectedNote.content}
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.saveButton}
                onClick={() => editNote(selectedNote)}
              >
                ✏️ Edit Note
              </button>

              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => copyNote(selectedNote)}
              >
                📋 Copy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Notes;