import { Routes, Route } from "react-router-dom";

import LandingPage from "./pages/Landing/LandingPage";
import Features from "./pages/Landing/Features";
import HowItWorks from "./pages/Landing/HowItWorks";
import About from "./pages/Landing/About";
import SignUp from "./components/SignUp";
import SignIn from "./components/SignIn";
import ForgotPassword from "./components/ForgotPassword";
import Onboarding from "./components/Onboarding";

import ProtectedLayout from "./components/ProtectedLayout";
import Dashboard from "./pages/Dashboard/Dashboard";
import Transactions from "./pages/Dashboard/Transactions";
import Categories from "./pages/Dashboard/Categories";
import Insights from "./pages/Dashboard/Insights";
import FinancialPreferences from "./pages/Dashboard/FinancialPreferences";
import Budgets from "./pages/Dashboard/Budgets";
import SavingsGoals from "./pages/Dashboard/SavingsGoals";
import Reports from "./pages/Dashboard/Reports";
import Calendar from "./pages/Dashboard/Calendar";
import Subscriptions from "./pages/Dashboard/Subscriptions";
import Profile from "./pages/Dashboard/Profile";
import Notifications from "./pages/Dashboard/Notifications";

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/features" element={<Features />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/about" element={<About />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/signup" element={<SignUp />} />

      {/* Onboarding — after signup, before dashboard */}
      <Route path="/onboarding" element={<Onboarding />} />

      {/* Protected routes — wrapped in top-nav layout */}
      <Route element={<ProtectedLayout />}>
        <Route path="/dashboard"     element={<Dashboard />}             />
        <Route path="/transactions"  element={<Transactions />}          />
        <Route path="/categories"    element={<Categories />}            />
        <Route path="/insights"      element={<Insights />}              />
        <Route path="/financial"     element={<FinancialPreferences />}  />
        <Route path="/budgets"       element={<Budgets />}               />
        <Route path="/subscriptions" element={<Subscriptions />}         />
        <Route path="/savings"       element={<SavingsGoals />}          />
        <Route path="/reports"       element={<Reports />}               />
        <Route path="/calendar"      element={<Calendar />}              />
        <Route path="/profile"       element={<Profile />}               />
        <Route path="/notifications" element={<Notifications />}          />
      </Route>
    </Routes>
  );
}

export default App;
