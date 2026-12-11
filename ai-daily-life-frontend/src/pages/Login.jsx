import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Login.module.css";

function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        "https://ai-daily-life-assistant-79rl.onrender.com/api/auth/login/",
        {
          username: username.trim(),
          password: password,
        }
      );

      // Save authentication tokens
      localStorage.setItem("access_token", response.data.access);
      localStorage.setItem("refresh_token", response.data.refresh);
      localStorage.setItem("username", response.data.username || username);

      console.log("Login successful");

      navigate("/dashboard");
    } catch (err) {
  const responseData = err.response?.data;

  console.log(
    "LOGIN ERROR:",
    JSON.stringify(responseData, null, 2)
  );

  setError(
    responseData?.detail ||
    responseData?.error ||
    responseData?.message ||
    JSON.stringify(responseData) ||
    "Login failed. Please check your username and password."
  );
}finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <form onSubmit={handleLogin} className={styles.form}>
        <h1>Welcome Back!</h1>

        <p>Login to your AI Daily Life Assistant</p>

        {error && <p className={styles.error}>{error}</p>}

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={styles.input}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={styles.input}
          required
        />

        <button
          type="submit"
          disabled={loading}
          className={styles.button}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p>
          Don't have an account?{" "}
          <Link to="/register" className={styles.link}>
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Login;