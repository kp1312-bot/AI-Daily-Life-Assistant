import axios from "axios";

const api = axios.create({
  baseURL: "https://ai-daily-life-assistant-79rl.onrender.com",
});

api.interceptors.request.use(
  (config) => {
    // Get the token saved during login
    const token = localStorage.getItem("access_token");

    // Send the token to Django
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;