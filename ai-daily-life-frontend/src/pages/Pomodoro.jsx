import React, { useEffect, useRef, useState } from "react";
import styles from "./Pomodoro.module.css";

const MODES = {
  focus: { label: "Focus Time", minutes: 25 },
  short: { label: "Short Break", minutes: 5 },
  long: { label: "Long Break", minutes: 15 },
};

// Create a fallback key from the token if the user ID is unavailable.
const hashToken = (token) => {
  let hash = 0;

  for (let i = 0; i < token.length; i++) {
    hash = (hash * 31 + token.charCodeAt(i)) | 0;
  }

  return `token_${Math.abs(hash)}`;
};

// Get the logged-in user's unique storage key.
const getPomodoroUserKey = () => {
  const token = localStorage.getItem("access_token");

  if (!token) return "guest";

  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) return hashToken(token);

    const base64 = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const payload = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))
    );

    const userId =
      payload.user_id ??
      payload.userId ??
      payload.user ??
      payload.sub;

    return userId ? String(userId) : hashToken(token);
  } catch {
    return hashToken(token);
  }
};

const getTodaySessions = (storageKey) => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(storageKey) || "{}"
    );

    return saved.date === new Date().toDateString()
      ? Number(saved.count) || 0
      : 0;
  } catch {
    return 0;
  }
};

