import { useState, useEffect, useRef, useCallback } from "react";
import api from "../services/api";
import styles from "./AIChat.module.css";

const suggestions = [
  {
    icon: "💻",
    title: "Learn programming",
    prompt: "Create a beginner-friendly Python learning plan.",
  },
  {
    icon: "📅",
    title: "Plan my day",
    prompt: "Help me create a productive daily routine.",
  },
  {
    icon: "✍️",
    title: "Improve English",
    prompt: "Teach me five useful English sentences for daily life.",
  },
  {
    icon: "💡",
    title: "Generate ideas",
    prompt: "Give me five useful AI project ideas for my portfolio.",
  },
];

const ACCEPTED_FILES =
  ".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.csv";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function AIChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  // Fetch chat history
  const fetchHistory = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/chat/");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      const formattedMessages = data
        .slice()
        .reverse()
        .flatMap((item) => {
          const conversation = [];

          if (item.user_message) {
            conversation.push({
              id: `${item.id}-user`,
              role: "user",
              content: item.user_message,
              created_at: item.created_at,
            });
          }

          if (item.ai_response) {
            conversation.push({
              id: `${item.id}-ai`,
              role: "assistant",
              content: item.ai_response,
              created_at: item.created_at,
            });
          }

          return conversation;
        });

      setMessages(formattedMessages);
    } catch (err) {
      console.error("Chat history error:", err);
      setError("Unable to load chat history.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Auto scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  // Select files
  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    setError("");

    const validFiles = [];

    for (const file of files) {
      const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

      const allowed = [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "pdf",
        "docx",
        "xlsx",
        "csv",
      ];

      if (!allowed.includes(extension)) {
        setError(`${file.name} is not a supported file.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name} is larger than 10 MB.`);
        continue;
      }

      validFiles.push(file);
    }

    setSelectedFiles((previous) => {
      const combined = [...previous, ...validFiles];

      const uniqueFiles = combined.filter(
        (file, index, array) =>
          array.findIndex(
            (item) =>
              item.name === file.name &&
              item.size === file.size &&
              item.lastModified === file.lastModified
          ) === index
      );

      if (uniqueFiles.length > 5) {
        setError("You can upload a maximum of 5 files.");
        return uniqueFiles.slice(0, 5);
      }

      return uniqueFiles;
    });

    event.target.value = "";
  };

  // Remove selected file
  const removeFile = (index) => {
    setSelectedFiles((previous) =>
      previous.filter((_, fileIndex) => fileIndex !== index)
    );
  };

  // Send message and attachments
  const sendMessage = async (message = input) => {
    const text = message.trim();

    if ((!text && selectedFiles.length === 0) || loading) {
      return;
    }

    const temporaryId = `temp-${Date.now()}`;

    const displayText =
      text ||
      `Please analyze these attached files: ${selectedFiles
        .map((file) => file.name)
        .join(", ")}`;

    const userMessage = {
      id: temporaryId,
      role: "user",
      content: displayText,
      created_at: new Date().toISOString(),
    };

    setMessages((previous) => [...previous, userMessage]);

    setInput("");
    setLoading(true);
    setError("");

    const filesToSend = [...selectedFiles];
    setSelectedFiles([]);

    try {
      const formData = new FormData();

      formData.append("user_message", text);

      filesToSend.forEach((file) => {
        formData.append("files", file);
      });

      const response = await api.post("/chat/", formData);

      const data = response.data;

      const aiText =
        data.ai_response ||
        data.response ||
        data.message ||
        data.reply;

      if (!aiText) {
        throw new Error("The AI response was empty.");
      }

      const aiMessage = {
        id: data.id ? `${data.id}-ai` : `ai-${Date.now()}`,
        role: "assistant",
        content: aiText,
        created_at: data.created_at || new Date().toISOString(),
      };

      setMessages((previous) => [...previous, aiMessage]);
    } catch (err) {
      console.error("AI chat error:", err);

      setSelectedFiles((previous) => [
        ...filesToSend,
        ...previous,
      ].slice(0, 5));

      setError(
        err.response?.data?.error ||
        err.message ||
        "Unable to get an AI response. Please try again."
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  // Clear chat
  const clearChat = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete your entire chat history?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete("/chat/");
      setMessages([]);
      setSelectedFiles([]);
    } catch (err) {
      console.error("Clear chat error:", err);
      setError("Unable to clear chat history.");
    }
  };

  // Copy AI response
  const copyMessage = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);

      setTimeout(() => {
        setCopiedId(null);
      }, 1800);
    } catch (err) {
      console.error("Copy error:", err);
      setError("Unable to copy message.");
    }
  };

  // Enter to send
  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  // Format time
  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // File icon
  const getFileIcon = (filename) => {
    const extension = filename.split(".").pop().toLowerCase();

    if (["jpg", "jpeg", "png", "webp"].includes(extension)) {
      return "🖼️";
    }

    if (extension === "pdf") return "📕";
    if (extension === "docx") return "📘";
    if (extension === "xlsx") return "📊";
    if (extension === "csv") return "📄";

    return "📎";
  };

  return (
    <div className={styles.aiChatContainer}>

      {/* Header */}
      <div className={styles.aiChatHeader}>
        <div className={styles.headerInfo}>
          <div className={styles.aiAvatar}>✦</div>

          <div>
            <h1>AI Assistant</h1>
            <p>
              <span className={styles.onlineDot}></span>
              Powered by Gemini AI
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={fetchHistory}
            className={styles.headerButton}
            disabled={loading || historyLoading}
          >
            ↻ Refresh
          </button>

          <button
            type="button"
            onClick={clearChat}
            className={styles.clearChatBtn}
            disabled={loading || messages.length === 0}
          >
            🗑 Clear Chat
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className={styles.chatBox}>
        {historyLoading ? (
          <div className={styles.welcomeMessage}>
            <div className={styles.largeAiAvatar}>✦</div>
            <h2>Loading your conversations...</h2>
          </div>
        ) : messages.length === 0 ? (
          <div className={styles.welcomeMessage}>
            <div className={styles.largeAiAvatar}>✦</div>

            <h2>How can I help you today?</h2>

            <p>
              Ask me anything. Upload images and documents
              for AI analysis, or ask me to help you learn and plan.
            </p>

            <div className={styles.suggestionGrid}>
              {suggestions.map((item) => (
                <button
                  type="button"
                  key={item.title}
                  className={styles.suggestionCard}
                  onClick={() => sendMessage(item.prompt)}
                  disabled={loading}
                >
                  <span>{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>{item.prompt}</small>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.chatConversation}>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`${styles.chatMessage} ${
                  message.role === "user"
                    ? styles.userMessage
                    : styles.aiMessage
                }`}
              >
                <div className={styles.messageAvatar}>
                  {message.role === "user" ? "👤" : "✦"}
                </div>

                <div className={styles.messageContent}>
                  <div className={styles.messageTop}>
                    <strong>
                      {message.role === "user"
                        ? "You"
                        : "AI Assistant"}
                    </strong>

                    <span>{formatTime(message.created_at)}</span>
                  </div>

                  <div className={styles.messageText}>
                    {message.content}
                  </div>

                  {message.role === "assistant" && (
                    <button
                      type="button"
                      className={styles.copyButton}
                      onClick={() => copyMessage(message)}
                    >
                      {copiedId === message.id
                        ? "✓ Copied"
                        : "▢ Copy"}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className={styles.typingIndicator}>
                <div className={styles.messageAvatar}>✦</div>

                <div className={styles.typingBubble}>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <small>AI is analyzing your message...</small>
              </div>
            )}

            <div ref={bottomRef}></div>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className={styles.chatError} role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            ✕
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className={styles.chatInputArea}>

        {/* Selected Files */}
        {selectedFiles.length > 0 && (
          <div className={styles.attachmentPreview}>
            {selectedFiles.map((file, index) => (
              <div
                className={styles.attachmentItem}
                key={`${file.name}-${index}`}
              >
                <span className={styles.attachmentIcon}>
                  {getFileIcon(file.name)}
                </span>

                <div className={styles.attachmentDetails}>
                  <strong>{file.name}</strong>
                  <small>
                    {(file.size / 1024).toFixed(1)} KB
                  </small>
                </div>

                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  disabled={loading}
                  aria-label={`Remove ${file.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Text Input */}
        <textarea
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message your AI assistant..."
          rows={2}
          disabled={loading || historyLoading}
        />

        {/* Attachment and Send Buttons */}
        <div className={styles.inputActions}>

          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_FILES}
            multiple
            onChange={handleFileChange}
            hidden
          />

          <button
            type="button"
            className={styles.attachButton}
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || historyLoading}
          >
            📎 Attach files
          </button>

          <span className={styles.fileHint}>
            Images, PDF, DOCX, XLSX, CSV · Max 10 MB each
          </span>

          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={
              (!input.trim() && selectedFiles.length === 0) ||
              loading ||
              historyLoading
            }
            className={styles.sendButton}
            aria-label="Send message"
          >
            {loading ? "..." : "➤"}
          </button>
        </div>

        <p>
          AI can make mistakes. Verify important information.
          Press Enter to send.
        </p>
      </div>
    </div>
  );
}

export default AIChat;