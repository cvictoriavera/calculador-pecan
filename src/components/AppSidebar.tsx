import { Home, Sprout, CalendarRange, DollarSign, Settings, TrendingUp, Package, ArrowLeft, HelpCircle, BarChart3, Table2, User, LogOut, MoreVertical } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { useMemo } from "react";
import pecanIcon from "@/img/pecan-icon.svg";

function PecanLogoIcon({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Calculador Pecan"
      className={`block shrink-0 bg-accent ${className ?? ""}`}
      style={{
        WebkitMaskImage: `url("${pecanIcon}")`,
        maskImage: `url("${pecanIcon}")`,
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}

const projectMenuItems = [
  { title: "Inicio", url: "/dashboard", icon: Home },
  { title: "Mis Montes", url: "/montes", icon: Sprout },
  { title: "Campañas", url: "/campanas", icon: CalendarRange },
  { title: "Producción", url: "/produccion", icon: Package },
  { title: "Inversiones", url: "/inversiones", icon: DollarSign },
  { title: "Costos Operativos", url: "/costos", icon: TrendingUp },
  { title: "Configuración", url: "/config", icon: Settings },
];

const projectsMenuItems = [
  { title: "Mis Proyectos", url: "/projects", icon: Package },
];

const statisticalMenuItems = [
  { title: "Resumen ejecutivo", url: "/resumen-ejecutivo", icon: BarChart3 },
  { title: "Indicadores", url: "/indicadores", icon: Table2, adminOnly: true },
];

interface PecanWindowSettings {
  root?: string;
  logoutUrl?: string;
  isAdmin?: boolean;
  userRoles?: string[];
  userName?: string;
}

const getPecanSettings = (): PecanWindowSettings => {
  const win = window as Window & {
    pecanSettings?: PecanWindowSettings;
    wpApiSettings?: PecanWindowSettings;
  };
  return win.pecanSettings || win.wpApiSettings || {};
};

export function AppSidebar() {
  const { open } = useSidebar();
  const { user, isAdmin, isTrialMode, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const isGlobalPage = ['/projects', '/resumen-ejecutivo', '/indicadores'].includes(location.pathname);
  const menuItems = isGlobalPage ? projectsMenuItems : projectMenuItems;

  const visibleStatisticalMenuItems = useMemo(() => {
    return statisticalMenuItems.filter(item => !item.adminOnly || isAdmin);
  }, [isAdmin]);

  const producerName = useMemo(() => {
    const settings = getPecanSettings();
    return user?.name || user?.username || settings.userName || "Productor";
  }, [user]);

  const roleLabel = useMemo(() => {
    const settings = getPecanSettings();
    const roles: string[] = Array.isArray(user?.roles)
      ? user.roles
      : Array.isArray(settings.userRoles)
        ? settings.userRoles
        : [];
    if (isAdmin || roles.includes("administrator")) {
      return "Admin";
    }
    if (isTrialMode || roles.includes("subscriber")) {
      return "Suscriptor";
    }
    return "Socio";
  }, [user, isAdmin, isTrialMode]);

  const handleLogout = () => {
    logout();

    const settings = getPecanSettings();
    const apiRoot = typeof settings.root === 'string' ? settings.root : '';
    const homeBase = apiRoot.includes('/wp-json')
      ? apiRoot.split('/wp-json')[0].replace(/\/$/, '')
      : window.location.origin;
    const redirectTo = `${homeBase}/acceder/`;
    const fallbackLogoutUrl = `${homeBase}/wp-login.php?action=logout&redirect_to=${encodeURIComponent(redirectTo)}`;
    const rawLogoutUrl = settings.logoutUrl || fallbackLogoutUrl;
    const logoutUrl = typeof rawLogoutUrl === 'string'
      ? rawLogoutUrl.replace(/&amp;/g, '&')
      : fallbackLogoutUrl;

    window.location.replace(logoutUrl);
  };

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarContent className="flex flex-col h-full bg-sidebar">
        <div className="p-4 ">
          {open && (
            <div className="flex items-center gap-2.5">
              <PecanLogoIcon className="h-8 w-[20px]" />
              <div>
                <h1 className="text-base leading-snug m-0 font-bold text-accent">Calculador Pecán</h1>
                <p className="text-[13px] leading-tight m-0 text--foreground">Gestión de Costos</p>
              </div>
            </div>
          )}
          {!open && <PecanLogoIcon className="h-8 w-[20px] mx-auto" />}
        </div>

        {/* Menú Principal */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground">Menú Principal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/dashboard"}
                      className="hover:bg-accent/50 transition-colors no-underline"
                      activeClassName="bg-accent/50 text-sidebar-accent-foreground font-semibold no-underline"
                    >
                      <item.icon className="h-5 w-5" />
                      {open && <span className="ml-3">{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Panel Estadístico */}
        {visibleStatisticalMenuItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-sidebar-foreground/70">Panel Estadístico</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleStatisticalMenuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={item.url}
                        className="hover:bg-sidebar-accent transition-colors no-underline"
                        activeClassName="bg-sidebar-accent text-sidebar-primary font-semibold no-underline"
                      >
                        <item.icon className="h-5 w-5" />
                        {open && (
                          <div className="flex items-center justify-between w-full ml-3">
                            <span>{item.title}</span>
                            {item.adminOnly && (
                              <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-semibold border border-primary/20">
                                Admin
                              </span>
                            )}
                          </div>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Footer: Perfil de usuario */}
        <div className="mt-auto p-3 ">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    title={`${producerName} (${roleLabel})`}
                    className="flex items-center gap-3 w-full rounded-lg p-1.5 text-left hover:bg-sidebar-accent transition-colors cursor-pointer"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-primary mx-auto">
                      <User className="h-4 w-4" />
                    </div>
                    {open && (
                      <>
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-sm font-semibold text-sidebar-foreground truncate leading-tight">
                            {producerName}
                          </span>
                          <span className="text-xs text-sidebar-foreground/70 truncate leading-tight mt-0.5">
                            {roleLabel}
                          </span>
                        </div>
                        <MoreVertical className="h-4 w-4 shrink-0 text-sidebar-foreground/60" />
                      </>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="start" className="w-56">
                  {location.pathname !== "/projects" && (
                    <DropdownMenuItem onClick={() => navigate("/projects")}>
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Volver a Mis Proyectos
                    </DropdownMenuItem>
                  )}
                  {!isGlobalPage && (
                    <DropdownMenuItem onClick={() => navigate("/config")}>
                      <Settings className="h-4 w-4 mr-2" />
                      Configuración
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <a
                      href="mailto:asistenciausuariocapp@gmail.com"
                      className="flex items-center cursor-pointer no-underline"
                    >
                      <HelpCircle className="h-4 w-4 mr-2" />
                      Ayuda / Soporte
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