function Pomodoro() {
  const [userKey, setUserKey] = useState(getPomodoroUserKey);

  const dailyStorageKey = `pomodoroDailySessions_user_${userKey}`;
  const totalStorageKey = `pomodoroTotalSessions_user_${userKey}`;

  const [mode, setMode] = useState("focus");
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  const [sessions, setSessions] = useState(0);
  const [todaySessions, setTodaySessions] = useState(() =>
    getTodaySessions(dailyStorageKey)
  );

  const [totalSessions, setTotalSessions] = useState(() =>
    Number(localStorage.getItem(totalStorageKey)) || 0
  );

  const [customFocus, setCustomFocus] = useState(25);
  const [customShort, setCustomShort] = useState(5);
  const [customLong, setCustomLong] = useState(15);

  const [soundEnabled, setSoundEnabled] = useState(true);

  const modeRef = useRef(mode);
  const soundRef = useRef(soundEnabled);
  const userKeyRef = useRef(userKey);

  const currentMode = MODES[mode];

  const durations = {
    focus: customFocus,
    short: customShort,
    long: customLong,
  };

  const currentDuration = durations[mode];

  // Keep refs updated with the latest values.
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  // Detect account changes.
  useEffect(() => {
    const checkUser = () => {
      const newUserKey = getPomodoroUserKey();

      if (newUserKey !== userKeyRef.current) {
        userKeyRef.current = newUserKey;

        setUserKey(newUserKey);
        setIsRunning(false);
        setMode("focus");
        setTimeLeft(25 * 60);
        setSessions(0);
      }
    };

    window.addEventListener("storage", checkUser);

    const interval = setInterval(checkUser, 1000);

    return () => {
      window.removeEventListener("storage", checkUser);
      clearInterval(interval);
    };
  }, []);

  // Load the selected user's statistics.
  useEffect(() => {
    setTodaySessions(getTodaySessions(dailyStorageKey));

    setTotalSessions(
      Number(localStorage.getItem(totalStorageKey)) || 0
    );
  }, [dailyStorageKey, totalStorageKey]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const playNotification = () => {
    if (soundRef.current) {
      try {
        const AudioContext =
          window.AudioContext || window.webkitAudioContext;

        if (AudioContext) {
          const audioContext = new AudioContext();
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();

          oscillator.connect(gain);
          gain.connect(audioContext.destination);

          oscillator.frequency.value = 800;
          gain.gain.value = 0.15;

          oscillator.start();

          setTimeout(() => {
            oscillator.stop();
            audioContext.close();
          }, 500);
        }
      } catch (error) {
        console.log("Sound unavailable:", error);
      }
    }

    if (
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      new Notification("Pomodoro Timer", {
        body: `${MODES[modeRef.current].label} completed!`,
      });
    }
  };

  // Save completed focus sessions.
  const completeSession = () => {
    setIsRunning(false);
    playNotification();

    if (modeRef.current === "focus") {
      setSessions((previous) => previous + 1);

      setTodaySessions((previous) => {
        const updated = previous + 1;

        localStorage.setItem(
          dailyStorageKey,
          JSON.stringify({
            date: new Date().toDateString(),
            count: updated,
          })
        );

        return updated;
      });

      setTotalSessions((previous) => {
        const updated = previous + 1;

        localStorage.setItem(
          totalStorageKey,
          String(updated)
        );

        return updated;
      });
    }
  };

  // Timer countdown.
  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning]);

  // Complete the session when the timer reaches zero.
  useEffect(() => {
    if (isRunning && timeLeft === 0) {
      completeSession();
    }
  }, [timeLeft, isRunning]);

  const changeMode = (newMode) => {
    setIsRunning(false);
    setMode(newMode);
    setTimeLeft(durations[newMode] * 60);
  };

  const startTimer = () => {
    if (timeLeft <= 0) {
      setTimeLeft(currentDuration * 60);
    }

    setIsRunning(true);
  };

  const pauseTimer = () => {
    setIsRunning(false);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(currentDuration * 60);
  };

  const requestNotifications = async () => {
    if (!("Notification" in window)) {
      alert("Your browser does not support notifications.");
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      alert("Notifications enabled!");
    } else {
      alert("Notification permission was not granted.");
    }
  };

  const updateCustomTime = (selectedMode, value) => {
    const minutes = Math.max(
      1,
      Math.min(120, Number(value) || 1)
    );

    if (selectedMode === "focus") {
      setCustomFocus(minutes);
    } else if (selectedMode === "short") {
      setCustomShort(minutes);
    } else {
      setCustomLong(minutes);
    }

    if (mode === selectedMode && !isRunning) {
      setTimeLeft(minutes * 60);
    }
  };

  const totalSeconds = currentDuration * 60;

  const progress = Math.min(
    100,
    Math.max(
      0,
      ((totalSeconds - timeLeft) / totalSeconds) * 100
    )
  );

  const circumference = 2 * Math.PI * 110;

  const strokeOffset =
    circumference - (progress / 100) * circumference;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>🍅 Pomodoro Timer</h1>
        <p>
          Focus on your work, take breaks, and build productive habits.
        </p>
      </div>

      <div className={styles.summary}>
        <div className={styles.statCard}>
          <span>🎯</span>
          <h3>Today's Sessions</h3>
          <h2>{todaySessions}</h2>
        </div>

        <div className={styles.statCard}>
          <span>🔥</span>
          <h3>Current Sessions</h3>
          <h2>{sessions}</h2>
        </div>

        <div className={styles.statCard}>
          <span>🏆</span>
          <h3>Total Sessions</h3>
          <h2>{totalSessions}</h2>
        </div>
      </div>

      <div className={styles.timerCard}>
        <div className={styles.modeButtons}>
          <button
            className={mode === "focus" ? styles.activeMode : ""}
            onClick={() => changeMode("focus")}
          >
            Focus
          </button>

          <button
            className={mode === "short" ? styles.activeMode : ""}
            onClick={() => changeMode("short")}
          >
            Short Break
          </button>

          <button
            className={mode === "long" ? styles.activeMode : ""}
            onClick={() => changeMode("long")}
          >
            Long Break
          </button>
        </div>

        <div className={styles.timerCircle}>
          <svg viewBox="0 0 240 240">
            <circle
              className={styles.circleBackground}
              cx="120"
              cy="120"
              r="110"
            />

            <circle
              className={styles.circleProgress}
              cx="120"
              cy="120"
              r="110"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
            />
          </svg>

          <div className={styles.timerContent}>
            <span>{currentMode.label}</span>
            <h2>{formatTime(timeLeft)}</h2>
            <p>
              {isRunning ? "Stay focused!" : "Ready when you are"}
            </p>
          </div>
        </div>

        <div className={styles.timerButtons}>
          {!isRunning ? (
            <button onClick={startTimer}>▶ Start</button>
          ) : (
            <button onClick={pauseTimer}>⏸ Pause</button>
          )}

          <button onClick={resetTimer}>↻ Reset</button>
        </div>

        <p className={styles.sessionInfo}>
          Completed focus sessions: {sessions}
        </p>
      </div>

      <div className={styles.settingsCard}>
        <h2>⚙️ Timer Settings</h2>

        <div className={styles.settingsGrid}>
          <div>
            <label>Focus Minutes</label>
            <input
              type="number"
              min="1"
              max="120"
              value={customFocus}
              disabled={isRunning}
              onChange={(e) =>
                updateCustomTime("focus", e.target.value)
              }
            />
          </div>

          <div>
            <label>Short Break Minutes</label>
            <input
              type="number"
              min="1"
              max="120"
              value={customShort}
              disabled={isRunning}
              onChange={(e) =>
                updateCustomTime("short", e.target.value)
              }
            />
          </div>

          <div>
            <label>Long Break Minutes</label>
            <input
              type="number"
              min="1"
              max="120"
              value={customLong}
              disabled={isRunning}
              onChange={(e) =>
                updateCustomTime("long", e.target.value)
              }
            />
          </div>
        </div>

        <div className={styles.soundSetting}>
          <label>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
            />
            Enable completion sound
          </label>
        </div>

        <button
          className={styles.notificationButton}
          onClick={requestNotifications}
        >
          🔔 Enable Browser Notifications
        </button>
      </div>

      <div className={styles.guideCard}>
        <h2>📖 How Pomodoro Works</h2>

        <div className={styles.guideGrid}>
          <div>
            <span>🎯</span>
            <h3>1. Focus</h3>
            <p>
              Work without distractions during your focus session.
            </p>
          </div>

          <div>
            <span>☕</span>
            <h3>2. Short Break</h3>
            <p>
              Take a short break and refresh your mind.
            </p>
          </div>

          <div>
            <span>🌿</span>
            <h3>3. Long Break</h3>
            <p>
              After four focus sessions, take a longer break.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Pomodoro;