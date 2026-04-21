import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Toaster } from 'sonner';
import { LandingPage } from './pages/LandingPage';
import { NutritionistDashboard } from './pages/NutritionistDashboard';
import { PatientDashboard } from './pages/PatientDashboard';
import { AppShell } from './components/layout/AppShell';

function AppContent() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  if (!profile) {
    // This could happen if a user is authed but has no profile yet (e.g. initial register)
    return <LandingPage initialView="onboarding" />;
  }

  return (
    <AppShell>
      {profile.role === 'nutritionist' ? (
        <NutritionistDashboard />
      ) : (
        <PatientDashboard />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </ThemeProvider>
  );
}
