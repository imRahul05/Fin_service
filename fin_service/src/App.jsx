import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import { FinanceRealtimeProvider } from "./context/FinanceRealtimeContext";
import { ThemeProvider } from "./context/ThemeContext";
import { CopilotProvider } from "./context/CopilotContext";
import { ToastProvider } from "./components/ui/toast";
import Navbar from "./components/common/Navbar";
import ProtectedRoute from "./components/common/ProtectedRoute";
import Loading from "./components/common/Loading";
import AppLayout from "./components/layout/AppLayout";
import { APP_ROUTES } from "./components/layout/nav";
import AICopilotDrawer from "./components/aiadvisor/AICopilotDrawer";

const Home = lazy(() => import("./pages/Home"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Scenarios = lazy(() => import("./pages/Scenarios"));
const FinanceInput = lazy(() => import("./pages/FinanceInput"));
const Profile = lazy(() => import("./pages/Profile"));
const AIAdvisor = lazy(() => import("./pages/AIAdvisor"));
const ContactUsPage = lazy(() => import("./pages/ContactUsPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

const APP_PAGES = [
  ["/dashboard", Dashboard],
  ["/analytics", Analytics],
  ["/scenarios", Scenarios],
  ["/finance-input", FinanceInput],
  ["/profile", Profile],
  ["/advisor", AIAdvisor],
];

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

function AppContent() {
  const { pathname } = useLocation();
  const isAppRoute = APP_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const showSiteNav = !isAppRoute && !AUTH_PAGES.includes(pathname);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow-lg">
        Skip to content
      </a>
      {showSiteNav && <Navbar />}
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/contact" element={<ContactUsPage />} />
          {APP_PAGES.map(([path, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Page />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {isAppRoute && <AICopilotDrawer />}
    </div>
  );
}

/** Providers only. The router is chosen in main.jsx. */
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FinanceRealtimeProvider>
          <ToastProvider>
            <CopilotProvider>
              <AppContent />
            </CopilotProvider>
          </ToastProvider>
        </FinanceRealtimeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
