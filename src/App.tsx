import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "@/contexts/AppContext";
import { Layout } from "@/components/Layout";
import Dashboard from "./pages/Dashboard";
import Montes from "./pages/Montes";
import Campanas from "./pages/Campanas";
import Produccion from "./pages/Produccion";
import Inversiones from "./pages/Inversiones";
import Costos from "./pages/Costos";
import Config from "./pages/Config";
import Onboarding from "./pages/Onboarding";
import Projects from "./pages/Projects";
import Indicadores from "./pages/Indicadores";
import ResumenEjecutivo from "./pages/ResumenEjecutivo";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const FallbackLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Cargando...</p>
    </div>
  </div>
);

function AppRouter() {
  const { isOnboardingComplete, isLoading, isLoggingOut, isChangingProject } = useApp();

  if (isLoading || isLoggingOut || isChangingProject) return <FallbackLoader />;

  if (!isOnboardingComplete) {
    return (
      <Routes>
        <Route path="/onboarding" element={<Layout><Onboarding /></Layout>} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
      <Route path="/montes" element={<Layout><Montes /></Layout>} />
      <Route path="/campanas" element={<Layout><Campanas /></Layout>} />
      <Route path="/produccion" element={<Layout><Produccion /></Layout>} />
      <Route path="/inversiones" element={<Layout><Inversiones /></Layout>} />
      <Route path="/costos" element={<Layout><Costos /></Layout>} />
      <Route path="/config" element={<Layout><Config /></Layout>} />
      <Route path="/projects" element={<Layout><Projects /></Layout>} />
      <Route path="/resumen-ejecutivo" element={<Layout><ResumenEjecutivo /></Layout>} />
      <Route path="/indicadores" element={<Layout><Indicadores /></Layout>} />
      <Route path="/onboarding" element={<Navigate to="/projects" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <ThemeProvider
    attribute="class"
    defaultTheme="light"
    enableSystem={false}
    storageKey="calculador-pecan-theme"
  >
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <HashRouter>
            <AppRouter />
          </HashRouter>
        </TooltipProvider>
      </AppProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
