import React, { useEffect, useRef, useState } from "react";
import api from "../services/api";
import styles from "./AILiveTrainer.module.css";

const MODES = [
  {
    id: "communication",
    label: "English Communication",
    description: "Practise everyday English.",
  },
  {
    id: "interview",
    label: "Job Interview",
    description: "Practise software developer interviews.",
  },
  {
    id: "project",
    label: "Project Presentation",
    description: "Explain your project clearly.",
  },
  {
    id: "technical",
    label: "Technical Interview",
    description: "Python, Django, React, JavaScript and SQL.",
  },
  {
    id: "hr",
    label: "HR Interview",
    description: "Practise common HR questions.",
  },
];

const STARTER_QUESTIONS = {
  communication: "Please introduce yourself in a few sentences.",
  interview: "Tell me about yourself and your interest in software development.",
  project: "Please explain your AI Daily Life Assistant project.",
  technical: "What is Python and why do we use it?",
  hr: "Tell me about yourself.",
};

function getSpeechRecognition() {
  return (
    window.SpeechRecognition ||
    window.webkitSpeechRecognition ||
    null
  );
}

function extractReply(data) {
  if (typeof data === "string") return data;

  return (
    data?.learning_result ||
    data?.response ||
    data?.result ||
    data?.message ||
    ""
  );
}

function parseAIResponse(raw) {
  try {
    let cleaned = raw.trim();

    cleaned = cleaned
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "");

    const parsed = JSON.parse(cleaned);

    return {
      grammar: Number(parsed.grammar_score) || 0,
      communication: Number(parsed.communication_score) || 0,
      quality: Number(parsed.answer_quality_score) || 0,
      vocabulary: Number(parsed.vocabulary_score) || 0,
      overall: Number(parsed.overall_score) || 0,
      positive: parsed.positive_feedback || "",
      corrected: parsed.corrected_answer || "",
      mistakes: parsed.mistakes || [],
      tips: parsed.speaking_tips || "",
      nextQuestion: parsed.next_question || "",
    };
  } catch {
    return null;
  }
}

