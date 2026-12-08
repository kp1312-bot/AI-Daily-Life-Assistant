import React from "react";
import { Link } from "react-router-dom";
import styles from "./Home.module.css";

function Home() {
  const features = [
    {
      title: "My Tasks",
      description: "Organize your work, track progress and complete daily goals.",
      icon: "✅",
      path: "/tasks",
      color: "blue",
      action: "Manage Tasks"
    },
    {
      title: "My Notes",
      description: "Save your important ideas, personal notes and information.",
      icon: "📝",
      path: "/notes",
      color: "purple",
      action: "Open Notes"
    },
    {
      title: "Reminders",
      description: "Remember important events, activities and deadlines.",
      icon: "⏰",
      path: "/reminders",
      color: "orange",
      action: "View Reminders"
    },
    {
      title: "AI Assistant",
      description: "Ask questions and get help with your everyday activities.",
      icon: "🤖",
      path: "/chat",
      color: "green",
      action: "Chat with AI"
    },
    {
      title: "Daily Routine",
      description: "Create a smart daily schedule based on your goals.",
      icon: "📅",
      path: "/routine",
      color: "pink",
      action: "Create Routine"
    },
    {
      title: "English Learning",
      description: "Improve your grammar, vocabulary and communication skills.",
      icon: "🌍",
      path: "/english",
      color: "cyan",
      action: "Start Learning"
    }
  ];

  const quickActions = [
    { label: "Create a Task", icon: "➕", path: "/tasks" },
    { label: "Write a Note", icon: "✍️", path: "/notes" },
    { label: "Ask AI", icon: "💬", path: "/chat" },
    { label: "Plan My Day", icon: "📋", path: "/routine" }
  ];

  return (
    <div className={styles.home}>
      {/* Welcome Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.heroBadge}>
            ✨ YOUR PERSONAL PRODUCTIVITY SPACE
          </span>

          <h1>
            Welcome to Your <span>AI Daily Life Assistant</span>
          </h1>

          <p>
            Organize your daily activities, manage your tasks,
            save important notes and make your life more productive
            with the power of AI.
          </p>

          <div className={styles.heroActions}>
            <Link to="/tasks" className={styles.primaryButton}>
              Get Started <span>→</span>
            </Link>

            <Link to="/chat" className={styles.secondaryButton}>
              🤖 Talk to AI
            </Link>
          </div>
        </div>

        <div className={styles.heroIllustration}>
          <div className={styles.illustrationCircle}>
            <span>🤖</span>
          </div>
          <div className={styles.floatingIcon}>📅</div>
          <div className={styles.floatingIconTwo}>✅</div>
          <div className={styles.floatingIconThree}>💡</div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className={styles.quickSection}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>QUICK ACCESS</span>
            <h2>What would you like to do?</h2>
          </div>
        </div>

        <div className={styles.quickGrid}>
          {quickActions.map((action) => (
            <Link
              to={action.path}
              key={action.label}
              className={styles.quickAction}
            >
              <span className={styles.quickIcon}>{action.icon}</span>
              <span>{action.label}</span>
              <span className={styles.quickArrow}>→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className={styles.featuresSection}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>YOUR PERSONAL WORKSPACE</span>
            <h2>Explore Your Assistant</h2>
            <p>Everything you need to organize your everyday life.</p>
          </div>
        </div>

        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article
              key={feature.title}
              className={`${styles.featureCard} ${styles[feature.color]}`}
            >
              <div className={styles.featureTop}>
                <div className={styles.featureIcon}>
                  {feature.icon}
                </div>
                <span className={styles.cardArrow}>↗</span>
              </div>

              <h3>{feature.title}</h3>
              <p>{feature.description}</p>

              <Link to={feature.path} className={styles.featureLink}>
                {feature.action} <span>→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Productivity Banner */}
      <section className={styles.productivityBanner}>
        <div>
          <span className={styles.eyebrow}>DAILY MOTIVATION</span>
          <h2>Small steps create big achievements.</h2>
          <p>
            Stay consistent, organize your day and keep moving
            towards your goals.
          </p>
        </div>

        <div className={styles.motivationIcon}>🚀</div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <span>✨ AI Daily Life Assistant</span>
        <span>Organize Better. Learn Better. Live Better.</span>
      </footer>
    </div>
  );
}

export default Home;