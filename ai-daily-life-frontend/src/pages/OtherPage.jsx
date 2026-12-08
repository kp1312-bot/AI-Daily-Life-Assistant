import React from "react";
import { Link } from "react-router-dom";
import styles from "./OtherPage.module.css";

function OtherPage({ title = "New Feature" }) {
  const plannedFeatures = [
    {
      icon: "✨",
      name: "Smart Experience",
      description: "An easy-to-use interface designed to simplify your daily activities."
    },
    {
      icon: "🤖",
      name: "AI Integration",
      description: "Use AI-powered suggestions to make your work faster and smarter."
    },
    {
      icon: "📊",
      name: "Progress Tracking",
      description: "Track your activities, review progress and understand your performance."
    },
    {
      icon: "🔔",
      name: "Smart Notifications",
      description: "Stay informed with useful updates and important notifications."
    }
  ];

  const developmentSteps = [
    { number: "01", name: "Planning", status: "completed" },
    { number: "02", name: "UI Development", status: "in-progress" },
    { number: "03", name: "Backend Integration", status: "upcoming" },
    { number: "04", name: "Testing & Launch", status: "upcoming" }
  ];

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.badge}>
            <span className={styles.statusDot}></span>
            UNDER DEVELOPMENT
          </span>

          <h1>
            Welcome to <span>{title}</span>
          </h1>

          <p>
            We're building something useful to make your daily life
            easier, smarter and more productive.
          </p>

          <div className={styles.heroButtons}>
            <Link to="/" className={styles.primaryButton}>
              ← Back to Dashboard
            </Link>

            <a href="#features" className={styles.secondaryButton}>
              Explore Features ↓
            </a>
          </div>
        </div>

        <div className={styles.heroVisual}>
          <div className={styles.visualCircle}>
            <span>🚀</span>
          </div>
          <span className={styles.floatingOne}>💡</span>
          <span className={styles.floatingTwo}>⚡</span>
          <span className={styles.floatingThree}>✨</span>
        </div>
      </section>

      <section className={styles.infoSection}>
        <div className={styles.infoCard}>
          <span>🎯</span>
          <div>
            <h3>Our Goal</h3>
            <p>Build a useful everyday productivity tool.</p>
          </div>
        </div>

        <div className={styles.infoCard}>
          <span>🤖</span>
          <div>
            <h3>AI Powered</h3>
            <p>Bring intelligent features into your workflow.</p>
          </div>
        </div>

        <div className={styles.infoCard}>
          <span>📱</span>
          <div>
            <h3>Easy to Use</h3>
            <p>Enjoy a clean and responsive experience.</p>
          </div>
        </div>
      </section>

      <section className={styles.featuresSection} id="features">
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>WHAT'S COMING</span>
          <h2>Planned Features</h2>
          <p>Here are some capabilities planned for this section.</p>
        </div>

        <div className={styles.featureGrid}>
          {plannedFeatures.map((feature, index) => (
            <article className={styles.featureCard} key={feature.name}>
              <div className={styles.featureIcon}>{feature.icon}</div>
              <span className={styles.featureNumber}>
                FEATURE 0{index + 1}
              </span>
              <h3>{feature.name}</h3>
              <p>{feature.description}</p>
              <span className={styles.plannedLabel}>Planned</span>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.roadmapSection}>
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>OUR DEVELOPMENT JOURNEY</span>
          <h2>Development Roadmap</h2>
          <p>Our planned steps towards launching this feature.</p>
        </div>

        <div className={styles.roadmap}>
          {developmentSteps.map((step) => (
            <div className={styles.roadmapItem} key={step.number}>
              <div className={`${styles.roadmapNumber} ${styles[step.status]}`}>
                {step.status === "completed" ? "✓" : step.number}
              </div>

              <div className={styles.roadmapInfo}>
                <h3>{step.name}</h3>
                <span className={`${styles.roadmapStatus} ${styles[step.status]}`}>
                  {step.status === "in-progress"
                    ? "In Progress"
                    : step.status === "completed"
                    ? "Completed"
                    : "Upcoming"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.bottomBanner}>
        <div>
          <span className={styles.eyebrow}>AI DAILY LIFE ASSISTANT</span>
          <h2>Something great is on the way!</h2>
          <p>
            Explore other sections of your assistant while this feature
            is being developed.
          </p>
        </div>

        <Link to="/" className={styles.bannerButton}>
          Explore Dashboard →
        </Link>
      </section>

      <footer className={styles.footer}>
        <span>✨ AI Daily Life Assistant</span>
        <span>Organize Better. Live Smarter.</span>
      </footer>
    </main>
  );
}

export default OtherPage;