export default function AILiveTrainer() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);

  const [mode, setMode] = useState("communication");

  const [cameraOn, setCameraOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");

  const [question, setQuestion] = useState(
    STARTER_QUESTIONS.communication
  );

  const [scores, setScores] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setQuestion(STARTER_QUESTIONS[mode]);
    setFeedback("");
    setTranscript("");
    setAnswer("");
    setScores(null);
  }, [mode]);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();

      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) => track.stop());
      }

      window.speechSynthesis?.cancel();
    };
  }, []);

  async function startCamera() {
    setError("");

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setCameraOn(true);
    } catch {
      setError(
        "Camera permission denied. Please allow camera access."
      );
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !text) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-IN";
    utterance.rate = 0.9;

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }

  function startListening() {
    const SpeechRecognition = getSpeechRecognition();

    if (!SpeechRecognition) {
      setError(
        "Voice recognition is not supported. Please use Chrome or Edge."
      );
      return;
    }

    setError("");
    setTranscript("");

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;

    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const text = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalText += text;
        } else {
          interimText += text;
        }
      }

      setTranscript((previous) => {
        const combined = `${previous} ${finalText}`.trim();

        return combined || interimText;
      });
    };

    recognition.onerror = () => {
      setListening(false);
      setError(
        "Microphone problem. Please check microphone permission."
      );
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      setError("Could not start microphone. Try again.");
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function getModeInstruction() {
    const instructions = {
      communication:
        "Act as a friendly English communication teacher for a beginner.",

      interview:
        "Act as a professional software developer interviewer interviewing a fresher.",

      project:
        "Act as an English presentation coach. Help the learner explain software projects.",

      technical:
        "Act as a technical interviewer. Ask and evaluate Python, Django, React, JavaScript and SQL questions for a fresher.",

      hr:
        "Act as an HR interviewer. Ask and evaluate introduction, strengths, weaknesses, career goals and behavioural questions.",
    };

    return instructions[mode];
  }

  async function submitAnswer() {
    const userText = transcript.trim();

    if (!userText) {
      setError("Please speak or type your answer first.");
      return;
    }

    setError("");
    setThinking(true);

    setAnswer(userText);
    setFeedback("");
    setScores(null);

    const prompt = `
${getModeInstruction()}

The learner's answer is:
"${userText}"

Evaluate this answer honestly.

Give four scores between 0 and 100:

1. grammar_score
2. communication_score
3. answer_quality_score
4. vocabulary_score

Calculate overall_score as the average of the four scores.

Then provide:
- positive_feedback
- corrected_answer
- mistakes: maximum 3 mistakes, with simple explanations
- speaking_tips
- next_question: exactly one relevant question

For technical interview mode, evaluate technical correctness too.

For HR interview mode, evaluate relevance and clarity.

Use simple English suitable for a beginner.

Do not claim to measure actual pronunciation, eye contact,
confidence or body language from a text transcript.

Return ONLY valid JSON in this format:

{
  "grammar_score": 80,
  "communication_score": 75,
  "answer_quality_score": 85,
  "vocabulary_score": 70,
  "overall_score": 78,
  "positive_feedback": "Good effort!",
  "corrected_answer": "Your corrected answer here.",
  "mistakes": [
    "Mistake and simple explanation."
  ],
  "speaking_tips": "Speak slowly and clearly.",
  "next_question": "What is Django?"
}
`;

    try {
      const response = await api.post(
        "/english-assistant/",
        { text: prompt }
      );

      const rawReply = extractReply(response.data);

      if (!rawReply) {
        throw new Error("The AI returned an empty response.");
      }

      const parsed = parseAIResponse(rawReply);

      if (!parsed) {
        setFeedback(rawReply);

        setError(
          "The AI response could not be converted into score cards. Your feedback is shown below."
        );

        speak(rawReply);
        return;
      }

      const average = Math.round(
        (
          parsed.grammar +
          parsed.communication +
          parsed.quality +
          parsed.vocabulary
        ) / 4
      );

      const finalScores = {
        ...parsed,
        overall: average,
      };

      setScores(finalScores);

      const mistakes = Array.isArray(parsed.mistakes)
        ? parsed.mistakes
            .map((item) =>
              typeof item === "string"
                ? item
                : item?.explanation || item?.mistake || ""
            )
            .filter(Boolean)
        : [];

      const formattedFeedback = `
POSITIVE FEEDBACK

${parsed.positive}

CORRECTED ANSWER

${parsed.corrected}

MISTAKES TO IMPROVE

${mistakes.map((item, index) => `${index + 1}. ${item}`).join("\n") || "Keep practising!"}

SPEAKING TIPS

${parsed.tips}

NEXT QUESTION

${parsed.nextQuestion}
`;

      setFeedback(formattedFeedback);

      if (parsed.nextQuestion) {
        setQuestion(parsed.nextQuestion);
      }

      speak(formattedFeedback);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Could not contact the AI. Check your Django backend."
      );
    } finally {
      setThinking(false);
    }
  }

  function resetPractice() {
    stopListening();

    window.speechSynthesis?.cancel();

    setSpeaking(false);
    setTranscript("");
    setAnswer("");
    setFeedback("");
    setScores(null);
    setError("");
    setQuestion(STARTER_QUESTIONS[mode]);
  }

  function ScoreCard({ title, score }) {
    return (
      <div className={styles.scoreCard}>
        <span>{title}</span>

        <strong>{score}/100</strong>

        <div className={styles.scoreTrack}>
          <div
            className={styles.scoreFill}
            style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <main className={styles.page}>

      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            AI LEARNING STUDIO
          </span>

          <h1>AI Live Interview Coach</h1>

          <p>
            Practise English and interviews with your AI teacher.
          </p>
        </div>

        <span className={styles.privacy}>
          ● Live practice · No video recording
        </span>
      </header>

      <section className={styles.modeBar}>
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`${styles.modeButton} ${
              mode === item.id ? styles.activeMode : ""
            }`}
            onClick={() => setMode(item.id)}
          >
            <strong>{item.label}</strong>
            <small>{item.description}</small>
          </button>
        ))}
      </section>

      <section className={styles.workspace}>

        <div className={styles.cameraPanel}>
          <div className={styles.panelTitle}>
            <div>
              <span className={styles.liveDot} />
              Your camera
            </div>

            <span>
              {cameraOn ? "Camera on" : "Camera off"}
            </span>
          </div>

          <div className={styles.videoFrame}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={
                cameraOn
                  ? styles.video
                  : styles.hiddenVideo
              }
            />

            {!cameraOn && (
              <div className={styles.cameraPlaceholder}>
                <strong>Your camera preview</strong>
                <small>
                  Your video stays in this browser.
                </small>
              </div>
            )}
          </div>

          <div className={styles.cameraActions}>
            {!cameraOn ? (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={startCamera}
              >
                Turn on camera
              </button>
            ) : (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={stopCamera}
              >
                Turn off camera
              </button>
            )}
          </div>

          <p className={styles.privacyNote}>
            Camera preview only. Video is not saved.
          </p>
        </div>

        <div className={styles.teacherPanel}>
          <div className={styles.panelTitle}>
            <div>AI English Teacher</div>

            <span>
              {speaking
                ? "Speaking..."
                : thinking
                ? "Thinking..."
                : "Ready"}
            </span>
          </div>

          <div
            className={`${styles.avatarStage} ${
              speaking ? styles.avatarSpeaking : ""
            }`}
          >
            <div className={styles.avatarGlow} />

            <div className={styles.avatar}>
              <div className={styles.avatarHair} />

              <div className={styles.avatarFace}>
                <div className={styles.eyes}>
                  <i />
                  <i />
                </div>

                <div className={styles.nose} />
                <div className={styles.mouth} />
              </div>

              <div className={styles.avatarBody}>
                <span>AI</span>
              </div>
            </div>

            <div className={styles.avatarCaption}>
              {speaking
                ? "Let me explain..."
                : thinking
                ? "Checking your answer..."
                : "Hello! Let's practise."}
            </div>
          </div>

          <div className={styles.questionBox}>
            <span className={styles.questionLabel}>
              INTERVIEW QUESTION
            </span>

            <p>{question}</p>

            <button
              type="button"
              className={styles.listenButton}
              onClick={() => speak(question)}
            >
              ▶ Listen to question
            </button>
          </div>
        </div>

      </section>

      <section className={styles.practicePanel}>

        <div className={styles.practiceHeading}>
          <div>
            <h2>Your answer</h2>
            <p>Speak clearly in English.</p>
          </div>

          <span className={styles.voiceStatus}>
            {listening ? "● Listening..." : "Microphone ready"}
          </span>
        </div>

        <div className={styles.voiceControls}>

          {!listening ? (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={startListening}
            >
              🎙 Start speaking
            </button>
          ) : (
            <button
              type="button"
              className={styles.stopButton}
              onClick={stopListening}
            >
              ■ Stop speaking
            </button>
          )}

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={submitAnswer}
            disabled={thinking || listening}
          >
            {thinking ? "Checking..." : "Check my answer"}
          </button>

          <button
            type="button"
            className={styles.textButton}
            onClick={resetPractice}
          >
            Reset
          </button>

        </div>

        <label
          className={styles.transcriptLabel}
          htmlFor="trainer-transcript"
        >
          Your speech transcript
        </label>

        <textarea
          id="trainer-transcript"
          className={styles.transcript}
          value={transcript}
          onChange={(event) =>
            setTranscript(event.target.value)
          }
          placeholder="Your spoken words will appear here. You can also type your answer."
          rows={4}
        />

        {error && (
          <div className={styles.error}>
            {error}
          </div>
        )}

      </section>

      {answer && (
        <section className={styles.answerPanel}>
          <h2>Your submitted answer</h2>
          <p className={styles.userAnswer}>{answer}</p>
        </section>
      )}

      {scores && (
        <section className={styles.scorePanel}>

          <div className={styles.scoreHeading}>
            <span className={styles.eyebrow}>
              YOUR PERFORMANCE
            </span>

            <h2>AI Interview Scorecard</h2>

            <p>
              Review your answer and find areas to improve.
            </p>
          </div>

          <div className={styles.overallScore}>
            <span>Overall Score</span>
            <strong>{scores.overall}/100</strong>
            <small>AI-generated practice estimate</small>
          </div>

          <div className={styles.scoreGrid}>
            <ScoreCard
              title="Grammar"
              score={scores.grammar}
            />

            <ScoreCard
              title="Communication"
              score={scores.communication}
            />

            <ScoreCard
              title="Answer Quality"
              score={scores.quality}
            />

            <ScoreCard
              title="Vocabulary"
              score={scores.vocabulary}
            />
          </div>

        </section>
      )}

      {feedback && (
        <section className={styles.feedbackPanel}>

          <div className={styles.feedbackHeader}>
            <div>
              <span className={styles.eyebrow}>
                AI TEACHER FEEDBACK
              </span>

              <h2>Let's improve together</h2>
            </div>

            <button
              type="button"
              className={styles.listenButton}
              onClick={() => speak(feedback)}
            >
              ▶ Listen again
            </button>
          </div>

          <div className={styles.feedbackText}>
            {feedback}
          </div>

        </section>
      )}

      <footer className={styles.footer}>
        Your camera preview stays in your browser.
        Your spoken transcript is sent to your Django AI endpoint
        for feedback. This component does not save video or audio.
      </footer>

    </main>
  );
}