import React, { useEffect, useState } from "react";
import axios from "axios";
import styles from "./Profile.module.css";

const API_URL = "https://ai-daily-life-assistant-79rl.onrender.com/api/auth/";

function Profile() {
  const [profile, setProfile] = useState(null);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("access_token")}`,
  });

  // LOAD PROFILE
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get(
          `${API_URL}profile/`,
          { headers: getHeaders() }
        );

        setProfile(response.data);
        setUsername(response.data.username);
        setEmail(response.data.email || "");

      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load profile. Please login again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // UPDATE PROFILE
  const handleUpdate = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await axios.put(
        `${API_URL}update-profile/`,
        {
          username,
          email,
        },
        {
          headers: getHeaders(),
        }
      );

      setProfile({
        ...profile,
        username: response.data.username,
        email: response.data.email,
      });

      localStorage.setItem("username", response.data.username);

      setEditing(false);
      setSuccess("Profile updated successfully!");

    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.error ||
        data?.username?.[0] ||
        "Unable to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // CANCEL EDIT
  const handleCancel = () => {
    setUsername(profile.username);
    setEmail(profile.email || "");
    setEditing(false);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return <div className={styles.message}>Loading profile...</div>;
  }

  if (error && !profile) {
    return <div className={styles.error}>{error}</div>;
  }

  if (!profile) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>

        <div className={styles.avatar}>👤</div>

        <h1>My Profile</h1>

        <p className={styles.subtitle}>
          Manage your account information
        </p>

        {error && <p className={styles.error}>{error}</p>}

        {success && <p className={styles.success}>{success}</p>}

        <form onSubmit={handleUpdate}>

          <div className={styles.info}>
            <label>Username</label>

            {editing ? (
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            ) : (
              <p>{profile.username}</p>
            )}
          </div>

          <div className={styles.info}>
            <label>Email Address</label>

            {editing ? (
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            ) : (
              <p>{profile.email || "Not provided"}</p>
            )}
          </div>

          <div className={styles.info}>
            <label>User ID</label>
            <p>{profile.id}</p>
          </div>

          <div className={styles.info}>
            <label>Account Created</label>
            <p>
              {new Date(profile.date_joined).toLocaleDateString()}
            </p>
          </div>

          {!editing ? (
            <button
              type="button"
              className={styles.editButton}
              onClick={() => {
                setEditing(true);
                setSuccess("");
                setError("");
              }}
            >
              ✏️ Edit Profile
            </button>
          ) : (
            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.saveButton}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          )}

        </form>
      </div>
    </div>
  );
}

export default Profile;