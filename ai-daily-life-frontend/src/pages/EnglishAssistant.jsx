import React, { useEffect, useState, useRef } from "react";
import api from "../services/api";
import styles from "./EnglishAssistant.module.css";

const challenges = [
  {
    title: "Daily Introduction",
    task: "Write 5 sentences introducing yourself.",
    example: "My name is Rahul. I am learning English."
  },
  {
    title: "Past Tense",
    task: "Write 5 sentences about what you did yesterday.",
    example: "Yesterday, I visited my college."
  },
  {
    title: "Future Goals",
    task: "Write 5 sentences about your future goals.",
    example: "I want to become a software developer."
  },
  {
    title: "Daily Routine",
    task: "Describe your daily routine in English.",
    example: "I wake up early in the morning."
  },
  {
    title: "Job Interview",
    task: "Write your answer to: Tell me about yourself.",
    example: "I have completed my graduation in BBA-CA."
  },
  {
    title: "Communication",
    task: "Write 5 sentences about why communication is important.",
    example: "Good communication helps us express our ideas."
  },
  {
    title: "Describe Your Day",
    task: "Describe your day using at least 5 sentences.",
    example: "Today was a productive day."
  }
];

const quizQuestions = [
  {
    question: "Choose the correct sentence.",
    options: [
      "He go to school.",
      "He goes to school.",
      "He going to school.",
      "He gone to school."
    ],
    answer: 1,
    explanation: "Use 'goes' with he, she, and it in the simple present tense."
  },
  {
    question: "What is the past tense of 'Go'?",
    options: ["Goed", "Going", "Went", "Gone"],
    answer: 2,
    explanation: "'Went' is the simple past tense of 'Go'."
  },
  {
    question: "Fill in the blank: I ___ learning English.",
    options: ["am", "is", "are", "be"],
    answer: 0,
    explanation: "Use 'am' with 'I'."
  },
  {
    question: "Choose the correct article: He is ___ honest man.",
    options: ["a", "an", "the", "no article"],
    answer: 1,
    explanation: "Use 'an' before a vowel sound. Honest starts with a vowel sound."
  },
  {
    question: "What is the opposite of 'Difficult'?",
    options: ["Hard", "Easy", "Strong", "Weak"],
    answer: 1,
    explanation: "'Easy' is the opposite of 'Difficult'."
  },
  {
    question: "Choose the correct sentence.",
    options: [
      "I have a book.",
      "I has a book.",
      "I having a book.",
      "I is have a book."
    ],
    answer: 0,
    explanation: "Use 'have' with I, you, we, and they."
  },
  {
    question: "What is the plural of 'Child'?",
    options: ["Childs", "Childes", "Children", "Childrens"],
    answer: 2,
    explanation: "The plural of child is children."
  },
  {
    question: "Fill in the blank: She ___ cooking now.",
    options: ["am", "are", "is", "be"],
    answer: 2,
    explanation: "Use 'is' with she in the present continuous tense."
  }
];

const vocabularyWords = [
  {
    word: "Confident",
    meaning: "Feeling sure about yourself.",
    example: "I am confident about my interview."
  },
  {
    word: "Improve",
    meaning: "To make something better.",
    example: "I want to improve my English."
  },
  {
    word: "Achieve",
    meaning: "To successfully reach a goal.",
    example: "I want to achieve my career goals."
  },
  {
    word: "Opportunity",
    meaning: "A chance to do something.",
    example: "This job is a good opportunity."
  },
  {
    word: "Communicate",
    meaning: "To share information or ideas.",
    example: "I communicate with my team."
  },
  {
    word: "Responsible",
    meaning: "Having a duty to take care of something.",
    example: "I am responsible for my work."
  },
  {
    word: "Develop",
    meaning: "To grow or improve something.",
    example: "I want to develop my skills."
  },
  {
    word: "Professional",
    meaning: "Related to a job or career.",
    example: "I want to become a professional developer."
  },
  {
    word: "Creative",
    meaning: "Good at producing new ideas.",
    example: "She is a creative person."
  },
  {
    word: "Opportunity",
    meaning: "A chance to achieve something.",
    example: "Learning English creates opportunities."
  }
];

const learningModes = [
  { id: "correct", label: "Sentence Correction", icon: "✍️" },
  { id: "grammar", label: "Grammar Help", icon: "📘" },
  { id: "vocabulary", label: "Vocabulary", icon: "📚" },
  { id: "practice", label: "Speaking Practice", icon: "💬" }
];

const getSavedData = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

