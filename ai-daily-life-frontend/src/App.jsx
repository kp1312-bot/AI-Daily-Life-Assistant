import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Profile from "./pages/Profile";
import Tasks from "./pages/Tasks";
import Notes from "./pages/Notes";
import Reminders from "./pages/Reminders";
import Calendar from "./pages/Calendar";
import Habits from "./pages/Habits";
import AIChat from "./pages/AIChat";
import DailyRoutine from "./pages/DailyRoutine";
import EnglishAssistant from "./pages/EnglishAssistant";
import OtherPage from "./pages/OtherPage";
import Journal from "./pages/Journal";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ChangePassword from "./pages/ChangePassword";

import Expenses from "./pages/Expenses";
import Goals from "./pages/Goals";
import GoalAnalytics from "./pages/GoalAnalytics";
import Pomodoro from "./pages/Pomodoro";
import AILiveTrainer from "./pages/AILiveTrainer";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/profile" element={<Profile />} />

            <Route path="/tasks" element={<Tasks />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/habits" element={<Habits />} />
            <Route path="/pomodoro" element={<Pomodoro />} />

            <Route path="/chat" element={<AIChat />} />
            <Route path="/routine" element={<DailyRoutine />} />
            <Route path="/english" element={<EnglishAssistant />} />
            <Route path="/ai-live-trainer" element={<AILiveTrainer />} />

            <Route path="/expenses" element={<Expenses />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/goal-analytics" element={<GoalAnalytics />} />
            <Route path="/journal" element={<Journal />} />

            <Route path="/change-password" element={<ChangePassword />} />

            <Route
              path="*"
              element={<OtherPage title="Page Not Found" />}
            />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;