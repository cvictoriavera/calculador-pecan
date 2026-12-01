import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { useLocation } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { useUiStore } from "@/stores";
import { useIsLargeScreen } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { projects, campaigns, currentCampaign, setCurrentCampaign, currentProjectId, montes, isTrialMode } = useApp();
  const { setCurrentCampaign: setStoreCurrentCampaign, setActiveCampaign } = useUiStore();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const location = useLocation();
  const isGlobalPage = ['/projects', '/resumen-ejecutivo', '/indicadores'].includes(location.pathname);

  // 1. Detectamos si es pantalla gigante (> 1400px)
  const isLargeScreen = useIsLargeScreen();

  // 2. Estado controlado del sidebar
  // Iniciamos el estado basado en si la pantalla es grande
  const [sidebarOpen, setSidebarOpen] = useState(isLargeScreen);

  // 3. Efecto reactivo:
  // - Si la pantalla crece (>1400), se abre (true).
  // - Si la pantalla se reduce (<1400), se cierra/contrae (false).
  useEffect(() => {
    setSidebarOpen(isLargeScreen);
  }, [isLargeScreen]);

  // Resto de lógica de campañas...
  const totalArea = montes
    .filter(m => m.añoPlantacion <= currentCampaign)
    .reduce((acc, m) => acc + m.hectareas, 0);

  useEffect(() => {
    if (campaigns.length > 0) {
      const campaign = campaigns.find(c => c.year === currentCampaign);
      if (campaign) setActiveCampaign(campaign.id);
    }
  }, [campaigns, currentCampaign, setActiveCampaign]);

  const handleCampaignChange = (year: number) => {
    setCurrentCampaign(year);
    setStoreCurrentCampaign(year);
    const campaign = campaigns.find(c => c.year === year);
    if (campaign) setActiveCampaign(campaign.id);
  };
  
  return (
    <SidebarProvider 
      open={sidebarOpen} 
      onOpenChange={setSidebarOpen}
      // Opcional: Ajustar el ancho del sidebar si lo necesitas
      style={{
        "--sidebar-width": "16rem",
        "--sidebar-width-mobile": "18rem",
      } as React.CSSProperties}
    >
      <AppSidebar />
      <SidebarInset className="bg-background overflow-x-clip transition-all duration-300 ease-in-out md:peer-data-[state=collapsed]:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:shadow-none">
        <header className="h-16 flex items-center justify-between px-6 border-none bg-card dark:bg-background dark:border-b dark:border-border/50 md:rounded-t-xl">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-foreground" />
              
              {/* Bloque de selectores */}
              {!isGlobalPage && (
                <>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-muted-foreground hidden sm:inline">Proyecto:</span>
                    <span className="text-sm font-semibold text-foreground truncate">
                      {projects.find(p => p.id === currentProjectId)?.project_name || "Sin proyecto"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-muted-foreground hidden sm:inline">Campaña:</span>
                    <Select
                      value={currentCampaign.toString()}
                      onValueChange={(value) => handleCampaignChange(parseInt(value))}
                    >
                      <SelectTrigger className="w-[140px] sm:w-[180px] bg-cream">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {campaigns.filter(c => c && c.year).map((campaign) => (
                          <SelectItem key={campaign.id} value={campaign.year.toString()}>
                            Campaña {campaign.year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {isGlobalPage && location.pathname !== '/projects' && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    Panel Estadístico
                  </span>
                  <span className="text-muted-foreground text-xs hidden sm:inline">
                    / {location.pathname === '/indicadores' ? 'Indicadores' : 'Resumen Ejecutivo'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-4 text-sm">
              {!isGlobalPage && (
                <div className="text-right hidden sm:block">
                  <p className="text-muted-foreground m-0 text-xs">Área Total</p>
                  <p className="font-semibold text-foreground m-0">{totalArea.toFixed(1)} ha</p>
                </div>
              )}

              {/* Switch de tema Claro / Oscuro */}
              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className={cn(
                  "relative inline-flex h-7 w-[52px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isDark
                    ? "bg-muted border-border"
                    : "bg-muted/80 border-border/30"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none flex h-6 w-6 items-center justify-center rounded-full shadow-sm transition-transform duration-200",
                    isDark
                      ? "translate-x-6 bg-primary text-primary-foreground"
                      : "translate-x-0 bg-white text-amber-600"
                  )}
                >
                  {isDark ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : (
                    <Sun className="h-3.5 w-3.5" />
                  )}
                </span>
              </button>
            </div>
          </header>
          
          {isTrialMode && (
            <div className="bg-yellow-100 dark:bg-amber-950/50 border-b border-yellow-200 dark:border-amber-800/50 px-6 py-2 text-center">
              <p className="text-yellow-800 dark:text-amber-200 text-sm mb-0">
                <strong>Modo Prueba: Los datos de tus proyectos no se guardan permanentemente. Convertite en Socio de la CAPPECAN para acceder a todas las funciones de la herramienta. </strong> <a href="https://forms.gle/hcgwjZAgLoMjATcFA" target="_blank" rel="noopener noreferrer" className="underline font-semibold"><strong>HACE CLIC AQUI</strong></a>
              </p>
            </div>
          )}
        <div className="flex-1 p-4 sm:p-6 w-full">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