function EnglishAssistant() {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [communicationMode, setCommunicationMode] = useState("interview");
  const [communicationInput, setCommunicationInput] = useState("");
  const [communicationLoading, setCommunicationLoading] = useState(false);

  const [communicationMessages, setCommunicationMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am your English communication coach. Choose a practice mode and send your first answer. I will correct your English and help you sound more confident."
    }
  ]);

  const [activeTab, setActiveTab] = useState("correct");
  const [activeSection, setActiveSection] = useState("learn");

  // AI SPEAKING COACH STATES

  const [isRecording, setIsRecording] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [audioAnalysis, setAudioAnalysis] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);

  const [history, setHistory] = useState(() =>
    getSavedData("englishLearningHistory", [])
  );

  const [savedWords, setSavedWords] = useState(() =>
    getSavedData("englishSavedWords", [])
  );

  const [practiceCount, setPracticeCount] = useState(() =>
    Number(localStorage.getItem("englishPracticeCount")) || 0
  );

  const [quizBest, setQuizBest] = useState(() =>
    Number(localStorage.getItem("englishQuizBest")) || 0
  );

  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const [selectedChallenge, setSelectedChallenge] = useState(() => {
    const day = Math.floor(Date.now() / 86400000);
    return day % challenges.length;
  });

  const [challengeText, setChallengeText] = useState("");

  const [challengeCompleted, setChallengeCompleted] = useState(() =>
    localStorage.getItem("englishChallengeDate") ===
    new Date().toDateString()
  );

  const [searchWord, setSearchWord] = useState("");

  const currentQuestion = quizQuestions[quizIndex];

  // SAVE LEARNING HISTORY

  useEffect(() => {
    localStorage.setItem(
      "englishLearningHistory",
      JSON.stringify(history)
    );
  }, [history]);

  useEffect(() => {
    localStorage.setItem(
      "englishSavedWords",
      JSON.stringify(savedWords)
    );
  }, [savedWords]);

  useEffect(() => {
    localStorage.setItem(
      "englishPracticeCount",
      String(practiceCount)
    );
  }, [practiceCount]);

  // CLEAN UP MICROPHONE WHEN PAGE CLOSES

  useEffect(() => {
    return () => {
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      }

      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // =====================================================
  // AI LEARNING
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!text.trim()) {
      setError("Please enter a sentence first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    try {
      const response = await api.post("/english-assistant/", {
        text: `Learning mode: ${activeTab}.

Please help me with this English learning request:
${text.trim()}

Give a beginner-friendly answer with:
1. Correct answer or explanation.
2. Simple explanation in easy English.
3. Two useful examples.
4. One small practice exercise.

Use simple words and clear formatting.`
      });

      const answer =
        response.data.learning_result ||
        response.data.response ||
        response.data.result ||
        response.data.message;

      if (typeof answer === "string" && answer.trim()) {
        setResult(answer);

        const newEntry = {
          id: Date.now(),
          question: text.trim(),
          answer,
          mode: activeTab,
          date: new Date().toLocaleString()
        };

        setHistory((previous) =>
          [newEntry, ...previous].slice(0, 50)
        );

        setPracticeCount((previous) => previous + 1);
      } else {
        setError("The AI response was empty. Please try again.");
      }
    } catch (err) {
      console.error("English Assistant Error:", err);

      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Unable to connect to the AI assistant. Please check your Django server and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // COMMUNICATION AI
  // =====================================================

  const communicationPrompts = {
    interview:
      "Act as a friendly job interviewer for a beginner applying for a Python Full Stack Developer role. Ask one interview question at a time. After each answer, briefly correct the user's English, explain the main mistake in simple English, suggest a more professional answer, give one confidence tip, and then ask the next relevant interview question.",

    introduction:
      "Help the user practise a professional self-introduction for a fresher software developer interview. Ask one question at a time. Correct grammar and sentence structure, explain mistakes simply, and help the user create a natural introduction without inventing qualifications or experience.",

    project:
      "Help the user explain their own software project in an interview. Ask one question at a time about the project purpose, technologies, features, frontend, backend, database, challenges, and future improvements. Correct their English and suggest a clearer professional answer. Do not invent project features.",

    daily:
      "Act as a friendly English conversation partner for a beginner. Have a natural everyday conversation one question at a time. Correct important mistakes gently, show a natural version of the user's sentence, and explain corrections in simple English."
  };

  const sendCommunicationAnswer = async (e) => {
    e.preventDefault();

    const answer = communicationInput.trim();

    if (!answer || communicationLoading) return;

    const updatedMessages = [
      ...communicationMessages,
      { role: "user", content: answer }
    ];

    setCommunicationMessages(updatedMessages);
    setCommunicationInput("");
    setCommunicationLoading(true);
    setError("");

    const conversationText = updatedMessages
      .map(
        (message) =>
          `${message.role === "user" ? "Learner" : "Coach"}: ${message.content}`
      )
      .join("\n");

    try {
      const response = await api.post("/english-assistant/", {
        text: `${communicationPrompts[communicationMode]}

The learner is a beginner. Use simple English and supportive language. Keep the response concise and practical. Do not give all questions at once.

Conversation so far:
${conversationText}

Respond to the learner's latest message. Give feedback first, then ask only ONE next question.`
      });

      const answerFromAI =
        response.data.learning_result ||
        response.data.response ||
        response.data.result ||
        response.data.message;

      if (
        typeof answerFromAI === "string" &&
        answerFromAI.trim()
      ) {
        setCommunicationMessages((previous) => [
          ...previous,
          { role: "assistant", content: answerFromAI }
        ]);

        setPracticeCount((previous) => previous + 1);
      } else {
        setError("The AI response was empty. Please try again.");
      }
    } catch (err) {
      console.error("English Communication AI Error:", err);

      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Unable to connect to the AI coach. Check your Django server and try again."
      );
    } finally {
      setCommunicationLoading(false);
    }
  };

  const resetCommunication = () => {
    setCommunicationMessages([
      {
        role: "assistant",
        content:
          "Let's start again. Send your answer when you are ready!"
      }
    ]);

    setCommunicationInput("");
    setError("");
  };

  // =====================================================
  // AI SPEAKING COACH - RECORD AUDIO
  // =====================================================

  const startVoiceRecording = async () => {
    try {
      setVoiceError("");
      setAudioAnalysis(null);

      if (
        !navigator.mediaDevices?.getUserMedia ||
        !window.MediaRecorder
      ) {
        setVoiceError(
          "Your browser does not support audio recording. Please use Google Chrome."
        );
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      audioStreamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        console.error("Recording error:", event);

        setVoiceError("Recording failed. Please try again.");

        stream.getTracks().forEach((track) => track.stop());

        audioStreamRef.current = null;
        setIsRecording(false);
      };

      recorder.start();

      setIsRecording(true);
    } catch (error) {
      console.error("Microphone error:", error);

      setVoiceError(
        "Microphone permission denied. Please allow microphone access."
      );
    }
  };

  // =====================================================
  // STOP RECORDING
  // =====================================================

  const stopVoiceRecording = () => {
    const recorder = mediaRecorderRef.current;

    if (!recorder || recorder.state === "inactive") {
      return;
    }

    recorder.onstop = async () => {
      const audioBlob = new Blob(audioChunksRef.current, {
        type: recorder.mimeType || "audio/webm"
      });

      if (audioStreamRef.current) {
        audioStreamRef.current
          .getTracks()
          .forEach((track) => track.stop());

        audioStreamRef.current = null;
      }

      if (audioBlob.size === 0) {
        setVoiceError(
          "Your recording is empty. Please record again."
        );
        return;
      }

      await analyzeVoiceRecording(audioBlob);
    };

    recorder.stop();

    setIsRecording(false);
  };

  // =====================================================
  // SEND AUDIO TO DJANGO
  // =====================================================

  const analyzeVoiceRecording = async (audioBlob) => {
    try {
      setVoiceLoading(true);
      setVoiceError("");
      setAudioAnalysis(null);

      const formData = new FormData();

      formData.append(
        "audio",
        audioBlob,
        "speaking-recording.webm"
      );

      formData.append(
        "question",
        "Please introduce yourself and explain your skills."
      );

      const response = await api.post(
        "/api/english-speaking/analyze/",
        formData
      );

      setAudioAnalysis(response.data.analysis);
    } catch (error) {
      console.error("Audio analysis error:", error);

      setVoiceError(
        error.response?.data?.error ||
          "AI voice analysis failed. Please try again."
      );
    } finally {
      setVoiceLoading(false);
    }
  };

  // =====================================================
  // SPEECH AND TEXT FUNCTIONS
  // =====================================================

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(result);
      alert("Answer copied successfully!");
    } catch {
      setError("Unable to copy. Please copy the text manually.");
    }
  };

  const speakText = (value) => {
    if (!("speechSynthesis" in window)) {
      alert("Your browser does not support text-to-speech.");
      return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(value);

    speech.lang = "en-IN";
    speech.rate = 0.85;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Voice input is not supported in this browser. Try Chrome."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;

      setText((previous) =>
        previous ? `${previous} ${transcript}` : transcript
      );
    };

    recognition.onerror = () => {
      setError("Voice recognition failed. Please try again.");
    };

    recognition.start();
  };

  const clearAll = () => {
    setText("");
    setResult("");
    setError("");
  };

  // =====================================================
  // VOCABULARY
  // =====================================================

  const saveWord = (word) => {
    const exists = savedWords.some(
      (item) =>
        item.word.toLowerCase() === word.word.toLowerCase()
    );

    if (exists) {
      alert("This word is already in your notebook.");
      return;
    }

    setSavedWords((previous) => [...previous, word]);
  };

  const removeWord = (word) => {
    setSavedWords((previous) =>
      previous.filter((item) => item.word !== word)
    );
  };

  // =====================================================
  // QUIZ
  // =====================================================

  const answerQuiz = (index) => {
    if (quizAnswer !== null) return;

    setQuizAnswer(index);

    if (index === currentQuestion.answer) {
      setQuizScore((previous) => previous + 1);
    }
  };

  const nextQuestion = () => {
    if (quizIndex < quizQuestions.length - 1) {
      setQuizIndex((previous) => previous + 1);
      setQuizAnswer(null);
    } else {
      const finalScore =
        quizScore +
        (quizAnswer === currentQuestion.answer ? 0 : 0);

      const finalBest = Math.max(quizBest, finalScore);

      setQuizBest(finalBest);

      localStorage.setItem(
        "englishQuizBest",
        String(finalBest)
      );

      setQuizFinished(true);
    }
  };

  const restartQuiz = () => {
    setQuizIndex(0);
    setQuizAnswer(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  // =====================================================
  // DAILY CHALLENGE
  // =====================================================

  const completeChallenge = () => {
    if (!challengeText.trim()) {
      setError("Write your challenge answer first.");
      return;
    }

    localStorage.setItem(
      "englishChallengeDate",
      new Date().toDateString()
    );

    setChallengeCompleted(true);
    setError("");
  };

  const filteredWords = vocabularyWords.filter((item) =>
    item.word.toLowerCase().includes(searchWord.toLowerCase())
  );

  // =====================================================
  // NAVIGATION
  // =====================================================

  const menuItems = [
    { id: "learn", label: "AI Learning", icon: "🤖" },
    {
      id: "communication",
      label: "Communication AI",
      icon: "🗣️"
    },
    {
      id: "challenge",
      label: "Daily Challenge",
      icon: "🎯"
    },
    {
      id: "vocabulary",
      label: "Vocabulary",
      icon: "📚"
    },
    { id: "quiz", label: "Grammar Quiz", icon: "🧠" },
    { id: "notebook", label: "My Notebook", icon: "📖" },
    {
      id: "history",
      label: "Learning History",
      icon: "🕒"
    }
  ];

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.badge}>
            <span className={styles.badgeDot}></span>
            ADVANCED AI ENGLISH LEARNING
          </div>

          <h1>
            Improve Your <span>English</span>
          </h1>

          <p>
            Practice English, improve grammar, learn vocabulary
            and build confidence with your personal AI tutor.
          </p>
        </div>

        <div className={styles.heroIcon}>🌍</div>
      </div>

      {/* PROGRESS SUMMARY */}

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>✍️</div>
          <div>
            <h3>AI Practices</h3>
            <p>{practiceCount} completed</p>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>📚</div>
          <div>
            <h3>Saved Words</h3>
            <p>{savedWords.length} words</p>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🧠</div>
          <div>
            <h3>Best Quiz Score</h3>
            <p>
              {quizBest}/{quizQuestions.length}
            </p>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏆</div>
          <div>
            <h3>History</h3>
            <p>{history.length} activities</p>
          </div>
        </div>
      </div>

      {/* NAVIGATION */}

      <div className={styles.navigation}>
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={
              activeSection === item.id
                ? styles.activeNavigation
                : ""
            }
            onClick={() => {
              setActiveSection(item.id);
              setError("");
              setVoiceError("");
            }}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {/* ================================================= */}
      {/* AI LEARNING */}
      {/* ================================================= */}

      {activeSection === "learn" && (
        <>
          <div className={styles.workspace}>
            <section className={styles.learningPanel}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.eyebrow}>
                    YOUR LEARNING SPACE
                  </span>

                  <h2>English Practice</h2>

                  <p>Choose what you want to learn today.</p>
                </div>

                <span className={styles.headingIcon}>🎯</span>
              </div>

              <div className={styles.modeGrid}>
                {learningModes.map((mode) => (
                  <button
                    type="button"
                    key={mode.id}
                    className={`${styles.modeCard} ${
                      activeTab === mode.id
                        ? styles.activeMode
                        : ""
                    }`}
                    onClick={() => {
                      setActiveTab(mode.id);
                      setError("");
                    }}
                  >
                    <span className={styles.modeIcon}>
                      {mode.icon}
                    </span>

                    <span>{mode.label}</span>

                    {activeTab === mode.id && (
                      <span className={styles.activeCheck}>
                        ✓
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleSubmit}
                className={styles.form}
              >
                <label htmlFor="englishText">
                  What do you want to practice?
                </label>

                <textarea
                  id="englishText"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder={
                    activeTab === "vocabulary"
                      ? "Enter an English word you want to learn..."
                      : activeTab === "grammar"
                      ? "Enter a sentence or grammar question..."
                      : activeTab === "practice"
                      ? "Write a sentence you want to practice saying..."
                      : "Example: Yesterday I go to college..."
                  }
                  rows={6}
                />

                <div className={styles.inputFooter}>
                  <span>{text.length} characters</span>
                  <span>Write in simple English</span>
                </div>

                <div className={styles.voiceActions}>
                  <button
                    type="button"
                    onClick={startVoiceInput}
                    className={styles.voiceButton}
                  >
                    🎙️ Speak Instead
                  </button>

                  {text && (
                    <button
                      type="button"
                      onClick={() => speakText(text)}
                      className={styles.voiceButton}
                    >
                      🔊 Listen
                    </button>
                  )}
                </div>

                {error && (
                  <div className={styles.errorMessage}>
                    ⚠️ {error}
                  </div>
                )}

                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.clearButton}
                    onClick={clearAll}
                  >
                    Clear
                  </button>

                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={loading || !text.trim()}
                  >
                    {loading ? (
                      <>
                        <span className={styles.spinner}></span>
                        Learning...
                      </>
                    ) : (
                      <>✨ Ask AI Assistant</>
                    )}
                  </button>
                </div>
              </form>
            </section>

            <aside className={styles.tipsPanel}>
              <div className={styles.tipsIcon}>💡</div>

              <h3>Learning Tips</h3>

              <p>
                Small daily practice can improve your English.
              </p>

              <div className={styles.tipItem}>
                <span>01</span>
                <div>
                  <strong>Practice daily</strong>
                  <p>
                    Write at least 5 English sentences every day.
                  </p>
                </div>
              </div>

              <div className={styles.tipItem}>
                <span>02</span>
                <div>
                  <strong>Learn new words</strong>
                  <p>Learn 5 useful English words daily.</p>
                </div>
              </div>

              <div className={styles.tipItem}>
                <span>03</span>
                <div>
                  <strong>Speak confidently</strong>
                  <p>
                    Read your corrected sentences aloud.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          {result && (
            <section className={styles.resultSection}>
              <div className={styles.resultHeader}>
                <div>
                  <span className={styles.eyebrow}>
                    YOUR AI LEARNING RESULT
                  </span>

                  <h2>AI Assistant Response</h2>
                </div>

                <div className={styles.resultActions}>
                  <button
                    type="button"
                    onClick={copyResult}
                    className={styles.copyButton}
                  >
                    📋 Copy
                  </button>

                  <button
                    type="button"
                    onClick={() => speakText(result)}
                    className={styles.copyButton}
                  >
                    🔊 Listen
                  </button>
                </div>
              </div>

              <div className={styles.resultContent}>
                <div className={styles.resultAvatar}>🤖</div>

                <div className={styles.resultText}>
                  {result}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* ================================================= */}
      {/* COMMUNICATION AI + SPEAKING COACH */}
      {/* ================================================= */}

      {activeSection === "communication" && (
        <section className={styles.featurePanel}>
          <span className={styles.eyebrow}>
            SPEAK WITH CONFIDENCE
          </span>

          <h2>🗣️ AI English Communication Trainer</h2>

          <p>
            Practise real-life English conversations. The AI coach
            will correct your sentences, explain mistakes, and help
            you communicate confidently.
          </p>

          {/* AI SPEAKING COACH */}

          <div
            className={styles.resultSection}
            style={{
              marginTop: "25px",
              padding: "22px"
            }}
          >
            <span className={styles.eyebrow}>
              REAL VOICE PRACTICE
            </span>

            <h2>🎙️ AI Speaking Coach</h2>

            <p>
              Record your voice. The AI will listen and give you
              speaking feedback.
            </p>

            <div className={styles.exampleBox}>
              <strong>Practice Question:</strong>

              <p>
                Introduce yourself and explain your skills.
              </p>
            </div>

            <div className={styles.voiceActions}>
              {!isRecording ? (
                <button
                  type="button"
                  className={styles.submitButton}
                  onClick={startVoiceRecording}
                  disabled={voiceLoading}
                >
                  🎤 Start Recording
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.clearButton}
                  onClick={stopVoiceRecording}
                >
                  ⏹ Stop Recording
                </button>
              )}
            </div>

            {isRecording && (
              <div className={styles.errorMessage}>
                🔴 Recording... Speak clearly and naturally.
              </div>
            )}

            {voiceLoading && (
              <div className={styles.exampleBox}>
                🤖 AI is analysing your voice. Please wait...
              </div>
            )}

            {voiceError && (
              <div className={styles.errorMessage}>
                ⚠️ {voiceError}
              </div>
            )}

            {/* AUDIO ANALYSIS RESULT */}

            {audioAnalysis && (
              <div style={{ marginTop: "25px" }}>
                <h2>
                  🏆 Overall Score:{" "}
                  {audioAnalysis.overall_score ?? 0}/100
                </h2>

                <h3>📊 Your Performance</h3>

                <p>
                  Pronunciation:{" "}
                  {audioAnalysis.pronunciation_score ?? 0}/100
                </p>

                <p>
                  Fluency:{" "}
                  {audioAnalysis.fluency_score ?? 0}/100
                </p>

                <p>
                  Grammar:{" "}
                  {audioAnalysis.grammar_score ?? 0}/100
                </p>

                <p>
                  Communication:{" "}
                  {audioAnalysis.communication_score ?? 0}/100
                </p>

                <h3>📝 Your Spoken Words</h3>

                <p>
                  {audioAnalysis.transcript ||
                    "Transcript not available."}
                </p>

                <h3>🗣️ Speaking Speed</h3>

                <p>
                  {audioAnalysis.speaking_speed ||
                    "Not available"}
                </p>

                <h3>⏸️ Pause Feedback</h3>

                <p>
                  {audioAnalysis.pause_feedback ||
                    "Not available"}
                </p>

                <h3>🔤 Pronunciation Feedback</h3>

                <p>
                  {audioAnalysis.pronunciation_feedback ||
                    "Not available"}
                </p>

                <h3>✅ Your Strengths</h3>

                {audioAnalysis.strengths?.map(
                  (item, index) => (
                    <p key={index}>✓ {item}</p>
                  )
                )}

                <h3>📚 Areas to Improve</h3>

                {audioAnalysis.improvements?.map(
                  (item, index) => (
                    <p key={index}>• {item}</p>
                  )
                )}

                <h3>✍️ Corrected Answer</h3>

                <p>
                  {audioAnalysis.corrected_answer ||
                    "Not available"}
                </p>

                <h3>🤖 AI Coach Feedback</h3>

                <p>
                  {audioAnalysis.coach_feedback ||
                    "Keep practising your English."}
                </p>

                <button
                  type="button"
                  className={styles.voiceButton}
                  onClick={() =>
                    speakText(
                      audioAnalysis.corrected_answer ||
                        audioAnalysis.coach_feedback ||
                        ""
                    )
                  }
                >
                  🔊 Listen to Corrected Answer
                </button>
              </div>
            )}
          </div>

          {/* COMMUNICATION MODES */}

          <div className={styles.modeGrid}>
            {[
              {
                id: "interview",
                label: "Job Interview",
                icon: "👨‍💼"
              },
              {
                id: "introduction",
                label: "Self Introduction",
                icon: "🙋"
              },
              {
                id: "project",
                label: "Explain My Project",
                icon: "💻"
              },
              {
                id: "daily",
                label: "Daily Conversation",
                icon: "💬"
              }
            ].map((mode) => (
              <button
                type="button"
                key={mode.id}
                className={`${styles.modeCard} ${
                  communicationMode === mode.id
                    ? styles.activeMode
                    : ""
                }`}
                onClick={() => {
                  setCommunicationMode(mode.id);
                  resetCommunication();
                }}
              >
                <span className={styles.modeIcon}>
                  {mode.icon}
                </span>

                <span>{mode.label}</span>
              </button>
            ))}
          </div>

          {/* AI CONVERSATION */}

          <div
            className={styles.resultSection}
            style={{
              marginTop: "24px",
              padding: "20px"
            }}
          >
            <div className={styles.resultHeader}>
              <div>
                <span className={styles.eyebrow}>
                  YOUR PRACTICE SESSION
                </span>

                <h3>AI Coach Conversation</h3>
              </div>

              <button
                type="button"
                className={styles.copyButton}
                onClick={resetCommunication}
              >
                ↻ New Practice
              </button>
            </div>

            <div
              aria-live="polite"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                maxHeight: "440px",
                overflowY: "auto",
                padding: "12px 2px"
              }}
            >
              {communicationMessages.map(
                (message, index) => (
                  <div
                    key={`${index}-${message.role}`}
                    style={{
                      alignSelf:
                        message.role === "user"
                          ? "flex-end"
                          : "flex-start",
                      maxWidth: "85%",
                      padding: "13px 16px",
                      borderRadius: "14px",
                      background:
                        message.role === "user"
                          ? "#e8f1ff"
                          : "#f2f4f7",
                      color: "#202938",
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap"
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        marginBottom: "5px"
                      }}
                    >
                      {message.role === "user"
                        ? "You"
                        : "🤖 AI Coach"}
                    </strong>

                    {message.content}

                    {message.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() =>
                          speakText(message.content)
                        }
                        style={{
                          display: "block",
                          marginTop: "8px",
                          border: 0,
                          background: "transparent",
                          cursor: "pointer"
                        }}
                      >
                        🔊 Listen
                      </button>
                    )}
                  </div>
                )
              )}

              {communicationLoading && (
                <p role="status">
                  🤖 AI Coach is preparing feedback...
                </p>
              )}
            </div>
          </div>

          {/* COMMUNICATION ANSWER FORM */}

          <form
            onSubmit={sendCommunicationAnswer}
            className={styles.form}
          >
            <label htmlFor="communicationAnswer">
              Your answer
            </label>

            <textarea
              id="communicationAnswer"
              value={communicationInput}
              onChange={(e) =>
                setCommunicationInput(e.target.value)
              }
              placeholder="Type your answer in English, or use the microphone..."
              rows={4}
            />

            <div className={styles.voiceActions}>
              <button
                type="button"
                onClick={() => {
                  const SpeechRecognition =
                    window.SpeechRecognition ||
                    window.webkitSpeechRecognition;

                  if (!SpeechRecognition) {
                    setError(
                      "Voice input is not supported in this browser. Try Chrome."
                    );
                    return;
                  }

                  const recognition =
                    new SpeechRecognition();

                  recognition.lang = "en-IN";
                  recognition.interimResults = false;
                  recognition.maxAlternatives = 1;

                  recognition.onresult = (event) => {
                    const transcript =
                      event.results[0][0].transcript;

                    setCommunicationInput((previous) =>
                      previous
                        ? `${previous} ${transcript}`
                        : transcript
                    );
                  };

                  recognition.onerror = () =>
                    setError(
                      "Voice recognition failed. Please try again."
                    );

                  recognition.start();
                }}
                className={styles.voiceButton}
              >
                🎙️ Speak Answer
              </button>
            </div>

            {error && (
              <div className={styles.errorMessage}>
                ⚠️ {error}
              </div>
            )}

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.clearButton}
                onClick={() => setCommunicationInput("")}
              >
                Clear
              </button>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={
                  communicationLoading ||
                  !communicationInput.trim()
                }
              >
                {communicationLoading
                  ? "Checking..."
                  : "Send Answer →"}
              </button>
            </div>
          </form>

          <div className={styles.exampleBox}>
            <strong>Tip:</strong> Use simple sentences. Do not
            worry about mistakes. The AI coach will help you
            improve step by step.
          </div>
        </section>
      )}

      {/* ================================================= */}
      {/* DAILY CHALLENGE */}
      {/* ================================================= */}

      {activeSection === "challenge" && (
        <section className={styles.featurePanel}>
          <span className={styles.eyebrow}>
            BUILD A DAILY HABIT
          </span>

          <h2>🎯 Daily English Challenge</h2>

          <div className={styles.challengeCard}>
            <span className={styles.challengeLabel}>
              TODAY'S TASK
            </span>

            <h3>{challenges[selectedChallenge].title}</h3>

            <p>{challenges[selectedChallenge].task}</p>

            <div className={styles.exampleBox}>
              Example: {challenges[selectedChallenge].example}
            </div>

            <textarea
              value={challengeText}
              onChange={(e) =>
                setChallengeText(e.target.value)
              }
              placeholder="Write your challenge answer here..."
              rows={6}
              disabled={challengeCompleted}
            />

            {challengeCompleted ? (
              <div className={styles.successMessage}>
                ✅ Today's challenge completed!
              </div>
            ) : (
              <button
                className={styles.submitButton}
                onClick={completeChallenge}
              >
                Complete Challenge
              </button>
            )}

            {error && (
              <div className={styles.errorMessage}>
                {error}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================= */}
      {/* VOCABULARY */}
      {/* ================================================= */}

      {activeSection === "vocabulary" && (
        <section className={styles.featurePanel}>
          <span className={styles.eyebrow}>
            EXPAND YOUR ENGLISH
          </span>

          <h2>📚 Vocabulary Builder</h2>

          <input
            className={styles.searchInput}
            value={searchWord}
            onChange={(e) => setSearchWord(e.target.value)}
            placeholder="Search vocabulary..."
          />

          <div className={styles.wordGrid}>
            {filteredWords.map((item) => (
              <div className={styles.wordCard} key={item.word}>
                <h3>{item.word}</h3>

                <p>{item.meaning}</p>

                <div className={styles.exampleBox}>
                  {item.example}
                </div>

                <div className={styles.wordActions}>
                  <button
                    onClick={() => speakText(item.word)}
                  >
                    🔊 Pronounce
                  </button>

                  <button onClick={() => saveWord(item)}>
                    ➕ Save Word
                  </button>
                </div>
              </div>
            ))}

            {filteredWords.length === 0 && (
              <p>No matching vocabulary found.</p>
            )}
          </div>
        </section>
      )}

      {/* ================================================= */}
      {/* QUIZ */}
      {/* ================================================= */}

      {activeSection === "quiz" && (
        <section className={styles.featurePanel}>
          <span className={styles.eyebrow}>
            TEST YOUR KNOWLEDGE
          </span>

          <h2>🧠 English Grammar Quiz</h2>

          {!quizFinished ? (
            <div className={styles.quizCard}>
              <div className={styles.quizTop}>
                <span>
                  Question {quizIndex + 1} of{" "}
                  {quizQuestions.length}
                </span>

                <span>Score: {quizScore}</span>
              </div>

              <div className={styles.quizProgress}>
                <div
                  style={{
                    width: `${
                      ((quizIndex + 1) /
                        quizQuestions.length) *
                      100
                    }%`
                  }}
                />
              </div>

              <h3>{currentQuestion.question}</h3>

              <div className={styles.quizOptions}>
                {currentQuestion.options.map(
                  (option, index) => {
                    let className = "";

                    if (quizAnswer !== null) {
                      if (
                        index === currentQuestion.answer
                      ) {
                        className = styles.correctOption;
                      } else if (index === quizAnswer) {
                        className = styles.wrongOption;
                      }
                    }

                    return (
                      <button
                        key={option}
                        className={className}
                        onClick={() => answerQuiz(index)}
                        disabled={quizAnswer !== null}
                      >
                        {option}
                      </button>
                    );
                  }
                )}
              </div>

              {quizAnswer !== null && (
                <div className={styles.explanation}>
                  {quizAnswer === currentQuestion.answer
                    ? "✅ Correct answer!"
                    : "❌ Incorrect answer."}

                  <p>{currentQuestion.explanation}</p>
                </div>
              )}

              {quizAnswer !== null && (
                <button
                  className={styles.submitButton}
                  onClick={nextQuestion}
                >
                  {quizIndex === quizQuestions.length - 1
                    ? "See Result"
                    : "Next Question →"}
                </button>
              )}
            </div>
          ) : (
            <div className={styles.quizResult}>
              <div className={styles.quizResultIcon}>
                🏆
              </div>

              <h2>Quiz Completed!</h2>

              <h3>
                Your Score: {quizScore}/
                {quizQuestions.length}
              </h3>

              <p>
                {quizScore >= 6
                  ? "Excellent work! Keep learning."
                  : "Good effort! Practice again to improve."}
              </p>

              <button
                className={styles.submitButton}
                onClick={restartQuiz}
              >
                🔄 Try Again
              </button>
            </div>
          )}
        </section>
      )}

      {/* ================================================= */}
      {/* NOTEBOOK */}
      {/* ================================================= */}

      {activeSection === "notebook" && (
        <section className={styles.featurePanel}>
          <span className={styles.eyebrow}>
            YOUR PERSONAL WORD COLLECTION
          </span>

          <h2>📖 My Vocabulary Notebook</h2>

          {savedWords.length === 0 ? (
            <div className={styles.emptyState}>
              <span>📚</span>

              <h3>Your notebook is empty</h3>

              <p>
                Save vocabulary words to see them here.
              </p>
            </div>
          ) : (
            <div className={styles.wordGrid}>
              {savedWords.map((item) => (
                <div className={styles.wordCard} key={item.word}>
                  <h3>{item.word}</h3>

                  <p>{item.meaning}</p>

                  <div className={styles.exampleBox}>
                    {item.example}
                  </div>

                  <div className={styles.wordActions}>
                    <button
                      onClick={() => speakText(item.word)}
                    >
                      🔊 Listen
                    </button>

                    <button
                      onClick={() => removeWord(item.word)}
                    >
                      🗑️ Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ================================================= */}
      {/* HISTORY */}
      {/* ================================================= */}

      {activeSection === "history" && (
        <section className={styles.featurePanel}>
          <span className={styles.eyebrow}>
            YOUR LEARNING JOURNEY
          </span>

          <h2>🕒 Learning History</h2>

          {history.length === 0 ? (
            <div className={styles.emptyState}>
              <span>📝</span>

              <h3>No learning history yet</h3>

              <p>
                Your AI practice activities will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.historyHeader}>
                <p>{history.length} saved activities</p>

                <button
                  className={styles.deleteHistoryButton}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Delete all learning history?"
                      )
                    ) {
                      setHistory([]);
                    }
                  }}
                >
                  🗑️ Clear History
                </button>
              </div>

              <div className={styles.historyList}>
                {history.map((item) => (
                  <div
                    className={styles.historyCard}
                    key={item.id}
                  >
                    <div>
                      <span className={styles.historyMode}>
                        {item.mode.toUpperCase()}
                      </span>

                      <h3>{item.question}</h3>

                      <p>{item.date}</p>
                    </div>

                    <button
                      onClick={() => {
                        setText(item.question);
                        setResult(item.answer);
                        setActiveSection("learn");
                        setActiveTab(item.mode);
                      }}
                    >
                      View Answer →
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      <div className={styles.bottomMessage}>
        <span>🌱</span>

        Every expert was once a beginner. Keep learning and
        keep improving!
      </div>
    </div>
  );
}

export default EnglishAssistant;