import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "@/components/Header";
import AuthGuard from "@/components/AuthGuard";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import AddPatient from "./pages/AddPatient";
import Assessment from "./pages/Assessment";
import AssessmentResults from "./pages/AssessmentResults";
import DoctorRegistration from "./pages/DoctorRegistration";
import PatientSelection from "./pages/PatientSelection";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import PatientProfilePage from "./pages/PatientProfilePage";
import RecentActivity from "./pages/RecentActivity";
import AssessmentReports from "./pages/AssessmentReports";
import AssessmentHistory from "./pages/AssessmentHistory";
import AuthTest from "./pages/AuthTest";
import PhotoDebug from "./pages/PhotoDebug";
import AudioTest from "./pages/AudioTest";
import ErrorBoundary from "./components/ErrorBoundary";
import NetworkStatus from "./components/NetworkStatus";
import HealthCheck from "./components/HealthCheck";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <NetworkStatus />
        <HealthCheck />
        <BrowserRouter>
          <div className="min-h-screen bg-background">
            <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/register" element={<DoctorRegistration />} />
            <Route path="/dashboard" element={
              <AuthGuard>
                <Header />
                <Dashboard />
              </AuthGuard>
            } />
            <Route path="/add-patient" element={
              <AuthGuard>
                <Header />
                <AddPatient />
              </AuthGuard>
            } />
            <Route path="/select-patient" element={
              <AuthGuard>
                <Header />
                <PatientSelection />
              </AuthGuard>
            } />
            <Route path="/assessment" element={
              <AuthGuard>
                <Header />
                <Assessment />
              </AuthGuard>
            } />
            <Route path="/assessment-results" element={
              <AuthGuard>
                <Header />
                <AssessmentResults />
              </AuthGuard>
            } />
            <Route path="/patient-profile/:id" element={
              <AuthGuard>
                <Header />
                <PatientProfilePage />
              </AuthGuard>
            } />
            <Route path="/recent-activity" element={
              <AuthGuard>
                <Header />
                <RecentActivity />
              </AuthGuard>
            } />
            <Route path="/assessment-reports" element={
              <AuthGuard>
                <Header />
                <AssessmentReports />
              </AuthGuard>
            } />
            <Route path="/assessment-history/:id" element={
              <AuthGuard>
                <Header />
                <AssessmentHistory />
              </AuthGuard>
            } />
            <Route path="/auth-test" element={<AuthTest />} />
            <Route path="/photo-debug" element={<PhotoDebug />} />
            <Route path="/audio-test" element={<AudioTest />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
