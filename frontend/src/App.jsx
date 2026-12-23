import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import CosmosBackground from "./components/CosmosBackground";
import SignInPrompt from "./components/SignInPrompt";
import Layout from "./Layout";
import Login from "./screens/Login";
import Today from "./screens/Today";
import BrainDump from "./screens/BrainDump";
import RealityCheck from "./screens/RealityCheck";
import AtRisk from "./screens/AtRisk";
import Calendar from "./screens/Calendar";
import Habits from "./screens/Habits";
import WeeklyReview from "./screens/WeeklyReview";
import AICoach from "./screens/AICoach";
import Profile from "./screens/Profile";

function FullScreenLoader() {
  return (
    <div className="bg-background min-h-screen flex items-center justify-center">
      <span className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

// Preview mode: signed-out visitors may browse the app. Any action that would
// save data triggers a sign-in prompt (see api.js + SignInPrompt) rather than a
// hard redirect — so sign-in is required AFTER using features, not before.
function AppFrame({ children }) {
  const { loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <CosmosBackground />
        <SignInPrompt />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <AppFrame>
                <Layout />
              </AppFrame>
            }
          >
            <Route index element={<Today />} />
            <Route path="braindump" element={<BrainDump />} />
            <Route path="reality-check" element={<RealityCheck />} />
            <Route path="at-risk" element={<AtRisk />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="habits" element={<Habits />} />
            <Route path="review" element={<WeeklyReview />} />
            <Route path="coach" element={<AICoach />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
