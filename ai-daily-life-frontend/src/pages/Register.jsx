import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Login.module.css";

function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await axios.post(
        "https://ai-daily-life-assistant-79rl.onrender.com/api/auth/register/",,
        {
          username,
          email,
          password,
        }
      );

      setSuccess("Registration successful! Redirecting to login...");

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (err) {
      const errors = err.response?.data;

      if (errors?.username) {
        setError(errors.username[0]);
      } else if (errors?.email) {
        setError(errors.email[0]);
      } else if (errors?.password) {
        setError(errors.password[0]);
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <form onSubmit={handleRegister} className={styles.form}>
        <h1>Create Account</h1>

        <p>Join AI Daily Life Assistant</p>

        {error && <p className={styles.error}>{error}</p>}

        {success && <p style={{ color: "green" }}>{success}</p>}

        <input
          type="text"
          placeholder="Enter username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={styles.input}
          required
        />

        <input
          type="email"
          placeholder="Enter email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={styles.input}
          required
        />

        <input
          type="password"
          placeholder="Enter password (minimum 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={styles.input}
          minLength={8}
          required
        />

        <button
          type="submit"
          disabled={loading}
          className={styles.button}
        >
          {loading ? "Creating Account..." : "Register"}
        </button>

        <p>
          Already have an account?{" "}
          <Link to="/login" className={styles.link}>
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Register;