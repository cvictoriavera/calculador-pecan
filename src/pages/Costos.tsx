import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "next-themes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Scale,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Fuel,
  Users,
  Zap,
  Wheat,
  FileText,
  Wrench,
  FlaskConical,
  MoreHorizontal,
  Sprout,
  Leaf,
  Pill,
  Bug,
  ArrowRight,
  Trees,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
  Database,
} from "lucide-react";
import AddCostoSheet from "@/components/costos/AddCostoSheet";
import { useDataStore } from "@/stores";
import { useApp } from "@/contexts/AppContext";
import { useCalculationsStore } from "@/stores/calculationsStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getBenchmarkIndicadores } from "@/services/indicadoresService";

// Definición y estilos de cada rubro/categoría
export interface CategoryConfig {
  id: string;
  label: string;
  color: string;
  icon: any;
}

const CATEGORIES_CONFIG: Record<string, CategoryConfig> = {
  "mano-obra": {
    id: "mano-obra",
    label: "Mano de Obra",
    color: "#a37764",
    icon: Users,
  },
  cosecha: {
    id: "cosecha",
    label: "Cosecha",
    color: "#6b4c42",
    icon: Wheat,
  },
  energia: {
    id: "energia",
    label: "Energía",
    color: "#c49a6c",
    icon: Zap,
  },
  mantenimientos: {
    id: "mantenimientos",
    label: "Mantenimientos",
    color: "#8a655a",
    icon: Wrench,
  },
  combustible: {
    id: "combustible",
    label: "Combustible",
    color: "#c39e88",
    icon: Fuel,
  },
  insumos: {
    id: "insumos",
    label: "Insumos",
    color: "#baab92",
    icon: FlaskConical,
  },
  "gastos-admin": {
    id: "gastos-admin",
    label: "Administración",
    color: "#a28777",
    icon: FileText,
  },
  "costos-oportunidad": {
    id: "costos-oportunidad",
    label: "Oportunidad",
    color: "#E4C7B8",
    icon: TrendingUp,
  },
  otros: {
    id: "otros",
    label: "Otros",
    color: "#7c7168",
    icon: MoreHorizontal,
  },
};

export interface InsumoTypeConfig {
  id: string;
  label: string;
  color: string;
  icon: any;
}

const INSUMOS_CONFIG: Record<string, InsumoTypeConfig> = {
  "fertilizantes-suelo": {
    id: "fertilizantes-suelo",
    label: "Fertilizantes al suelo",
    color: "#16a34a",
    icon: Sprout,
  },
  "fertilizantes-foliares": {
    id: "fertilizantes-foliares",
    label: "Fertilizantes foliares",
    color: "#059669",
    icon: Leaf,
  },
  fungicidas: {
    id: "fungicidas",
    label: "Fungicidas",
    color: "#2563eb",
    icon: Pill,
  },
  herbicidas: {
    id: "herbicidas",
    label: "Herbicidas",
    color: "#ea580c",
    icon: Zap,
  },
  insecticidas: {
    id: "insecticidas",
    label: "Insecticidas",
    color: "#dc2626",
    icon: Bug,
  },
  otros: {
    id: "otros",
    label: "Otros insumos",
    color: "#64748b",
    icon: MoreHorizontal,
  },
};

const categoriaLabels: Record<string, string> = {
  insumos: "Insumos",
  combustible: "Combustible",
  "mano-obra": "Mano de Obra",
  energia: "Energía",
  cosecha: "Cosecha",
  "gastos-admin": "Administración",
  mantenimientos: "Mantenimientos",
  "costos-oportunidad": "Oportunidad",
  otros: "Otros",
};

const categoriaColors: Record<string, string> = {
  insumos: "#baab92",
  combustible: "#c39e88",
  "mano-obra": "#a37764",
  energia: "#c49a6c",
  cosecha: "#6b4c42",
  "gastos-admin": "#a28777",
  mantenimientos: "#8a655a",
  "costos-oportunidad": "#E4C7B8",
  otros: "#7c7168",
};

// Formateadores numéricos de estilo argentino (como en los screenshots)
const formatCurrency = (val: number) => {
  return `$${Math.round(val).toLocaleString("es-AR")}`;
};

const formatDecimal = (val: number, decimals = 2) => {
  return val.toLocaleString("es-AR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

// Perfiles de referencia de la media de productores segmentados por edad de monte
export interface BenchmarkProfile {
  label: string;
  description: string;
  kilosPorHa: number;
  totalCostosHa: number;
  totalCostosKg: number;
  byCategoryHa: Record<string, number>;
  byCategoryKg: Record<string, number>;
}

export const BENCHMARK_BY_AGE: Record<
  "young" | "9-11",
  BenchmarkProfile
> = {
  young: {
    label: "Formación (1 a 5 años)",
    description: "Montes en desarrollo vegetativo temprano, sin cosecha comercial aún.",
    kilosPorHa: 0,
    totalCostosHa: 1940,
    totalCostosKg: 0,
    byCategoryHa: {
      insumos: 350,
      combustible: 120,
      "mano-obra": 850,
      energia: 180,
      cosecha: 0,
      "gastos-admin": 380,
      mantenimientos: 60,
      "costos-oportunidad": 0,
      otros: 0,
    },
    byCategoryKg: {
      insumos: 0,
      combustible: 0,
      "mano-obra": 0,
      energia: 0,
      cosecha: 0,
      "gastos-admin": 0,
      mantenimientos: 0,
      "costos-oportunidad": 0,
      otros: 0,
    },
  },
  "9-11": {
    label: "9 a 11 años (Producción media)",
    description: "Promedio de referencia en montes de 9 a 11 años.",
    kilosPorHa: 644,
    totalCostosHa: 3421,
    totalCostosKg: 5.31,
    byCategoryHa: {
      insumos: 637,
      combustible: 188,
      "mano-obra": 1273,
      energia: 296,
      cosecha: 359,
      "gastos-admin": 572,
      mantenimientos: 95,
      "costos-oportunidad": 0,
      otros: 1,
    },
    byCategoryKg: {
      insumos: 0.99,
      combustible: 0.29,
      "mano-obra": 1.98,
      energia: 0.46,
      cosecha: 0.56,
      "gastos-admin": 0.89,
      mantenimientos: 0.15,
      "costos-oportunidad": 0,
      otros: 0,
    },
  },
};

const Costos = () => {
  const { currentProjectId, campaigns, currentCampaign, setCurrentCampaign, costsLoading, montes, initialYear } = useApp();
  const costs = useDataStore((state) => state.costs);
  const addCost = useDataStore((state) => state.addCost);
  const updateCost = useDataStore((state) => state.updateCost);
  const deleteCost = useDataStore((state) => state.deleteCost);
  const loadAllProductions = useDataStore((state) => state.loadAllProductions);
  const productions = useDataStore((state) => state.productions);
  const {
    getCostByCategory,
    getTotalCostsByCampaign,
    getTotalProductionByCampaign,
    getCostPerHaByCategory,
    getCostPerKgByCategory,
    getCostPerHaByRubro,
    getCostPerKgByRubro,
    getInsumosBreakdown,
    getInsumosCostPerHa,
    getInsumosCostPerKg,
    getTotalCostsVariation,
    getCostPerHaVariation,
    getCostPerKgVariation,
    getProductionPerHaVariation,
  } = useCalculationsStore();

  // Tabs principales: "resumen" | "historico" | "comparaciones"
  const [activeTab, setActiveTab] = useState<"resumen" | "historico" | "comparaciones">("resumen");
  const [showAllRubrosDistribution, setShowAllRubrosDistribution] = useState<boolean>(false);
  const [visibleLegendCount, setVisibleLegendCount] = useState<number>(99);
  const legendContainerRef = useRef<HTMLDivElement | null>(null);
  const legendMeasureRef = useRef<HTMLDivElement | null>(null);

  // Filtros de evolución histórica
  const { resolvedTheme } = useTheme();
  const isDarkTheme = resolvedTheme === "dark";
  const [selectedHistoricalRubro, setSelectedHistoricalRubro] = useState<string>("all");
  const [timeRangeFilter, setTimeRangeFilter] = useState<"all" | "last3" | "last5" | "custom">("last5");
  const [mostrarCostoKg, setMostrarCostoKg] = useState<boolean>(true);

  const selectedHistoricalCategory =
    selectedHistoricalRubro !== "all"
      ? CATEGORIES_CONFIG[selectedHistoricalRubro]
      : undefined;
  const historicalBarColor =
    selectedHistoricalCategory?.color ||
    (selectedHistoricalRubro !== "all"
      ? categoriaColors[selectedHistoricalRubro]
      : undefined) ||
    (isDarkTheme ? "#c39e88" : "#54443e");
  const historicalBarLabel = selectedHistoricalCategory
    ? `Costo Total (${selectedHistoricalCategory.label})`
    : "Costo Total";
  const historicalLineLabel = selectedHistoricalCategory
    ? `Costo por Kilo (${selectedHistoricalCategory.label})`
    : "Costo por Kilo";

  // Estados para Tab 3: Comparaciones
  const [ageRangePreset, setAgeRangePreset] = useState<"young" | "9-11" | "custom">("9-11");
  const [customMinAge, setCustomMinAge] = useState<number>(1);
  const [customMaxAge, setCustomMaxAge] = useState<number>(15);
  const [comparisonMetric, setComparisonMetric] = useState<"ha" | "kg">("ha");
  const [dbBenchmark, setDbBenchmark] = useState<BenchmarkProfile | null>(null);
  const [benchmarkLoading, setBenchmarkLoading] = useState<boolean>(false);
  const [benchmarkInfo, setBenchmarkInfo] = useState<{
    producersCount: number;
    totalHas: number;
    isFallback: boolean;
  } | null>(null);

  // Modal intervalo de años (Screenshot 3)
  const [intervalModalOpen, setIntervalModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"filtrar" | "comparar">("filtrar");
  const [modalRadioOption, setModalRadioOption] = useState<"last3" | "last5" | "custom">("custom");
  const [customStartYear, setCustomStartYear] = useState<number>(2010);
  const [customEndYear, setCustomEndYear] = useState<number>(2026);

  // Sheets y diálogos de edición / eliminación
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCosto, setEditingCosto] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [costoToDelete, setCostoToDelete] = useState<any>(null);

  // Cargar producciones para calcular Kilos Reales Cosechados
  useEffect(() => {
    if (campaigns && campaigns.length > 0) {
      loadAllProductions(campaigns);
    }
  }, [campaigns, loadAllProductions]);

  // Selección segura de la campaña actual
  const currentCampaignObj = useMemo(() => {
    return campaigns.find((c) => Number(c.year) === Number(currentCampaign));
  }, [campaigns, currentCampaign]);

  // Total costos operativos de la campaña actual
  const totalCostos = currentCampaignObj ? getTotalCostsByCampaign(currentCampaignObj.id) : 0;

  // Total área plantada hasta la campaña actual
  const totalAreaPlantada = useMemo(() => {
    return montes
      .filter((monte) => monte.añoPlantacion <= currentCampaign)
      .reduce((sum, monte) => sum + monte.hectareas, 0);
  }, [montes, currentCampaign]);

  // Costo total por hectárea
  const costoPorHectarea = totalAreaPlantada > 0 ? totalCostos / totalAreaPlantada : 0;

  // Kilos cosechados en la campaña actual
  const totalKilos = currentCampaignObj ? getTotalProductionByCampaign(currentCampaignObj.id) : 0;

  // Kilos cosechados por hectárea en la campaña actual
  const kilosPorHectarea = totalAreaPlantada > 0 ? totalKilos / totalAreaPlantada : 0;

  // Costo por Kilo
  const costoPorKilo = totalKilos > 0 ? totalCostos / totalKilos : 0;

  // Costos registrados filtrados para la campaña actual
  const costosFiltered = useMemo(() => {
    if (!currentCampaignObj) return [];
    return costs.filter((c: any) => String(c.campaign_id) === String(currentCampaignObj.id));
  }, [costs, currentCampaignObj]);

  // Costos por categoría de la campaña actual
  const costsByCategory = useMemo(() => {
    if (!currentCampaignObj) return {};
    return getCostByCategory(currentCampaignObj.id);
  }, [currentCampaignObj, getCostByCategory, costs]);

  // Costos por hectárea por categoría de la campaña actual
  const costsPerHaByCategory = useMemo(() => {
    if (!currentCampaignObj || totalAreaPlantada <= 0) return {};
    return getCostPerHaByCategory(currentCampaignObj.id, totalAreaPlantada);
  }, [currentCampaignObj, getCostPerHaByCategory, totalAreaPlantada, costs]);

  // Costos por kilo por categoría de la campaña actual
  const costsPerKgByCategory = useMemo(() => {
    if (!currentCampaignObj || totalKilos <= 0) return {};
    return getCostPerKgByCategory(currentCampaignObj.id, totalKilos);
  }, [currentCampaignObj, getCostPerKgByCategory, totalKilos, costs]);

  // Funciones específicas para calcular costos/ha y costos/kg por rubro
  const calcularCostoPorHaRubro = useCallback(
    (category: string) => {
      if (!currentCampaignObj || totalAreaPlantada <= 0) return 0;
      return getCostPerHaByRubro(currentCampaignObj.id, category, totalAreaPlantada);
    },
    [currentCampaignObj, totalAreaPlantada, getCostPerHaByRubro, costs]
  );

  const calcularCostoPorKgRubro = useCallback(
    (category: string) => {
      if (!currentCampaignObj || totalKilos <= 0) return 0;
      return getCostPerKgByRubro(currentCampaignObj.id, category, totalKilos);
    },
    [currentCampaignObj, totalKilos, getCostPerKgByRubro, costs]
  );

  // Insumos breakdown y costos por ha y kg
  const insumosBreakdown = useMemo(() => {
    if (!currentCampaignObj) return {};
    return getInsumosBreakdown(currentCampaignObj.id);
  }, [currentCampaignObj, getInsumosBreakdown, costs]);

  const insumosCostPerHa = useMemo(() => {
    if (!currentCampaignObj || totalAreaPlantada <= 0) return {};
    return getInsumosCostPerHa(currentCampaignObj.id, totalAreaPlantada);
  }, [currentCampaignObj, getInsumosCostPerHa, totalAreaPlantada, costs]);

  const insumosCostPerKg = useMemo(() => {
    if (!currentCampaignObj || totalKilos <= 0) return {};
    return getInsumosCostPerKg(currentCampaignObj.id, totalKilos);
  }, [currentCampaignObj, getInsumosCostPerKg, totalKilos, costs]);

  const totalInsumosAmount = useMemo(() => {
    return Object.values(insumosBreakdown).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [insumosBreakdown]);

  const totalInsumosCostoPorHa = totalAreaPlantada > 0 ? totalInsumosAmount / totalAreaPlantada : 0;
  const totalInsumosCostoPorKg = totalKilos > 0 ? totalInsumosAmount / totalKilos : 0;


  // Campañas ordenadas para navegación previa / siguiente
  const sortedCampaignYears = useMemo(() => {
    const years = Array.from(new Set(campaigns.map((c) => Number(c.year)))).sort((a, b) => a - b);
    return years;
  }, [campaigns]);

  const currentYearNum = Number(currentCampaign);
  const currentYearIndex = sortedCampaignYears.indexOf(currentYearNum);
  const prevCampaignYear = currentYearIndex > 0 ? sortedCampaignYears[currentYearIndex - 1] : null;
  const nextCampaignYear =
    currentYearIndex >= 0 && currentYearIndex < sortedCampaignYears.length - 1
      ? sortedCampaignYears[currentYearIndex + 1]
      : null;

  // Campaña anterior y su superficie plantada
  const prevCampaignObj = useMemo(() => {
    if (!prevCampaignYear) return null;
    return campaigns.find((c) => Number(c.year) === Number(prevCampaignYear)) || null;
  }, [campaigns, prevCampaignYear]);

  const prevTotalAreaPlantada = useMemo(() => {
    if (!prevCampaignYear) return 0;
    return montes
      .filter((monte) => monte.añoPlantacion <= prevCampaignYear)
      .reduce((sum, monte) => sum + monte.hectareas, 0);
  }, [montes, prevCampaignYear]);

  // Variaciones de las 4 KPIs respecto a la campaña anterior
  const totalCostosVariation = useMemo(() => {
    if (!currentCampaignObj) return { current: 0, previous: 0, diff: 0, percentage: null };
    return getTotalCostsVariation(currentCampaignObj.id, prevCampaignObj?.id);
  }, [currentCampaignObj, prevCampaignObj, getTotalCostsVariation, costs]);

  const costoPorHaVariation = useMemo(() => {
    if (!currentCampaignObj) return { current: 0, previous: 0, diff: 0, percentage: null };
    return getCostPerHaVariation(
      currentCampaignObj.id,
      prevCampaignObj?.id,
      totalAreaPlantada,
      prevTotalAreaPlantada
    );
  }, [
    currentCampaignObj,
    prevCampaignObj,
    totalAreaPlantada,
    prevTotalAreaPlantada,
    getCostPerHaVariation,
    costs,
  ]);

  const costoPorKgVariation = useMemo(() => {
    if (!currentCampaignObj) return { current: 0, previous: 0, diff: 0, percentage: null };
    return getCostPerKgVariation(currentCampaignObj.id, prevCampaignObj?.id);
  }, [currentCampaignObj, prevCampaignObj, getCostPerKgVariation, costs, productions]);


  const kilosPorHaVariation = useMemo(() => {
    if (!currentCampaignObj) return { current: 0, previous: 0, diff: 0, percentage: null };
    return getProductionPerHaVariation(
      currentCampaignObj.id,
      prevCampaignObj?.id,
      totalAreaPlantada,
      prevTotalAreaPlantada
    );
  }, [
    currentCampaignObj,
    prevCampaignObj,
    totalAreaPlantada,
    prevTotalAreaPlantada,
    getProductionPerHaVariation,
    productions,
  ]);

  // Año anterior para la comparación de KPIs (usa la campaña anterior si existe o el año calendario previo)
  const prevYearForComparison = prevCampaignYear ?? (currentYearNum - 1);
  const hasPrevTotalCosts = Boolean(prevCampaignObj && totalCostosVariation.previous > 0);
  const hasPrevCostPerHa = Boolean(prevCampaignObj && costoPorHaVariation.previous > 0);
  const hasPrevProduction = Boolean(prevCampaignObj && kilosPorHaVariation.previous > 0);
  const hasPrevCostPerKg = Boolean(prevCampaignObj && costoPorKgVariation.previous > 0);

  // Kilos cosechados en la campaña anterior
  const prevTotalKilos = useMemo(() => {
    if (!prevCampaignObj) return 0;
    return getTotalProductionByCampaign(prevCampaignObj.id);
  }, [prevCampaignObj, getTotalProductionByCampaign, productions]);

  // Costos por categoría de la campaña anterior
  const prevCostsByCategory = useMemo(() => {
    if (!prevCampaignObj) return {};
    return getCostByCategory(prevCampaignObj.id);
  }, [prevCampaignObj, getCostByCategory, costs]);

  // Costos por ha y por kg por categoría de la campaña anterior
  const prevCostsPerHaByCategory = useMemo(() => {
    if (!prevCampaignObj || prevTotalAreaPlantada <= 0) return {};
    return getCostPerHaByCategory(prevCampaignObj.id, prevTotalAreaPlantada);
  }, [prevCampaignObj, getCostPerHaByCategory, prevTotalAreaPlantada, costs]);

  const prevCostsPerKgByCategory = useMemo(() => {
    if (!prevCampaignObj || prevTotalKilos <= 0) return {};
    return getCostPerKgByCategory(prevCampaignObj.id, prevTotalKilos);
  }, [prevCampaignObj, getCostPerKgByCategory, prevTotalKilos, costs]);

  // Insumos breakdown y costos por ha y kg de la campaña anterior
  const prevInsumosBreakdown = useMemo(() => {
    if (!prevCampaignObj) return {};
    return getInsumosBreakdown(prevCampaignObj.id);
  }, [prevCampaignObj, getInsumosBreakdown, costs]);

  const prevInsumosCostPerHa = useMemo(() => {
    if (!prevCampaignObj || prevTotalAreaPlantada <= 0) return {};
    return getInsumosCostPerHa(prevCampaignObj.id, prevTotalAreaPlantada);
  }, [prevCampaignObj, getInsumosCostPerHa, prevTotalAreaPlantada, costs]);

  const prevInsumosCostPerKg = useMemo(() => {
    if (!prevCampaignObj || prevTotalKilos <= 0) return {};
    return getInsumosCostPerKg(prevCampaignObj.id, prevTotalKilos);
  }, [prevCampaignObj, getInsumosCostPerKg, prevTotalKilos, costs]);

  const prevTotalInsumosAmount = useMemo(() => {
    return Object.values(prevInsumosBreakdown).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [prevInsumosBreakdown]);

  const prevTotalInsumosCostoPorHa =
    prevTotalAreaPlantada > 0 ? prevTotalInsumosAmount / prevTotalAreaPlantada : 0;
  const prevTotalInsumosCostoPorKg =
    prevTotalKilos > 0 ? prevTotalInsumosAmount / prevTotalKilos : 0;

  // Función utilitaria para calcular variación entre campaña actual y anterior
  const calcVariation = useCallback((currentVal: number, prevVal: number) => {
    if (!prevCampaignObj || prevVal <= 0 || currentVal <= 0) {
      return { diff: currentVal - prevVal, percentage: null };
    }
    const diff = currentVal - prevVal;
    const percentage = (diff / prevVal) * 100;
    return { diff, percentage };
  }, [prevCampaignObj]);

  // Variaciones de totales de insumos para el footer de la tabla
  const totalInsumosVariation = useMemo(() => {
    return calcVariation(totalInsumosAmount, prevTotalInsumosAmount);
  }, [calcVariation, totalInsumosAmount, prevTotalInsumosAmount]);

  const totalInsumosCostoPorHaVariation = useMemo(() => {
    return calcVariation(totalInsumosCostoPorHa, prevTotalInsumosCostoPorHa);
  }, [calcVariation, totalInsumosCostoPorHa, prevTotalInsumosCostoPorHa]);

  const totalInsumosCostoPorKgVariation = useMemo(() => {
    return calcVariation(totalInsumosCostoPorKg, prevTotalInsumosCostoPorKg);
  }, [calcVariation, totalInsumosCostoPorKg, prevTotalInsumosCostoPorKg]);

  // Lista de insumos para la tabla de detalle de insumos con variaciones
  const insumosList = useMemo(() => {
    return Object.entries(INSUMOS_CONFIG).map(([key, config]) => {
      const amount = insumosBreakdown[key] || 0;
      const costoPorHa =
        insumosCostPerHa[key] ?? (totalAreaPlantada > 0 ? amount / totalAreaPlantada : 0);
      const costoPorKg =
        insumosCostPerKg[key] ?? (totalKilos > 0 ? amount / totalKilos : 0);

      const prevAmount = prevInsumosBreakdown[key] || 0;
      const prevCostoPorHa =
        prevInsumosCostPerHa[key] ??
        (prevTotalAreaPlantada > 0 ? prevAmount / prevTotalAreaPlantada : 0);
      const prevCostoPorKg =
        prevInsumosCostPerKg[key] ??
        (prevTotalKilos > 0 ? prevAmount / prevTotalKilos : 0);

      const varTotal = calcVariation(amount, prevAmount);
      const varCostoPorHa = calcVariation(costoPorHa, prevCostoPorHa);
      const varCostoPorKg = calcVariation(costoPorKg, prevCostoPorKg);

      return {
        key,
        label: config.label,
        color: config.color,
        icon: config.icon,
        amount,
        costoPorHa,
        costoPorKg,
        varTotal,
        varCostoPorHa,
        varCostoPorKg,
      };
    });
  }, [
    insumosBreakdown,
    insumosCostPerHa,
    insumosCostPerKg,
    totalAreaPlantada,
    totalKilos,
    prevInsumosBreakdown,
    prevInsumosCostPerHa,
    prevInsumosCostPerKg,
    prevTotalAreaPlantada,
    prevTotalKilos,
    calcVariation,
  ]);

  // Helper para renderizar badges de variación en las tablas
  const renderVariationBadge = useCallback(
    (diff: number, percentage: number | null) => {
      if (percentage === null || !prevCampaignObj) return null;
      const isPositive = diff > 0;
      const isNegative = diff < 0;

      return (
        <span
          className={cn(
            "inline-flex items-center gap-0.5 text-[11px] font-semibold shrink-0",
            isPositive
              ? "text-[#c9534b] dark:text-[#e06c65]"
              : isNegative
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-[#8f827a] dark:text-muted-foreground"
          )}
          title={
            prevCampaignYear
              ? isPositive
                ? `+${formatDecimal(percentage, 1)}% vs ${prevCampaignYear}`
                : `${formatDecimal(percentage, 1)}% vs ${prevCampaignYear}`
              : undefined
          }
        >
          {isPositive ? (
            <TrendingUp className="w-3 h-3 shrink-0" />
          ) : isNegative ? (
            <TrendingDown className="w-3 h-3 shrink-0" />
          ) : null}
          {isPositive ? "+" : ""}
          {formatDecimal(percentage, 1)}%
        </span>
      );
    },
    [prevCampaignObj, prevCampaignYear]
  );

  // Lista de rubros con desglose y porcentajes para la campaña actual (orden descendente)
  const breakdownList = useMemo(() => {
    return Object.entries(CATEGORIES_CONFIG)
      .map(([key, config]) => {
        const amount = costsByCategory[key] || 0;
        const percentage = totalCostos > 0 ? (amount / totalCostos) * 100 : 0;
        return {
          key,
          label: config.label,
          color: config.color,
          amount,
          percentage,
        };
      })
      .sort((a, b) => {
        if (b.percentage !== a.percentage) {
          return b.percentage - a.percentage;
        }
        return a.label.localeCompare(b.label);
      });
  }, [costsByCategory, totalCostos]);

  // Rubros activos (con costo > 0) para la barra horizontal de distribución
  const activeBreakdownList = useMemo(() => {
    return breakdownList.filter((item) => item.amount > 0);
  }, [breakdownList]);

  // Calcular cuántas etiquetas de rubros entran en una fila según el ancho disponible
  useEffect(() => {
    if (activeTab !== "resumen" || activeBreakdownList.length === 0) return;

    const calculateVisibleCount = () => {
      const container = legendContainerRef.current;
      const measureEl = legendMeasureRef.current;
      if (!container || !measureEl) return;

      const containerWidth = container.clientWidth;
      if (containerWidth <= 0) return;

      const itemNodes = Array.from(
        measureEl.querySelectorAll<HTMLElement>("[data-legend-item]")
      );
      const moreNode = measureEl.querySelector<HTMLElement>("[data-legend-more]");
      const gap = 16; // gap-x-4
      const moreWidth = moreNode ? Math.ceil(moreNode.getBoundingClientRect().width) : 64;

      const itemWidths = itemNodes.map((el) => Math.ceil(el.getBoundingClientRect().width));
      const totalWidthAll =
        itemWidths.reduce((sum, w) => sum + w, 0) +
        Math.max(0, itemWidths.length - 1) * gap;

      if (totalWidthAll <= containerWidth) {
        setVisibleLegendCount(activeBreakdownList.length);
        return;
      }

      let used = 0;
      let count = 0;
      for (let i = 0; i < itemWidths.length; i++) {
        const nextWidth = (count > 0 ? gap : 0) + itemWidths[i];
        if (used + nextWidth + gap + moreWidth <= containerWidth) {
          used += nextWidth;
          count++;
        } else {
          break;
        }
      }

      setVisibleLegendCount(Math.max(1, count));
    };

    calculateVisibleCount();

    const observer = new ResizeObserver(() => {
      calculateVisibleCount();
    });
    if (legendContainerRef.current) {
      observer.observe(legendContainerRef.current);
    }

    return () => observer.disconnect();
  }, [activeBreakdownList, activeTab]);

  // Rubros que tienen costos en esta campaña para la tabla de "Detalle de Costos"
  const registeredCategoriesList = useMemo(() => {
    return Object.entries(CATEGORIES_CONFIG)
      .filter(([key]) => (costsByCategory[key] || 0) > 0)
      .map(([key, config]) => {
        const amount = costsByCategory[key] || 0;
        const matchingCost = costosFiltered.find((c: any) => c.category === key);
        const costoPorHa =
          costsPerHaByCategory[key] !== undefined
            ? costsPerHaByCategory[key]
            : calcularCostoPorHaRubro(key);
        const costoPorKg =
          costsPerKgByCategory[key] !== undefined
            ? costsPerKgByCategory[key]
            : calcularCostoPorKgRubro(key);

        const prevAmount = prevCostsByCategory[key] || 0;
        const prevCostoPorHa =
          prevCostsPerHaByCategory[key] !== undefined
            ? prevCostsPerHaByCategory[key]
            : prevTotalAreaPlantada > 0
              ? prevAmount / prevTotalAreaPlantada
              : 0;
        const prevCostoPorKg =
          prevCostsPerKgByCategory[key] !== undefined
            ? prevCostsPerKgByCategory[key]
            : prevTotalKilos > 0
              ? prevAmount / prevTotalKilos
              : 0;

        const varTotal = calcVariation(amount, prevAmount);
        const varCostoPorHa = calcVariation(costoPorHa, prevCostoPorHa);
        const varCostoPorKg = calcVariation(costoPorKg, prevCostoPorKg);

        return {
          key,
          label: config.label,
          color: config.color,
          icon: config.icon,
          amount,
          costoPorHa,
          costoPorKg,
          varTotal,
          varCostoPorHa,
          varCostoPorKg,
          cost: matchingCost,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [
    costsByCategory,
    costosFiltered,
    costsPerHaByCategory,
    costsPerKgByCategory,
    calcularCostoPorHaRubro,
    calcularCostoPorKgRubro,
    prevCostsByCategory,
    prevCostsPerHaByCategory,
    prevCostsPerKgByCategory,
    prevTotalAreaPlantada,
    prevTotalKilos,
    calcVariation,
  ]);

  // Rubro con mayor costo por hectárea en la campaña actual
  const highestCostoPorHaRubro = useMemo(() => {
    if (!registeredCategoriesList || registeredCategoriesList.length === 0) return null;
    const itemsWithCosto = registeredCategoriesList.filter((item) => item.costoPorHa > 0);
    if (itemsWithCosto.length === 0) return null;
    return [...itemsWithCosto].sort((a, b) => b.costoPorHa - a.costoPorHa)[0];
  }, [registeredCategoriesList]);

  // Historial: Años disponibles en el sistema (min 2010 a max 2026 por defecto como en el screenshot)
  const allHistoricalYears = useMemo(() => {
    const years = campaigns.map((c) => Number(c.year)).filter(Boolean);
    if (initialYear) years.push(Number(initialYear));
    const curYear = new Date().getFullYear();
    years.push(curYear);

    const min = Math.min(...years, 2010);
    const max = Math.max(...years, 2026);

    const result: number[] = [];
    for (let y = min; y <= max; y++) {
      result.push(y);
    }
    return result;
  }, [campaigns, initialYear]);

  // Años a mostrar según el filtro seleccionado
  const displayedHistoricalYears = useMemo(() => {
    if (timeRangeFilter === "last3") {
      return allHistoricalYears.slice(-3);
    }
    if (timeRangeFilter === "last5") {
      return allHistoricalYears.slice(-5);
    }
    if (timeRangeFilter === "custom") {
      return allHistoricalYears.filter((y) => y >= customStartYear && y <= customEndYear);
    }
    return allHistoricalYears;
  }, [allHistoricalYears, timeRangeFilter, customStartYear, customEndYear]);

  // Datos para el gráfico de barras y líneas histórico
  const historicalChartData = useMemo(() => {
    return displayedHistoricalYears.map((year) => {
      const campaign = campaigns.find((c) => Number(c.year) === year);
      let costTotal = 0;
      let totalKilosYear = 0;

      if (campaign) {
        if (selectedHistoricalRubro === "all") {
          costTotal = getTotalCostsByCampaign(campaign.id);
        } else {
          const catCosts = getCostByCategory(campaign.id);
          costTotal = catCosts[selectedHistoricalRubro] || 0;
        }
        totalKilosYear = getTotalProductionByCampaign(campaign.id);
      }

      const costoKilo = totalKilosYear > 0 ? costTotal / totalKilosYear : 0;

      return {
        year: String(year),
        costTotal,
        costoKilo,
      };
    });
  }, [
    displayedHistoricalYears,
    campaigns,
    selectedHistoricalRubro,
    getTotalCostsByCampaign,
    getCostByCategory,
    getTotalProductionByCampaign,
    costs,
  ]);

  const currentYear = new Date().getFullYear();

  // Helper para la tabla de evolución
  const getCostForCategoryAndYear = (category: string, year: number): number => {
    const campaign = campaigns.find((c) => Number(c.year) === year);
    if (!campaign) return 0;
    const costsByCategory = getCostByCategory(campaign.id);
    return costsByCategory[category] || 0;
  };

  const displayedYears = useMemo(() => {
    if (campaigns.length === 0) return [];
    const sorted = campaigns.map((c) => Number(c.year)).sort((a, b) => a - b);
    if (timeRangeFilter === "last3") return sorted.slice(-3);
    if (timeRangeFilter === "last5") return sorted.slice(-5);
    if (timeRangeFilter === "custom") return sorted.filter((y) => y >= customStartYear && y <= customEndYear);
    return sorted;
  }, [campaigns, timeRangeFilter, customStartYear, customEndYear]);

  // =========================================================
  // TAB 3 (COMPARACIONES): ANÁLISIS HISTÓRICO TRANSVERSAL POR EDAD
  // (Sin atarse a una campaña cronológica)
  // =========================================================
  const effectiveAgeRange = useMemo(() => {
    switch (ageRangePreset) {
      case "young":
        return { min: 1, max: 5, label: "Formación (1 a 5 años)" };
      case "9-11":
        return { min: 9, max: 11, label: "9 a 11 años (Producción media)" };
      case "custom":
        return {
          min: Math.min(customMinAge, customMaxAge),
          max: Math.max(customMinAge, customMaxAge),
          label: `Rango personalizado (${Math.min(customMinAge, customMaxAge)} a ${Math.max(customMinAge, customMaxAge)} años)`,
        };
      default:
        return { min: 9, max: 11, label: "9 a 11 años (Producción media)" };
    }
  }, [ageRangePreset, customMinAge, customMaxAge]);

  // Cálculo agregado de todas las campañas donde algún monte tuvo la edad seleccionada
  const cohortAnalysis = useMemo(() => {
    let totalHaYears = 0;
    let totalHaYearsCost = 0;
    let totalHaYearsProd = 0;
    let totalKilosInBracket = 0;
    let totalCostsInBracket = 0;
    const categoryCosts: Record<string, number> = {};
    const occurrences: Array<{
      monteId: string;
      monteName: string;
      hectareas: number;
      age: number;
      campaignYear: number;
    }> = [];
    const activeCampaignsSet = new Set<number>();
    const activeMontesSet = new Set<string>();

    campaigns.forEach((camp) => {
      const cYear = Number(camp.year);
      if (!cYear) return;

      // Montes plantados en este año o antes
      const plantedInYear = montes.filter((m) => m.añoPlantacion <= cYear);
      const farmTotalAreaInYear = plantedInYear.reduce((s, m) => s + (Number(m.hectareas) || 0), 0);
      if (farmTotalAreaInYear <= 0) return;

      // Montes que en esta campaña cYear tenían una edad dentro del rango
      const matchingInYear = plantedInYear.filter((m) => {
        const age = Math.max(0, cYear - m.añoPlantacion);
        return age >= effectiveAgeRange.min && age <= effectiveAgeRange.max;
      });

      if (matchingInYear.length === 0) return;

      const matchingAreaInYear = matchingInYear.reduce((s, m) => s + (Number(m.hectareas) || 0), 0);
      const areaRatio = matchingAreaInYear / farmTotalAreaInYear;

      // Hectáreas-año físicas
      totalHaYears += matchingAreaInYear;
      activeCampaignsSet.add(cYear);

      matchingInYear.forEach((m) => {
        const age = Math.max(0, cYear - m.añoPlantacion);
        activeMontesSet.add(m.id);
        occurrences.push({
          monteId: m.id,
          monteName: m.nombre,
          hectareas: m.hectareas,
          age,
          campaignYear: cYear,
        });
      });

      // Costos de la campaña c prorrateados para estos montes
      const campCosts = costs.filter((cost) => Number(cost.campaign_id) === Number(camp.id));
      const campTotalCost = campCosts.reduce((s, cost) => s + (Number(cost.total_amount) || 0), 0);

      if (campTotalCost > 0) {
        totalHaYearsCost += matchingAreaInYear;
        campCosts.forEach((cost) => {
          const cat = cost.category;
          const attributed = (Number(cost.total_amount) || 0) * areaRatio;
          categoryCosts[cat] = (categoryCosts[cat] || 0) + attributed;
          totalCostsInBracket += attributed;
        });
      }

      // Producción de la campaña c para estos montes
      const campProds = productions.filter((p) => Number(p.campaign_id) === Number(camp.id));
      const matchingIds = matchingInYear.map((m) => Number(m.id));
      const assignedProds = campProds.filter((p) => matchingIds.includes(Number(p.monte_id)));
      const assignedKg = assignedProds.reduce((s, p) => s + (Number(p.quantity_kg) || 0), 0);

      let campKg = 0;
      if (assignedKg > 0) {
        campKg = assignedKg;
      } else {
        const totalCampKg = campProds.reduce((s, p) => s + (Number(p.quantity_kg) || 0), 0);
        campKg = totalCampKg * areaRatio;
      }

      const hasProdData = campKg > 0 || camp.status === "closed" || effectiveAgeRange.min <= 5;
      if (hasProdData) {
        totalHaYearsProd += matchingAreaInYear;
        totalKilosInBracket += campKg;
      }
    });

    // Agrupación de ocurrencias por monte para el resumen visual
    const monteSummaryMap = new Map<
      string,
      {
        monteId: string;
        monteName: string;
        hectareas: number;
        minAge: number;
        maxAge: number;
        startYear: number;
        endYear: number;
        yearsCount: number;
      }
    >();

    occurrences.forEach((occ) => {
      const existing = monteSummaryMap.get(occ.monteId);
      if (!existing) {
        monteSummaryMap.set(occ.monteId, {
          monteId: occ.monteId,
          monteName: occ.monteName,
          hectareas: occ.hectareas,
          minAge: occ.age,
          maxAge: occ.age,
          startYear: occ.campaignYear,
          endYear: occ.campaignYear,
          yearsCount: 1,
        });
      } else {
        existing.minAge = Math.min(existing.minAge, occ.age);
        existing.maxAge = Math.max(existing.maxAge, occ.age);
        existing.startYear = Math.min(existing.startYear, occ.campaignYear);
        existing.endYear = Math.max(existing.endYear, occ.campaignYear);
        existing.yearsCount += 1;
      }
    });

    return {
      totalHaYears: totalHaYearsCost > 0 ? totalHaYearsCost : totalHaYears,
      totalHaYearsCost,
      totalHaYearsProd,
      totalKilosInBracket,
      totalCostsInBracket,
      categoryCosts,
      occurrences,
      activeCampaignsCount: activeCampaignsSet.size,
      activeMontesCount: activeMontesSet.size,
      monteSummaries: Array.from(monteSummaryMap.values()),
    };
  }, [campaigns, montes, costs, productions, effectiveAgeRange]);

  // Consultar en tiempo real la media de productores desde la base de datos (idéntico a Indicadores)
  useEffect(() => {
    if (activeTab !== "comparaciones") return;

    let isMounted = true;
    setBenchmarkLoading(true);

    getBenchmarkIndicadores(effectiveAgeRange.min, effectiveAgeRange.max)
      .then((res) => {
        if (!isMounted) return;
        setDbBenchmark(res.benchmark);
        setBenchmarkInfo({
          producersCount: res.producers_count,
          totalHas: res.total_has,
          isFallback: res.is_fallback,
        });
      })
      .catch((err) => {
        console.error("Error al obtener benchmark desde la base de datos:", err);
        if (!isMounted) return;
        const avgAge = (effectiveAgeRange.min + effectiveAgeRange.max) / 2;
        setDbBenchmark(avgAge <= 5 ? BENCHMARK_BY_AGE.young : BENCHMARK_BY_AGE["9-11"]);
        setBenchmarkInfo(null);
      })
      .finally(() => {
        if (isMounted) setBenchmarkLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, effectiveAgeRange.min, effectiveAgeRange.max]);

  // Benchmark de la media de productores (extraído de la BD o fallback agronómico)
  const benchmarkData = useMemo(() => {
    if (dbBenchmark) return dbBenchmark;
    if (ageRangePreset === "young") return BENCHMARK_BY_AGE.young;
    return BENCHMARK_BY_AGE["9-11"];
  }, [dbBenchmark, ageRangePreset]);

  // Métricas medias anuales del productor en esta etapa etaria
  const producerTotalCostHa = useMemo(() => {
    const denom = cohortAnalysis.totalHaYearsCost > 0 ? cohortAnalysis.totalHaYearsCost : cohortAnalysis.totalHaYears;
    return denom > 0 ? cohortAnalysis.totalCostsInBracket / denom : 0;
  }, [cohortAnalysis]);

  const producerTotalCostKg = useMemo(() => {
    return cohortAnalysis.totalKilosInBracket > 0
      ? cohortAnalysis.totalCostsInBracket / cohortAnalysis.totalKilosInBracket
      : 0;
  }, [cohortAnalysis]);

  const producerRendimiento = useMemo(() => {
    const denom = cohortAnalysis.totalHaYearsProd > 0 ? cohortAnalysis.totalHaYearsProd : cohortAnalysis.totalHaYears;
    return denom > 0 ? cohortAnalysis.totalKilosInBracket / denom : 0;
  }, [cohortAnalysis]);


  const diffTotalHa = producerTotalCostHa - benchmarkData.totalCostosHa;
  const diffTotalHaPercent =
    benchmarkData.totalCostosHa > 0
      ? ((producerTotalCostHa - benchmarkData.totalCostosHa) / benchmarkData.totalCostosHa) * 100
      : null;

  const diffTotalKg = producerTotalCostKg - benchmarkData.totalCostosKg;
  const diffTotalKgPercent =
    benchmarkData.totalCostosKg > 0 && producerTotalCostKg > 0
      ? ((producerTotalCostKg - benchmarkData.totalCostosKg) / benchmarkData.totalCostosKg) * 100
      : null;

  const diffRendimiento = producerRendimiento - benchmarkData.kilosPorHa;
  const diffRendimientoPercent =
    benchmarkData.kilosPorHa > 0
      ? ((producerRendimiento - benchmarkData.kilosPorHa) / benchmarkData.kilosPorHa) * 100
      : null;

  // Lista detallada comparativa por rubro
  const comparisonList = useMemo(() => {
    const haDenom = cohortAnalysis.totalHaYearsCost > 0 ? cohortAnalysis.totalHaYearsCost : cohortAnalysis.totalHaYears;
    return Object.entries(CATEGORIES_CONFIG).map(([key, config]) => {
      const rubroTotal = cohortAnalysis.categoryCosts[key] || 0;
      const producerCostHa = haDenom > 0 ? rubroTotal / haDenom : 0;
      const producerCostKg =
        cohortAnalysis.totalKilosInBracket > 0 ? rubroTotal / cohortAnalysis.totalKilosInBracket : 0;

      const benchmarkCostHa = benchmarkData.byCategoryHa[key] || 0;
      const benchmarkCostKg = benchmarkData.byCategoryKg[key] || 0;

      const diffHa = producerCostHa - benchmarkCostHa;
      const diffHaPercent =
        benchmarkCostHa > 0 ? ((producerCostHa - benchmarkCostHa) / benchmarkCostHa) * 100 : null;

      const diffKg = producerCostKg - benchmarkCostKg;
      const diffKgPercent =
        benchmarkCostKg > 0 && producerCostKg > 0
          ? ((producerCostKg - benchmarkCostKg) / benchmarkCostKg) * 100
          : null;

      return {
        key,
        label: config.label,
        color: config.color,
        icon: config.icon,
        producerCostHa,
        benchmarkCostHa,
        diffHa,
        diffHaPercent,
        producerCostKg,
        benchmarkCostKg,
        diffKg,
        diffKgPercent,
      };
    });
  }, [cohortAnalysis, benchmarkData]);

  // Datos para el gráfico de barras agrupadas comparativo
  const comparisonChartData = useMemo(() => {
    return comparisonList
      .filter((item) =>
        comparisonMetric === "ha"
          ? item.producerCostHa > 0 || item.benchmarkCostHa > 0
          : item.producerCostKg > 0 || item.benchmarkCostKg > 0
      )
      .map((item) => ({
        name: item.label,
        "Mi Finca":
          comparisonMetric === "ha"
            ? Math.round(item.producerCostHa)
            : Number(item.producerCostKg.toFixed(2)),
        "Media Otros":
          comparisonMetric === "ha"
            ? Math.round(item.benchmarkCostHa)
            : Number(item.benchmarkCostKg.toFixed(2)),
      }));
  }, [comparisonList, comparisonMetric]);

  // Renderizador de badges comparativos semafóricos
  const renderComparisonBadge = useCallback(
    (diff: number, percentage: number | null, isHigherBetter: boolean = false) => {
      if (percentage === null) {
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] md:text-[11px] font-semibold border bg-stone-50 dark:bg-muted/60 text-stone-400 border-stone-200 dark:border-border">
            —
          </span>
        );
      }
      const isPositive = diff > 0;
      const isNegative = diff < 0;

      // Para costos: menor es mejor (isNegative = bueno). Para rendimiento: mayor es mejor.
      const isGood = isHigherBetter ? isPositive : isNegative;
      const isBad = isHigherBetter ? isNegative : isPositive;

      return (
        <span
          className={cn(
            "inline-flex items-center gap-0.5 text-[11px] font-semibold shrink-0",
            isGood
              ? "text-emerald-700 dark:text-emerald-400"
              : isBad
                ? "text-[#c9534b] dark:text-[#e06c65]"
                : "text-[#8f827a] dark:text-muted-foreground"
          )}
        >
          {isPositive ? (
            <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
          ) : isNegative ? (
            <ArrowDownRight className="w-3 h-3 stroke-[2.5]" />
          ) : null}
          <span>
            {isPositive ? "+" : ""}
            {formatDecimal(percentage, 1)}%
          </span>
        </span>
      );
    },
    []
  );

  // Handlers para editar y eliminar
  const handleEditCategory = (categoryKey: string) => {
    const existing = costosFiltered.find((c: any) => c.category === categoryKey);
    if (existing) {
      setEditingCosto(existing);
    } else {
      setEditingCosto({
        category: categoryKey,
        total_amount: 0,
        campaign_id: currentCampaignObj?.id,
        project_id: currentProjectId,
      });
    }
    setSheetOpen(true);
  };

  const handleDeleteCategory = (categoryKey: string) => {
    const existing = costosFiltered.find((c: any) => c.category === categoryKey);
    if (existing) {
      setCostoToDelete(existing);
      setDeleteDialogOpen(true);
    } else {
      toast.info("No hay un registro individual para eliminar.");
    }
  };

  const confirmDelete = async () => {
    if (costoToDelete) {
      try {
        await deleteCost(costoToDelete.id);
        toast.success("Costo eliminado correctamente");
      } catch (error) {
        toast.error("Error al eliminar el costo");
        console.error("Error deleting cost:", error);
      }
    }
    setDeleteDialogOpen(false);
    setCostoToDelete(null);
  };

  const handleUpdateCosto = async (categoriaOrData: string | any, formData?: any) => {
    if (!currentProjectId) {
      toast.error("No hay proyecto activo");
      return;
    }

    if (!currentCampaignObj) {
      toast.error("No se pudo encontrar la campaña actual");
      return;
    }

    try {
      if (typeof categoriaOrData === "object" && categoriaOrData.category) {
        const costData = categoriaOrData;
        if (costData.existingId) {
          await updateCost(costData.existingId, {
            category: costData.category,
            details: costData.details,
            total_amount: costData.total_amount,
          });
          toast.success("Costo actualizado");
        } else {
          await addCost({
            project_id: currentProjectId,
            campaign_id: currentCampaignObj.id,
            category: costData.category,
            details: costData.details,
            total_amount: costData.total_amount,
          });
          toast.success("Costo registrado");
        }
      } else if (typeof formData === "object" && formData.category) {
        if (formData.existingId) {
          await updateCost(formData.existingId, {
            category: formData.category,
            details: formData.details,
            total_amount: formData.total_amount,
          });
          toast.success("Costo actualizado");
        } else {
          await addCost({
            project_id: currentProjectId,
            campaign_id: currentCampaignObj.id,
            category: formData.category,
            details: formData.details,
            total_amount: formData.total_amount,
          });
          toast.success("Costo registrado");
        }
      } else if (editingCosto) {
        const categoria = categoriaOrData as string;
        await updateCost(editingCosto.id, {
          category: categoria,
          details: formData,
          total_amount: formData?.total || formData?.total_amount || 0,
        });
        toast.success("Costo actualizado");
        setEditingCosto(null);
      } else {
        const categoria = categoriaOrData as string;
        await addCost({
          project_id: currentProjectId,
          campaign_id: currentCampaignObj.id,
          category: categoria,
          details: formData,
          total_amount: formData?.total || formData?.total_amount || 0,
        });
        toast.success("Costo registrado");
      }
    } catch (error) {
      toast.error("Error al guardar el costo");
      console.error("Error saving cost:", error);
    }
  };

  // Aplicar selección del modal intervalo de años
  const handleApplyIntervalModal = () => {
    if (modalRadioOption === "last3") {
      setTimeRangeFilter("last3");
    } else if (modalRadioOption === "last5") {
      setTimeRangeFilter("last5");
    } else {
      setTimeRangeFilter("custom");
    }
    setIntervalModalOpen(false);
  };

  if (costsLoading) {
    return (
      <div className="flex justify-center items-center h-72">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        <span className="ml-3 text-muted-foreground font-medium">Cargando costos...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra superior unificada: Título + Selector de Campaña | Tabs + CTA */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg md:text-2xl font-bold tracking-tight text-primary m-0">
            Costos Operativos
          </h1>

          {activeTab !== "historico" && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => prevCampaignYear && setCurrentCampaign(prevCampaignYear)}
                disabled={!prevCampaignYear}
                title="Campaña anterior"
                aria-label="Campaña anterior"
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  prevCampaignYear
                    ? "text-[#8c735d] dark:text-muted-foreground hover:text-primary hover:bg-muted/70 cursor-pointer"
                    : "text-[#c2b6ab] cursor-not-allowed opacity-50"
                )}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="relative">
                <select
                  value={currentYearNum}
                  onChange={(e) => setCurrentCampaign(Number(e.target.value))}
                  aria-label="Seleccionar campaña"
                  className="appearance-none bg-card border border-stone-200 dark:border-border text-primary dark:text-foreground text-xs sm:text-sm font-medium rounded-xl px-3 py-1.5 pr-8 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
                >
                  {sortedCampaignYears.length > 0 ? (
                    sortedCampaignYears.map((year) => {
                      const cObj = campaigns.find((c) => Number(c.year) === year);
                      const label = cObj?.campaign_name
                        ? cObj.campaign_name.toLowerCase().includes("campaña")
                          ? cObj.campaign_name
                          : `Campaña ${cObj.campaign_name}`
                        : `Campaña ${year}`;
                      return (
                        <option key={year} value={year}>
                          {label}
                        </option>
                      );
                    })
                  ) : (
                    <option value={currentYearNum}>Campaña {currentCampaign}</option>
                  )}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <button
                type="button"
                onClick={() => nextCampaignYear && setCurrentCampaign(nextCampaignYear)}
                disabled={!nextCampaignYear}
                title="Siguiente campaña"
                aria-label="Siguiente campaña"
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  nextCampaignYear
                    ? "text-[#8c735d] dark:text-muted-foreground hover:text-primary hover:bg-muted/70 cursor-pointer"
                    : "text-[#c2b6ab] cursor-not-allowed opacity-50"
                )}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Selector de Tabs Principales (Pill Bar) */}
          <div className="inline-flex flex-wrap p-1 bg-muted/70 rounded-xl">
            <button
              onClick={() => setActiveTab("resumen")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all",
                activeTab === "resumen"
                  ? "bg-background text-primary dark:text-foreground hover:text-accent shadow-xs font-semibold"
                  : "text-[#8c7b70] dark:text-muted-foreground hover:text-accent"
              )}
            >
              Resumen de campaña {currentCampaign}
            </button>
            <button
              onClick={() => setActiveTab("historico")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all",
                activeTab === "historico"
                  ? "bg-background text-primary dark:text-foreground hover:text-accent shadow-xs font-semibold"
                  : "text-[#8c7b70] dark:text-muted-foreground hover:text-accent"
              )}
            >
              Evolución histórica
            </button>
            <button
              onClick={() => setActiveTab("comparaciones")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all",
                activeTab === "comparaciones"
                  ? "bg-background text-primary dark:text-foreground hover:text-accent shadow-xs font-semibold"
                  : "text-[#8c7b70] dark:text-muted-foreground hover:text-accent"
              )}
            >
              Comparaciones
            </button>
          </div>

          <Button
            onClick={() => {
              setEditingCosto(null);
              setSheetOpen(true);
            }}
            className="bg-[#4a3e39] hover:bg-[#3d322d] text-white dark:bg-primary dark:hover:bg-primary/90 dark:text-primary-foreground px-5 py-2 rounded-xl font-medium gap-2 shadow-xs transition-colors shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Cargar Costos
          </Button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: RESUMEN DE CAMPAÑA ACTUAL                         */}
      {/* ========================================================= */}
      {activeTab === "resumen" && (
        <div className="space-y-6 animate-in fade-in-50 duration-200">

          {/* Fila Superior: 4 KPIs horizontales compactas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            {/* Card 1: Total Costos Operativos */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm md:text-base font-semibold text-primary">
                  Costo Total Operativo
                </p>
                <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-[#e08a28] shrink-0 stroke-[2.2]" />
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                  ${formatDecimal(totalCostos, 2)}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#8f827a] dark:text-muted-foreground shrink-0">
                  USD
                </span>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs min-h-[22px]">
                {totalCostos <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin costos registrados
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCosto(null);
                        setSheetOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Agregar costo</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : !hasPrevTotalCosts ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin datos en {prevYearForComparison}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentCampaign(prevYearForComparison)}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a {prevYearForComparison}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {totalCostosVariation.percentage !== null && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-xs font-semibold",
                          totalCostosVariation.diff > 0
                            ? "text-[#c9534b] dark:text-[#e06c65]"
                            : totalCostosVariation.diff < 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-[#8f827a] dark:text-muted-foreground"
                        )}
                      >
                        {totalCostosVariation.diff > 0 ? (
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        ) : totalCostosVariation.diff < 0 ? (
                          <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                        ) : null}
                        {totalCostosVariation.diff > 0 ? "+" : ""}
                        {formatDecimal(totalCostosVariation.percentage, 1)}%
                      </span>
                    )}
                    <span className="font-medium text-primary/80 dark:text-muted-foreground">
                      {totalCostosVariation.diff > 0
                        ? `+${formatCurrency(Math.abs(totalCostosVariation.diff))}`
                        : totalCostosVariation.diff < 0
                          ? `-${formatCurrency(Math.abs(totalCostosVariation.diff))}`
                          : "$0"}
                      {prevCampaignYear ? ` vs ${prevCampaignYear}` : ""}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Card 2: Costo Total por Ha */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm md:text-base font-semibold text-primary">
                  Costo Total por Ha
                </p>
                <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-[#3b82f6] shrink-0 stroke-[2.2]" />
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                  ${formatDecimal(costoPorHectarea, 2)}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#8f827a] dark:text-muted-foreground shrink-0">
                  USD/Ha
                </span>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs min-h-[22px]">
                {totalAreaPlantada <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin lotes registrados
                    </span>
                    <Link
                      to="/montes"
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a montes</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </>
                ) : totalCostos <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin costos registrados
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCosto(null);
                        setSheetOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Agregar costo</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : !hasPrevCostPerHa ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin datos en {prevYearForComparison}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentCampaign(prevYearForComparison)}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a {prevYearForComparison}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {costoPorHaVariation.percentage !== null && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-xs font-semibold",
                          costoPorHaVariation.diff > 0
                            ? "text-[#c9534b] dark:text-[#e06c65]"
                            : costoPorHaVariation.diff < 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-[#8f827a] dark:text-muted-foreground"
                        )}
                      >
                        {costoPorHaVariation.diff > 0 ? (
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        ) : costoPorHaVariation.diff < 0 ? (
                          <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                        ) : null}
                        {costoPorHaVariation.diff > 0 ? "+" : ""}
                        {formatDecimal(costoPorHaVariation.percentage, 1)}%
                      </span>
                    )}
                    <span className="font-medium text-primary/80 dark:text-muted-foreground">
                      {costoPorHaVariation.diff > 0
                        ? `+$${formatDecimal(Math.abs(costoPorHaVariation.diff), 2)}`
                        : costoPorHaVariation.diff < 0
                          ? `-$${formatDecimal(Math.abs(costoPorHaVariation.diff), 2)}`
                          : "$0,00"}
                      {prevCampaignYear ? ` vs ${prevCampaignYear}` : ""}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Card 3: Kilos Cosechados por Ha */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm md:text-base font-semibold text-primary">
                  Kilos Cosechados por Ha
                </p>
                <Wheat className="w-4 h-4 md:w-5 md:h-5 text-[#f2794a] shrink-0 stroke-[2.2]" />
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                  {formatDecimal(kilosPorHectarea, 2)}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#8f827a] dark:text-muted-foreground shrink-0">
                  Kg/Ha
                </span>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs min-h-[22px]">
                {totalAreaPlantada <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin lotes registrados
                    </span>
                    <Link
                      to="/montes"
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a montes</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </>
                ) : totalKilos <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin cosecha registrada
                    </span>
                    <Link
                      to="/produccion"
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a producción</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </>
                ) : !hasPrevProduction ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin datos en {prevYearForComparison}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentCampaign(prevYearForComparison)}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a {prevYearForComparison}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {kilosPorHaVariation.percentage !== null && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-xs font-semibold",
                          kilosPorHaVariation.diff > 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : kilosPorHaVariation.diff < 0
                              ? "text-[#c9534b] dark:text-[#e06c65]"
                              : "text-[#8f827a] dark:text-muted-foreground"
                        )}
                      >
                        {kilosPorHaVariation.diff > 0 ? (
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        ) : kilosPorHaVariation.diff < 0 ? (
                          <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                        ) : null}
                        {kilosPorHaVariation.diff > 0 ? "+" : ""}
                        {formatDecimal(kilosPorHaVariation.percentage, 1)}%
                      </span>
                    )}
                    <span className="font-medium text-primary/80 dark:text-muted-foreground">
                      {kilosPorHaVariation.diff > 0
                        ? `+${formatDecimal(Math.abs(kilosPorHaVariation.diff), 2)} kg/ha`
                        : kilosPorHaVariation.diff < 0
                          ? `-${formatDecimal(Math.abs(kilosPorHaVariation.diff), 2)} kg/ha`
                          : "0,00 kg/ha"}
                      {prevCampaignYear ? ` vs ${prevCampaignYear}` : ""}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Card 4: Costo Total por Kilo */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm md:text-base font-semibold text-primary">
                  Costo Total por Kilo
                </p>
                <Scale className="w-4 h-4 md:w-5 md:h-5 text-[#10b981] shrink-0 stroke-[2.2]" />
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                  ${formatDecimal(costoPorKilo, 2)}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#8f827a] dark:text-muted-foreground shrink-0">
                  USD/Kg
                </span>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs min-h-[22px]">
                {totalKilos <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin cosecha registrada
                    </span>
                    <Link
                      to="/produccion"
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a producción</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </>
                ) : totalCostos <= 0 ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin costos registrados
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCosto(null);
                        setSheetOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Agregar costo</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : !hasPrevCostPerKg ? (
                  <>
                    <span className="font-medium text-[#8f827a] dark:text-muted-foreground">
                      Sin datos en {prevYearForComparison}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentCampaign(prevYearForComparison)}
                      className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors shrink-0 group cursor-pointer"
                    >
                      <span>Ir a {prevYearForComparison}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {costoPorKgVariation.percentage !== null && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-xs font-semibold",
                          costoPorKgVariation.diff > 0
                            ? "text-[#c9534b] dark:text-[#e06c65]"
                            : costoPorKgVariation.diff < 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-[#8f827a] dark:text-muted-foreground"
                        )}
                      >
                        {costoPorKgVariation.diff > 0 ? (
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        ) : costoPorKgVariation.diff < 0 ? (
                          <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                        ) : null}
                        {costoPorKgVariation.diff > 0 ? "+" : ""}
                        {formatDecimal(costoPorKgVariation.percentage, 1)}%
                      </span>
                    )}
                    <span className="font-medium text-primary/80 dark:text-muted-foreground">
                      {costoPorKgVariation.diff > 0
                        ? `+$${formatDecimal(Math.abs(costoPorKgVariation.diff), 2)}`
                        : costoPorKgVariation.diff < 0
                          ? `-$${formatDecimal(Math.abs(costoPorKgVariation.diff), 2)}`
                          : "$0,00"}
                      {prevCampaignYear ? ` vs ${prevCampaignYear}` : ""}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Fila Media: Distribución por Rubros (Barra segmentada + Mayor Costo) */}
          <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 md:p-6 shadow-md">
            <div className="flex flex-col lg:flex-row lg:items-center gap-6">
              {/* Zona Izquierda: Título + Mayor Costo */}
              <div className="lg:w-[270px] xl:w-[300px] shrink-0 space-y-1.5">
                <h2 className="text-base md:text-lg font-bold text-primary">
                  Distribución por Rubros
                </h2>
                {highestCostoPorHaRubro ? (
                  <div className="text-xs sm:text-sm text-[#6b5e56] dark:text-muted-foreground leading-relaxed">
                    <p className="font-medium text-[#8f827a] dark:text-muted-foreground">Mayor Costo:</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="font-semibold text-primary dark:text-foreground">
                        {highestCostoPorHaRubro.label}
                      </span>
                      <span className="text-[#6b5e56] dark:text-muted-foreground">
                        (${formatDecimal(highestCostoPorHaRubro.costoPorHa, 2)}/Ha
                        {prevCampaignObj && highestCostoPorHaRubro.varCostoPorHa.percentage !== null ? "," : ")"}
                      </span>
                      {prevCampaignObj && highestCostoPorHaRubro.varCostoPorHa.percentage !== null && (
                        <>
                          {renderVariationBadge(
                            highestCostoPorHaRubro.varCostoPorHa.diff,
                            highestCostoPorHaRubro.varCostoPorHa.percentage
                          )}
                          <span className="text-xs text-[#8f827a] dark:text-muted-foreground">
                            vs {prevCampaignYear})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8f827a] dark:text-muted-foreground">
                    <span>
                      {totalAreaPlantada <= 0
                        ? "No has registrado tus lotes aún"
                        : "No has registrado costos aún"}
                    </span>
                    {totalAreaPlantada <= 0 ? (
                      <Link
                        to="/montes"
                        className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors"
                      >
                        <span>Ir a montes</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCosto(null);
                          setSheetOpen(true);
                        }}
                        className="inline-flex items-center gap-1 font-semibold underline text-accent hover:text-primary transition-colors cursor-pointer"
                      >
                        <span>Agregar costo</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Zona Derecha: Barra horizontal segmentada + Leyenda */}
              <div className="flex-1 min-w-0 space-y-3">
                {activeBreakdownList.length > 0 ? (
                  <div className="w-full h-10 rounded-xl overflow-hidden flex gap-0.5 bg-stone-100 dark:bg-muted">
                    {activeBreakdownList.map((item) => (
                      <div
                        key={item.key}
                        className="h-full transition-all duration-300 first:rounded-l-xl last:rounded-r-xl hover:opacity-90"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: item.color,
                        }}
                        title={`${item.label}: ${formatCurrency(item.amount)} USD (${formatDecimal(item.percentage, 1)}%)`}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-10 rounded-xl bg-stone-100 dark:bg-muted flex items-center justify-center text-xs text-[#8f827a] dark:text-muted-foreground">
                    Sin costos registrados para distribuir en la campaña {currentCampaign}
                  </div>
                )}

                {activeBreakdownList.length > 0 && (() => {
                  const clampedVisibleCount = Math.min(visibleLegendCount, activeBreakdownList.length);
                  const hasHiddenRubros = clampedVisibleCount < activeBreakdownList.length;
                  const displayedLegendItems = showAllRubrosDistribution
                    ? activeBreakdownList
                    : activeBreakdownList.slice(0, clampedVisibleCount);

                  return (
                    <div ref={legendContainerRef} className="relative w-full overflow-hidden">
                      {/* Fila oculta para medir el ancho real de todas las etiquetas */}
                      <div
                        ref={legendMeasureRef}
                        aria-hidden="true"
                        className="invisible absolute top-0 left-0 pointer-events-none flex items-center gap-x-4 whitespace-nowrap text-xs"
                      >
                        {activeBreakdownList.map((item) => (
                          <div
                            key={`measure-${item.key}`}
                            data-legend-item
                            className="inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" />
                            <span className="font-medium">
                              {item.label}{" "}
                              <span className="font-normal">
                                ({formatDecimal(item.percentage, 1)}%)
                              </span>
                            </span>
                          </div>
                        ))}
                        <span data-legend-more className="text-xs font-semibold underline whitespace-nowrap">
                          +{activeBreakdownList.length} más
                        </span>
                      </div>

                      {/* Leyenda visible adaptada al ancho */}
                      <div
                        className={cn(
                          "flex items-center gap-x-4 gap-y-1.5 text-xs text-[#4a3e39] dark:text-foreground",
                          showAllRubrosDistribution ? "flex-wrap" : "flex-nowrap"
                        )}
                      >
                        {displayedLegendItems.map((item) => (
                          <div
                            key={item.key}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            title={`${item.label}: ${formatCurrency(item.amount)} USD`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="font-medium">
                              {item.label}{" "}
                              <span className="text-[#8f827a] dark:text-muted-foreground font-normal">
                                ({formatDecimal(item.percentage, 1)}%)
                              </span>
                            </span>
                          </div>
                        ))}
                        {hasHiddenRubros && (
                          <button
                            type="button"
                            onClick={() => setShowAllRubrosDistribution((prev) => !prev)}
                            className="text-xs font-semibold underline text-primary hover:text-accent transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {showAllRubrosDistribution
                              ? "Ver menos"
                              : `+${activeBreakdownList.length - clampedVisibleCount} más`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Fila Inferior: Detalle de Costos y Detalle de Insumos (cada una en su propia fila completa) */}
          <div className="flex flex-col gap-6">
            {/* Tabla 1: Detalle de Costos campaña */}
            <div className="w-full bg-card rounded-2xl border border-stone-200/60 dark:border-border p-6 shadow-md flex flex-col justify-between">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base md:text-lg font-bold text-primary">
                  Detalle de Costos campaña {currentCampaign}
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingCosto(null);
                    setSheetOpen(true);
                  }}
                  className="border-[#d5cdc4] dark:border-border text-[#4a3e39] dark:text-foreground hover:text-primary hover:bg-stone-50 dark:bg-muted/60 rounded-xl px-3 py-1.5 text-xs font-semibold gap-1.5 h-8 shadow-2xs"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar costos
                </Button>
              </div>

              {/* Tabla de detalle */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#e8e2d9] dark:border-border text-xs text-[#8f827a] dark:text-muted-foreground font-medium">
                      <th className="text-left pb-3 font-medium whitespace-nowrap">Rubro/Categoría</th>
                      <th className="text-right pb-3 font-medium pr-4 whitespace-nowrap">Total</th>
                      <th className="text-right pb-3 font-medium pr-4 whitespace-nowrap">Costo / ha</th>
                      <th className="text-right pb-3 font-medium pr-4 whitespace-nowrap">Costo / kg</th>
                      <th className="text-right pb-3 font-medium w-24 pr-2 whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2ece3] dark:divide-border/60">
                    {registeredCategoriesList.length > 0 ? (
                      registeredCategoriesList.map((item) => {
                        const IconComponent = item.icon;
                        return (
                          <tr key={item.key} className="hover:bg-stone-50/60 dark:bg-muted/60 transition-colors">
                            <td className="py-3.5 text-left">
                              <div className="flex items-center gap-2">
                                <IconComponent
                                  className="w-4 h-4 shrink-0"
                                  style={{ color: item.color }}
                                />
                                <span className="font-medium text-[#2b2623] dark:text-foreground text-sm whitespace-nowrap">
                                  {item.label}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 text-right font-semibold text-[#2b2623] dark:text-foreground text-sm pr-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <span>{formatCurrency(item.amount)}</span>
                                {renderVariationBadge(item.varTotal.diff, item.varTotal.percentage)}
                              </div>
                            </td>
                            <td className="py-3.5 text-right text-sm text-[#2b2623] dark:text-foreground pr-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <div>
                                  <span className="font-semibold">
                                    ${formatDecimal(item.costoPorHa, 2)}
                                  </span>
                                  <span className="text-xs text-[#8f827a] dark:text-muted-foreground font-normal ml-1">
                                    USD/Ha
                                  </span>
                                </div>
                                {renderVariationBadge(item.varCostoPorHa.diff, item.varCostoPorHa.percentage)}
                              </div>
                            </td>
                            <td className="py-3.5 text-right text-sm text-[#2b2623] dark:text-foreground pr-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <div>
                                  <span className="font-semibold">
                                    ${formatDecimal(item.costoPorKg, 2)}
                                  </span>
                                  <span className="text-xs text-[#8f827a] dark:text-muted-foreground font-normal ml-1">
                                    USD/Kg
                                  </span>
                                </div>
                                {renderVariationBadge(item.varCostoPorKg.diff, item.varCostoPorKg.percentage)}
                              </div>
                            </td>
                            <td className="py-3.5 text-right pr-2 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2.5 text-stone-400">
                                <button
                                  onClick={() => handleEditCategory(item.key)}
                                  className="hover:text-stone-700 dark:text-foreground transition-colors cursor-pointer"
                                  title="Ver detalle"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleEditCategory(item.key)}
                                  className="hover:text-stone-700 dark:text-foreground transition-colors cursor-pointer"
                                  title="Editar"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteCategory(item.key)}
                                  className="hover:text-red-600 transition-colors cursor-pointer"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="text-center py-10 text-[#8f827a] dark:text-muted-foreground">
                          <p className="text-sm">
                            No hay costos registrados para la campaña {currentCampaign}.
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingCosto(null);
                              setSheetOpen(true);
                            }}
                            className="mt-3 gap-1.5 text-xs rounded-xl border-[#d5cdc4] dark:border-border text-[#4a3e39] dark:text-foreground"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Registrar Costo
                          </Button>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {registeredCategoriesList.length > 0 && (
                    <tfoot>
                      <tr className="border-t-2 border-[#e8e2d9] dark:border-border bg-[#faf8f5]/60 dark:bg-muted/50 font-semibold text-xs text-[#2b2623] dark:text-foreground">
                        <td className="py-3.5 text-left font-bold text-sm text-primary dark:text-foreground">
                          Total Operativo
                        </td>
                        <td className="py-3.5 text-right font-bold text-sm text-primary dark:text-foreground pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <span>{formatCurrency(totalCostos)}</span>
                            {renderVariationBadge(totalCostosVariation.diff, totalCostosVariation.percentage)}
                          </div>
                        </td>
                        <td className="py-3.5 text-right text-sm font-bold text-primary dark:text-foreground pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <div>
                              <span>${formatDecimal(costoPorHectarea, 2)} </span>
                              <span className="text-xs font-normal text-[#8f827a] dark:text-muted-foreground">USD/Ha</span>
                            </div>
                            {renderVariationBadge(costoPorHaVariation.diff, costoPorHaVariation.percentage)}
                          </div>
                        </td>
                        <td className="py-3.5 text-right text-sm font-bold text-primary dark:text-foreground pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <div>
                              <span>${formatDecimal(costoPorKilo, 2)} </span>
                              <span className="text-xs font-normal text-[#8f827a] dark:text-muted-foreground">USD/Kg</span>
                            </div>
                            {renderVariationBadge(costoPorKgVariation.diff, costoPorKgVariation.percentage)}
                          </div>
                        </td>
                        <td className="py-3.5 pr-2"></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>

            {/* Tabla 2: Detalle del rubro Insumos */}
            <div className="w-full bg-card rounded-2xl border border-stone-200/60 dark:border-border p-6 shadow-md flex flex-col justify-between">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#baab92]/25 flex items-center justify-center text-[#8a655a]">
                    <FlaskConical className="w-4 h-4" />
                  </div>
                  <h2 className="text-base md:text-lg font-bold text-primary">
                    Detalle de Insumos {currentCampaign}
                  </h2>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditCategory("insumos")}
                  className="border-[#d5cdc4] dark:border-border text-[#4a3e39] dark:text-foreground hover:text-primary hover:bg-stone-50 dark:bg-muted/60 rounded-xl px-3 py-1.5 text-xs font-semibold gap-1.5 h-8 shadow-2xs"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar insumos
                </Button>
              </div>

              {/* Tabla de insumos */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#e8e2d9] dark:border-border text-xs text-[#8f827a] dark:text-muted-foreground font-medium">
                      <th className="text-left pb-3 font-medium whitespace-nowrap">Insumo</th>
                      <th className="text-right pb-3 font-medium pr-4 whitespace-nowrap">Total</th>
                      <th className="text-right pb-3 font-medium pr-4 whitespace-nowrap">Costo / ha</th>
                      <th className="text-right pb-3 font-medium pr-4 whitespace-nowrap">Costo / kg</th>
                      <th className="text-right pb-3 font-medium w-16 pr-2 whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2ece3] dark:divide-border/60">
                    {totalInsumosAmount > 0 || insumosList.some((i) => i.amount > 0) ? (
                      insumosList.map((item) => {
                        const IconComponent = item.icon;
                        const hasValue = item.amount > 0;
                        return (
                          <tr key={item.key} className="hover:bg-stone-50/60 dark:bg-muted/60 transition-colors">
                            <td className="py-3.5 text-left">
                              <div className="flex items-center gap-2">
                                <IconComponent
                                  className={cn("w-4 h-4 shrink-0", !hasValue && "opacity-50")}
                                  style={{ color: hasValue ? item.color : "#9ca3af" }}
                                />
                                <span
                                  className={cn(
                                    "text-sm whitespace-nowrap",
                                    hasValue
                                      ? "font-medium text-[#2b2623] dark:text-foreground"
                                      : "text-stone-400 font-normal"
                                  )}
                                >
                                  {item.label}
                                </span>
                              </div>
                            </td>
                            <td
                              className={cn(
                                "py-3.5 text-right text-sm pr-4 whitespace-nowrap",
                                hasValue
                                  ? "font-semibold text-[#2b2623] dark:text-foreground"
                                  : "text-stone-400 font-normal"
                              )}
                            >
                              <div className="flex items-center justify-end gap-2">
                                <span>{formatCurrency(item.amount)}</span>
                                {hasValue && renderVariationBadge(item.varTotal.diff, item.varTotal.percentage)}
                              </div>
                            </td>
                            <td className="py-3.5 text-right text-sm text-[#2b2623] dark:text-foreground pr-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <div>
                                  <span
                                    className={cn(
                                      hasValue ? "font-semibold" : "text-stone-400 font-normal"
                                    )}
                                  >
                                    ${formatDecimal(item.costoPorHa, 2)}
                                  </span>
                                  <span className="text-xs text-[#8f827a] dark:text-muted-foreground font-normal ml-1">
                                    USD/Ha
                                  </span>
                                </div>
                                {hasValue && renderVariationBadge(item.varCostoPorHa.diff, item.varCostoPorHa.percentage)}
                              </div>
                            </td>
                            <td className="py-3.5 text-right text-sm text-[#2b2623] dark:text-foreground pr-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <div>
                                  <span
                                    className={cn(
                                      hasValue ? "font-semibold" : "text-stone-400 font-normal"
                                    )}
                                  >
                                    ${formatDecimal(item.costoPorKg, 2)}
                                  </span>
                                  <span className="text-xs text-[#8f827a] dark:text-muted-foreground font-normal ml-1">
                                    USD/Kg
                                  </span>
                                </div>
                                {hasValue && renderVariationBadge(item.varCostoPorKg.diff, item.varCostoPorKg.percentage)}
                              </div>
                            </td>
                            <td className="py-3.5 text-right pr-2 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2.5 text-stone-400">
                                <button
                                  onClick={() => handleEditCategory("insumos")}
                                  className="hover:text-stone-700 dark:text-foreground transition-colors cursor-pointer"
                                  title="Editar insumo"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="text-center py-10 text-[#8f827a] dark:text-muted-foreground">
                          <p className="text-sm">
                            No hay costos de insumos registrados para la campaña {currentCampaign}.
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditCategory("insumos")}
                            className="mt-3 gap-1.5 text-xs rounded-xl border-[#d5cdc4] dark:border-border text-[#4a3e39] dark:text-foreground"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Cargar Insumos
                          </Button>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {(totalInsumosAmount > 0 || insumosList.some((i) => i.amount > 0)) && (
                    <tfoot>
                      <tr className="border-t-2 border-[#e8e2d9] dark:border-border bg-[#faf8f5]/60 dark:bg-muted/50 font-semibold text-xs text-[#2b2623] dark:text-foreground">
                        <td className="py-3.5 text-left font-bold text-sm text-primary dark:text-foreground">
                          Total Insumos
                        </td>
                        <td className="py-3.5 text-right font-bold text-sm text-primary dark:text-foreground pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <span>{formatCurrency(totalInsumosAmount)}</span>
                            {renderVariationBadge(totalInsumosVariation.diff, totalInsumosVariation.percentage)}
                          </div>
                        </td>
                        <td className="py-3.5 text-right text-sm font-bold text-primary dark:text-foreground pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <div>
                              <span>${formatDecimal(totalInsumosCostoPorHa, 2)} </span>
                              <span className="text-xs font-normal text-[#8f827a] dark:text-muted-foreground">USD/Ha</span>
                            </div>
                            {renderVariationBadge(totalInsumosCostoPorHaVariation.diff, totalInsumosCostoPorHaVariation.percentage)}
                          </div>
                        </td>
                        <td className="py-3.5 text-right text-sm font-bold text-primary dark:text-foreground pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <div>
                              <span>${formatDecimal(totalInsumosCostoPorKg, 2)} </span>
                              <span className="text-xs font-normal text-[#8f827a] dark:text-muted-foreground">USD/Kg</span>
                            </div>
                            {renderVariationBadge(totalInsumosCostoPorKgVariation.diff, totalInsumosCostoPorKgVariation.percentage)}
                          </div>
                        </td>
                        <td className="py-3.5 pr-2"></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: EVOLUCIÓN HISTÓRICA                               */}
      {/* ========================================================= */}
      {activeTab === "historico" && (
        <div className="space-y-6 animate-in fade-in-50 duration-200">
          {/* Card Gráfico de Barras con Filtros */}
          <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-6 shadow-md">
            {/* Toolbar superior del gráfico */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-6">
              <h2 className="text-base md:text-lg font-bold text-primary">
                Evolución de Costos Operativos Totales Anuales
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                {/* Dropdown Filtro por Rubros */}
                <div className="relative">
                  <select
                    value={selectedHistoricalRubro}
                    onChange={(e) => setSelectedHistoricalRubro(e.target.value)}
                    className="appearance-none bg-card border border-stone-200 dark:border-border text-[#4a3e39] dark:text-foreground text-xs font-medium rounded-xl px-3 py-1.5 pr-8 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
                  >
                    <option value="all">Todos los rubros</option>
                    {Object.entries(CATEGORIES_CONFIG).map(([key, config]) => (
                      <option key={key} value={key}>
                        {config.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Filtro de Años (Pill Group) */}
                <div className="inline-flex items-center rounded-xl border border-stone-200 dark:border-border p-0.5 bg-stone-50/60 dark:bg-muted/60 text-xs shadow-2xs">
                  <button
                    onClick={() => setTimeRangeFilter("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg font-medium transition-all",
                      timeRangeFilter === "all"
                        ? "bg-card text-[#4a3e39] dark:text-foreground shadow-2xs font-semibold"
                        : "text-stone-500 dark:text-muted-foreground hover:text-stone-800 dark:hover:text-foreground"
                    )}
                  >
                    Todos
                  </button>
                  <button
                    onClick={() => setTimeRangeFilter("last3")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg font-medium transition-all",
                      timeRangeFilter === "last3"
                        ? "bg-card text-[#4a3e39] dark:text-foreground shadow-2xs font-semibold"
                        : "text-stone-500 dark:text-muted-foreground hover:text-stone-800 dark:hover:text-foreground"
                    )}
                  >
                    Últimos 3 años
                  </button>
                  <button
                    onClick={() => setTimeRangeFilter("last5")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg font-medium transition-all",
                      timeRangeFilter === "last5"
                        ? "bg-card text-[#4a3e39] dark:text-foreground shadow-2xs font-semibold"
                        : "text-stone-500 dark:text-muted-foreground hover:text-stone-800 dark:hover:text-foreground"
                    )}
                  >
                    Últimos 5 años
                  </button>
                  <button
                    onClick={() => {
                      setModalRadioOption(
                        timeRangeFilter === "custom"
                          ? "custom"
                          : timeRangeFilter === "last3"
                            ? "last3"
                            : "last5"
                      );
                      setIntervalModalOpen(true);
                    }}
                    className={cn(
                      "px-2.5 py-1 rounded-lg font-medium transition-all",
                      timeRangeFilter === "custom"
                        ? "bg-card text-[#4a3e39] dark:text-foreground shadow-2xs font-semibold"
                        : "text-stone-500 dark:text-muted-foreground hover:text-stone-800 dark:hover:text-foreground"
                    )}
                  >
                    Personalizado
                  </button>
                </div>

                {/* Switch Mostrar Costo / Kg */}
                <div className="flex items-center gap-2 pl-1">
                  <Switch
                    checked={mostrarCostoKg}
                    onCheckedChange={setMostrarCostoKg}
                    className="data-[state=checked]:bg-[#4a3e39]"
                  />
                  <span className="text-xs font-medium text-[#4a3e39] dark:text-foreground">
                    Mostrar Costo / Kg
                  </span>
                </div>
              </div>
            </div>

            {/* Gráfico Composed (Barras de Costo Total + Línea de Costo por Kilo) */}
            <div className="w-full h-[380px] pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={historicalChartData}
                  margin={{ top: 20, right: mostrarCostoKg ? 35 : 15, left: 15, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.5} />
                  <XAxis
                    dataKey="year"
                    axisLine={{ stroke: "hsl(var(--border))" }}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={{ stroke: "hsl(var(--border))" }}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickFormatter={(val) => {
                      if (val === 0) return "$0";
                      return `$${val.toLocaleString("es-AR")}`;
                    }}
                  />
                  {mostrarCostoKg && (
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      axisLine={{ stroke: "hsl(var(--border))" }}
                      tickLine={false}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                      tickFormatter={(val) => `$${val.toFixed(2)}`}
                      unit=" USD/Kg"
                      dx={8}
                    />
                  )}
                  <Tooltip
                    formatter={(value: any, name: any) => {
                      if (name !== historicalLineLabel) {
                        return [formatCurrency(Number(value)), name];
                      }
                      return [`$${Number(value).toFixed(2)} USD/Kg`, name];
                    }}
                    labelFormatter={(label) => `Año: ${label}`}
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      color: "hsl(var(--popover-foreground))",
                      borderRadius: "12px",
                      border: "1px solid hsl(var(--border))",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="costTotal"
                    name={historicalBarLabel}
                    fill={historicalBarColor}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                  />
                  {mostrarCostoKg && (
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="costoKilo"
                      name={historicalLineLabel}
                      stroke="#e07340"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#e07340", stroke: "#ffffff", strokeWidth: 1.5 }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Leyenda personalizada al pie del gráfico (como Screenshot 2) */}
            <div className="flex items-center justify-center gap-6 mt-4 pt-2 text-xs font-medium text-stone-600 dark:text-muted-foreground">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-xs inline-block"
                  style={{ backgroundColor: historicalBarColor }}
                ></span>
                <span>{historicalBarLabel}</span>
              </div>
              {mostrarCostoKg && (
                <div className="flex items-center gap-2">
                  <span className="flex items-center text-[#e07340]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e07340] inline-block border-2 border-white dark:border-card shadow-2xs"></span>
                    <span className="w-4 h-0.5 bg-[#e07340] inline-block -ml-0.5"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e07340] inline-block -ml-0.5 border-2 border-white dark:border-card shadow-2xs"></span>
                  </span>
                  <span>{historicalLineLabel}</span>
                </div>
              )}
            </div>
          </div>

          {/* --- TABLA EVOLUCIÓN (TAL CUAL LA QUE YA ESTABA) --- */}
          <Card className="border-border/50 shadow-md">
            <CardHeader>
              <CardTitle className="text-base md:text-lg font-bold text-primary">Evolución de Costos</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1">
              <div className="relative w-full max-w-full overflow-x-auto border-none pb-1">
                <table className="w-full min-w-max border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted">
                      <th className="sticky left-0 z-[5] bg-muted p-3 text-left font-semibold text-muted-foreground shadow-[1px_0_0_0_hsl(var(--border))]">
                        Categoría
                      </th>
                      {displayedYears.map((year, index) => {
                        const isHistorical = year < currentYear;
                        const isCurrentYear = year === currentYear;
                        const nextYear = displayedYears[index + 1];
                        return (
                          <th
                            key={year}
                            className={cn(
                              "text-center p-3 font-semibold relative min-w-[100px]",
                              isHistorical && "bg-slate-50/50 dark:bg-muted/30",
                              isCurrentYear && "border-r-2 border-yellow-500"
                            )}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <span className="text-muted-foreground">{year}</span>
                            </div>
                            {isCurrentYear && nextYear && (
                              <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-yellow-500"></div>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(categoriaLabels).map(([categoryKey, categoryName]) => {
                      const categoryConfig = CATEGORIES_CONFIG[categoryKey];
                      const IconComponent = categoryConfig?.icon || MoreHorizontal;
                      const iconColor = categoryConfig?.color || categoriaColors[categoryKey] || "#64748b";

                      return (
                        <tr key={categoryKey} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                          <td className="sticky left-0 z-[5] bg-card p-3 shadow-[1px_0_0_0_hsl(var(--border))]">
                            <div className="flex items-center gap-2">
                              <IconComponent
                                className="w-4 h-4 shrink-0"
                                style={{ color: iconColor }}
                              />
                              <span className="font-medium text-primary text-sm whitespace-nowrap">
                                {categoryName}
                              </span>
                            </div>
                          </td>
                          {displayedYears.map((year) => {
                            const amount = getCostForCategoryAndYear(categoryKey, year);
                            const isHistorical = year < currentYear;

                            return (
                              <td
                                key={year}
                                className={cn(
                                  "text-center p-3",
                                  amount === 0 ? "text-muted-foreground/30" : "font-semibold text-foreground",
                                  isHistorical && "bg-slate-50/20 dark:bg-muted/20"
                                )}
                              >
                                ${amount.toLocaleString()}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-border bg-primary/5 font-medium">
                      <td className="sticky left-0 z-[5] bg-background p-3 shadow-[1px_0_0_0_hsl(var(--border))]">
                        <div className="font-semibold text-foreground">Total U$D</div>
                      </td>
                      {displayedYears.map((year) => {
                        const total = Object.keys(categoriaLabels).reduce(
                          (sum, category) => sum + getCostForCategoryAndYear(category, year),
                          0
                        );
                        const isHistorical = year < currentYear;

                        return (
                          <td
                            key={year}
                            className={cn(
                              "text-center p-3 font-bold text-foreground",
                              isHistorical && "bg-slate-50/20 dark:bg-muted/20"
                            )}
                          >
                            ${total.toLocaleString()}
                          </td>
                        );
                      })}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: COMPARACIONES                                      */}
      {/* ========================================================= */}
      {activeTab === "comparaciones" && (
        <div className="space-y-6 animate-in fade-in-50 duration-200">
          {/* Header de la Pestaña Comparaciones (Análisis Histórico Transversal por Edad) */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-stone-200/60 dark:border-border pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                  Análisis Multianual por Edad
                </span>

              </div>
              <h2 className="text-lg sm:text-xl font-bold text-primary tracking-tight mt-1">
                Comparativa por Edad de Montes vs. Media de productores
              </h2>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="text-xs text-[#8f827a] dark:text-muted-foreground bg-stone-50 dark:bg-muted/60 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-border">
                Trayectoria propia: <strong className="text-primary">{cohortAnalysis.monteSummaries.length}</strong> montes ({cohortAnalysis.totalHaYears.toFixed(1)} Has-Año)
              </div>
              <div className="text-xs text-stone-600 dark:text-muted-foreground bg-emerald-50/70 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5 font-medium">
                {benchmarkLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>
                  {benchmarkInfo && !benchmarkInfo.isFallback
                    ? `Media BD: ${benchmarkInfo.producersCount} ${benchmarkInfo.producersCount === 1 ? 'productor' : 'productores'} (${benchmarkInfo.totalHas} Has)`
                    : 'Referencia general'}
                </span>
              </div>
            </div>
          </div>

          {/* Bloque 1: Card de Selección de Rango de Edad de Montes */}
          <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 md:p-6 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <Trees className="w-4 h-4" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-primary">
                    Filtro por Edad de los Montes
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[#8f827a] dark:text-muted-foreground mt-1">
                  Evalúa lo que te cuesta producir en montes de esta edad (en cualquier campaña en que tus árboles hayan transitado por esa etapa) frente a la media de otros productores en idéntica etapa etaria.
                </p>
              </div>

              {/* Botón reset a default */}
              {ageRangePreset !== "9-11" && (
                <button
                  onClick={() => setAgeRangePreset("9-11")}
                  className="text-xs font-semibold text-[#8c735d] dark:text-muted-foreground hover:text-[#524135] underline underline-offset-2 self-start sm:self-auto cursor-pointer"
                >
                  Restablecer a 9 a 11 años
                </button>
              )}
            </div>

            {/* Presets de Rango de Edad */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "young", label: "1 a 5 años", badge: "Formación" },
                { id: "9-11", label: "9 a 11 años", badge: "Producción media" },
                { id: "custom", label: "Personalizado...", badge: "Rango a medida" },
              ].map((preset) => {
                const isActive = ageRangePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setAgeRangePreset(preset.id as any)}
                    className={cn(
                      "px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all border flex items-center gap-2 cursor-pointer shadow-2xs",
                      isActive
                        ? "bg-[#4a3e39] text-white border-[#4a3e39] shadow-xs"
                        : "bg-card text-[#4a3e39] dark:text-foreground border-stone-200/80 dark:border-border hover:bg-stone-50 dark:bg-muted/60 hover:border-stone-300 dark:border-border"
                    )}
                  >
                    <span className="font-semibold">{preset.label}</span>
                    <span
                      className={cn(
                        "text-[10px] px-1.5 py-0.5 rounded-md font-normal",
                        isActive
                          ? "bg-card/20 text-white"
                          : "bg-stone-100 dark:bg-muted text-[#8f827a] dark:text-muted-foreground"
                      )}
                    >
                      {preset.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selector de Rango Personalizado si se selecciona "custom" */}
            {ageRangePreset === "custom" && (
              <div className="pt-2 pb-1 border-t border-stone-100 dark:border-border/60 flex flex-wrap items-center gap-4 animate-in fade-in-50 duration-150">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4a3e39] dark:text-foreground">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 dark:text-muted-foreground" />
                  <span>Definir rango personalizado:</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <label className="text-[10px] text-[#8f827a] dark:text-muted-foreground font-medium block mb-0.5">
                      Edad Mínima (años)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={customMinAge}
                      onChange={(e) => setCustomMinAge(Math.max(1, Number(e.target.value)))}
                      className="w-24 px-3 py-1.5 bg-card border border-stone-200 dark:border-border rounded-xl text-xs font-semibold text-primary focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                  <span className="text-[#8f827a] dark:text-muted-foreground text-sm self-end pb-2 font-bold">—</span>
                  <div className="relative">
                    <label className="text-[10px] text-[#8f827a] dark:text-muted-foreground font-medium block mb-0.5">
                      Edad Máxima (años)
                    </label>
                    <input
                      type="number"
                      min={customMinAge}
                      max={40}
                      value={customMaxAge}
                      onChange={(e) => setCustomMaxAge(Math.max(customMinAge, Number(e.target.value)))}
                      className="w-24 px-3 py-1.5 bg-card border border-stone-200 dark:border-border rounded-xl text-xs font-semibold text-primary focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Banner de Montes Coincidentes a lo largo de las campañas */}
            {cohortAnalysis.totalHaYears > 0 ? (
              <div className="bg-[#f8f5ee] dark:bg-muted/50 border border-[#e8dfcf] dark:border-border rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-primary flex items-center gap-1.5">
                      <Trees className="w-4 h-4 text-emerald-700" />
                      Lotes que alcanzaron esta edad ({cohortAnalysis.monteSummaries.length} de {montes.length} montes en {cohortAnalysis.activeCampaignsCount} campañas):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {cohortAnalysis.monteSummaries.map((m) => (
                        <span
                          key={m.monteId}
                          className="bg-card/90 border border-[#ded5c5] dark:border-border px-2 py-0.5 rounded-lg text-xs font-medium text-[#4a3e39] dark:text-foreground shadow-2xs"
                        >
                          {m.monteName}{" "}
                          <span className="text-[#8f827a] dark:text-muted-foreground">
                            ({m.minAge === m.maxAge ? `${m.minAge} años` : `${m.minAge} a ${m.maxAge} años`} ·{" "}
                            {m.startYear === m.endYear ? `Campaña ${m.startYear}` : `Campañas ${m.startYear}-${m.endYear}`} ·{" "}
                            {formatDecimal(m.hectareas, 1)} ha)
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-medium text-[#5c4a3f] dark:text-foreground shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-[#e8dfcf] dark:border-border">
                  <div>
                    Muestra evaluada: <strong className="text-primary">{formatDecimal(cohortAnalysis.totalHaYears, 1)} ha-año</strong>
                  </div>
                  <div>
                    Cosecha acumulada: <strong className="text-primary">{cohortAnalysis.totalKilosInBracket.toLocaleString("es-AR")} kg</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 text-center">
                <p className="text-xs sm:text-sm text-amber-900 font-medium">
                  Aún no tienes registros de campañas donde tus montes hayan tenido entre {effectiveAgeRange.min} y {effectiveAgeRange.max} años de edad.
                </p>
                <button
                  onClick={() => setAgeRangePreset(ageRangePreset === "9-11" ? "young" : "9-11")}
                  className="mt-2 text-xs font-bold text-amber-900 hover:underline cursor-pointer"
                >
                  Hacer clic aquí para cambiar al rango de {ageRangePreset === "9-11" ? "1 a 5 años" : "9 a 11 años"}
                </button>
              </div>
            )}
          </div>

          {/* Bloque 2: Fila de 4 Tarjetas KPI Comparativas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {/* Card 1: Costo / Ha Medio Anual */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#8f827a] dark:text-muted-foreground">
                  <span>Costo / Ha Medio Anual</span>
                  <span className="text-[11px] text-stone-400">USD / Ha / Año</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-primary mt-2">
                  ${Math.round(producerTotalCostHa).toLocaleString("es-AR")}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 dark:border-border/60 flex items-center justify-between gap-2">
                <div className="text-xs text-[#8f827a] dark:text-muted-foreground">
                  Media otros: <span className="font-semibold text-[#4a3e39] dark:text-foreground">${Math.round(benchmarkData.totalCostosHa).toLocaleString("es-AR")}</span>
                </div>
                {renderComparisonBadge(diffTotalHa, diffTotalHaPercent, false)}
              </div>
            </div>

            {/* Card 2: Costo / Kg Medio */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#8f827a] dark:text-muted-foreground">
                  <span>Costo / Kg Medio</span>
                  <span className="text-[11px] text-stone-400">USD / Kilo</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-primary mt-2">
                  {cohortAnalysis.totalKilosInBracket > 0 ? (
                    `$${formatDecimal(producerTotalCostKg, 2)}`
                  ) : (
                    <span className="text-lg text-stone-400 font-normal">Sin cosecha</span>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 dark:border-border/60 flex items-center justify-between gap-2">
                <div className="text-xs text-[#8f827a] dark:text-muted-foreground">
                  Media otros: <span className="font-semibold text-[#4a3e39] dark:text-foreground">{benchmarkData.totalCostosKg > 0 ? `$${formatDecimal(benchmarkData.totalCostosKg, 2)}` : "—"}</span>
                </div>
                {cohortAnalysis.totalKilosInBracket > 0 && benchmarkData.totalCostosKg > 0 ? (
                  renderComparisonBadge(diffTotalKg, diffTotalKgPercent, false)
                ) : (
                  <span className="text-[10px] text-stone-400 font-medium">N/A</span>
                )}
              </div>
            </div>

            {/* Card 3: Rendimiento Medio Anual */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#8f827a] dark:text-muted-foreground">
                  <span>Rendimiento Medio Anual</span>
                  <span className="text-[11px] text-stone-400">Kg / Ha / Año</span>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-primary mt-2">
                  {Math.round(producerRendimiento).toLocaleString("es-AR")}{" "}
                  <span className="text-sm font-medium text-[#8f827a] dark:text-muted-foreground">kg/ha</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 dark:border-border/60 flex items-center justify-between gap-2">
                <div className="text-xs text-[#8f827a] dark:text-muted-foreground">
                  Media otros: <span className="font-semibold text-[#4a3e39] dark:text-foreground">{benchmarkData.kilosPorHa.toLocaleString("es-AR")} kg/ha</span>
                </div>
                {renderComparisonBadge(diffRendimiento, diffRendimientoPercent, true)}
              </div>
            </div>

            {/* Card 4: Diagnóstico de Competitividad */}
            <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-5 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#8f827a] dark:text-muted-foreground">
                  <span>Índice en esta etapa</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div className="mt-2">
                  {diffTotalHa <= 0 ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-bold border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Estructura Eficiente</span>
                    </div>
                  ) : diffTotalHaPercent !== null && diffTotalHaPercent <= 15 ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-50 text-blue-800 text-sm font-bold border border-blue-200">
                      <Scale className="w-4 h-4 text-blue-600" />
                      <span>Alineado a la Media</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 text-sm font-bold border border-amber-200">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <span>Oportunidad de Ajuste</span>
                    </div>
                  )}
                </div>
              </div>
              <p className="mt-3 text-xs text-[#8f827a] dark:text-muted-foreground leading-relaxed border-t border-stone-100 dark:border-border/60 pt-2.5">
                {diffTotalHa <= 0
                  ? `Tus costos anuales en esta etapa etaria son un ${Math.abs(diffTotalHaPercent || 0).toFixed(1)}% más bajos que la media de otros productores.`
                  : `Tus costos anuales en esta etapa etaria se sitúan un ${(diffTotalHaPercent || 0).toFixed(1)}% por encima de la media de otros productores.`}
              </p>
            </div>
          </div>

          {/* Bloque 3: Gráfico Comparativo de Barras Agrupadas */}
          <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-6 shadow-md">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-primary">
                  Comparativa de Rubros (Costo Medio Anual en esta Etapa)
                </h3>
                <p className="text-xs text-[#8f827a] dark:text-muted-foreground mt-0.5">
                  Estrato: <span className="font-semibold text-primary">{effectiveAgeRange.label}</span> · {benchmarkData.description}
                </p>
              </div>

              {/* Selector Toggle: USD/Ha o USD/Kg */}
              <div className="inline-flex p-1 bg-stone-100 dark:bg-muted rounded-xl border border-stone-200 dark:border-border text-xs shadow-2xs">
                <button
                  onClick={() => setComparisonMetric("ha")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer",
                    comparisonMetric === "ha"
                      ? "bg-[#4a3e39] text-white shadow-xs"
                      : "text-stone-600 dark:text-muted-foreground hover:text-stone-900"
                  )}
                >
                  USD / Ha / Año
                </button>
                <button
                  onClick={() => setComparisonMetric("kg")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer",
                    comparisonMetric === "kg"
                      ? "bg-[#4a3e39] text-white shadow-xs"
                      : "text-stone-600 dark:text-muted-foreground hover:text-stone-900"
                  )}
                >
                  USD / Kilo
                </button>
              </div>
            </div>

            {/* Gráfico */}
            <div className="w-full h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={comparisonChartData}
                  margin={{ top: 15, right: 20, left: 10, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.5} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    angle={-15}
                    textAnchor="end"
                    interval={0}
                    height={45}
                  />
                  <YAxis
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickFormatter={(val) =>
                      comparisonMetric === "ha" ? `$${val.toLocaleString("es-AR")}` : `$${val.toFixed(2)}`
                    }
                  />
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      comparisonMetric === "ha"
                        ? `$${Number(value).toLocaleString("es-AR")} USD/Ha/Año`
                        : `$${Number(value).toFixed(2)} USD/Kg`,
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      color: "hsl(var(--popover-foreground))",
                      borderRadius: "12px",
                      border: "1px solid hsl(var(--border))",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                    }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "10px", fontSize: "12px" }} />
                  <Bar
                    dataKey="Mi Finca"
                    fill="#a37764"
                    radius={[4, 4, 0, 0]}
                    name="Mi Finca (Media en esta etapa)"
                  />
                  <Bar
                    dataKey="Media Otros"
                    fill="#baab92"
                    radius={[4, 4, 0, 0]}
                    name="Media Otros Productores"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bloque 4: Tabla Detallada Comparativa por Rubro */}
          <div className="bg-card rounded-2xl border border-stone-200/60 dark:border-border p-6 shadow-md">
            <div className="mb-4">
              <h3 className="text-base sm:text-lg font-bold text-primary">
                Detalle Comparativo por Rubro (Promedio en esta Etapa de Edad)
              </h3>
              <p className="text-xs text-[#8f827a] dark:text-muted-foreground mt-0.5">
                Comparativa transversal de costos anuales por hectárea y por kilo para cada rubro frente a la media de otros productores para {effectiveAgeRange.label}.
              </p>
            </div>

            <div className="w-full overflow-x-auto pb-1">
              <table className="w-full min-w-[750px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#e8e2d9] dark:border-border text-xs font-semibold text-[#8f827a] dark:text-muted-foreground uppercase tracking-wider bg-stone-50/50 dark:bg-muted/50">
                    <th className="sticky left-0 z-[5] bg-stone-50/95 dark:bg-muted/95 py-3 text-left pl-3 shadow-[1px_0_0_0_#e8e2d9] dark:shadow-[1px_0_0_0_hsl(var(--border))]">
                      Rubro / Categoría
                    </th>
                    <th className="py-3 text-right pr-4">Mi Costo / Ha / Año</th>
                    <th className="py-3 text-right pr-4">Media Otros / Ha</th>
                    <th className="py-3 text-right pr-4">Diferencia Ha</th>
                    <th className="py-3 text-right pr-4">Mi Costo / Kg</th>
                    <th className="py-3 text-right pr-4">Media Otros / Kg</th>
                    <th className="py-3 text-right pr-3">Diferencia Kg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0eae1] dark:divide-border/60">
                  {comparisonList.map((item) => {
                    const categoryConfig = CATEGORIES_CONFIG[item.key];
                    const IconComponent = categoryConfig?.icon || MoreHorizontal;
                    const iconColor = categoryConfig?.color || "#64748b";

                    return (
                      <tr
                        key={item.key}
                        className="hover:bg-[#faf8f5] dark:bg-muted/50 transition-colors"
                      >
                        <td className="sticky left-0 z-[5] bg-card py-3.5 pl-3 shadow-[1px_0_0_0_#f0eae1]">
                          <div className="flex items-center gap-2">
                            <IconComponent
                              className="w-4 h-4 shrink-0"
                              style={{ color: iconColor }}
                            />
                            <span className="font-semibold text-primary text-sm whitespace-nowrap">
                              {item.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 text-right font-semibold text-primary pr-4 whitespace-nowrap">
                          ${formatDecimal(item.producerCostHa, 2)}
                        </td>
                        <td className="py-3.5 text-right text-stone-600 dark:text-muted-foreground pr-4 whitespace-nowrap">
                          ${formatDecimal(item.benchmarkCostHa, 2)}
                        </td>
                        <td className="py-3.5 text-right pr-4 whitespace-nowrap">
                          <div className="flex items-center justify-end">
                            {renderComparisonBadge(item.diffHa, item.diffHaPercent, false)}
                          </div>
                        </td>
                        <td className="py-3.5 text-right font-semibold text-primary pr-4 whitespace-nowrap">
                          {item.producerCostKg > 0 ? (
                            `$${formatDecimal(item.producerCostKg, 2)}`
                          ) : (
                            <span className="text-stone-300 font-normal">—</span>
                          )}
                        </td>
                        <td className="py-3.5 text-right text-stone-600 dark:text-muted-foreground pr-4 whitespace-nowrap">
                          {item.benchmarkCostKg > 0 ? (
                            `$${formatDecimal(item.benchmarkCostKg, 2)}`
                          ) : (
                            <span className="text-stone-300 font-normal">—</span>
                          )}
                        </td>
                        <td className="py-3.5 text-right pr-3 whitespace-nowrap">
                          <div className="flex items-center justify-end">
                            {item.producerCostKg > 0 && item.benchmarkCostKg > 0 ? (
                              renderComparisonBadge(item.diffKg, item.diffKgPercent, false)
                            ) : (
                              <span className="text-stone-300">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#e8e2d9] dark:border-border bg-[#faf8f5]/80 dark:bg-muted/60 font-semibold text-xs text-[#2b2623] dark:text-foreground">
                    <td className="sticky left-0 z-[5] bg-[#faf8f5] dark:bg-muted/50 py-3.5 pl-3 font-bold text-sm text-primary shadow-[1px_0_0_0_#e8e2d9] dark:shadow-[1px_0_0_0_hsl(var(--border))]">
                      Total U$D Medio Anual
                    </td>
                    <td className="py-3.5 text-right font-bold text-sm text-primary pr-4 whitespace-nowrap">
                      ${formatDecimal(producerTotalCostHa, 2)}
                    </td>
                    <td className="py-3.5 text-right font-bold text-sm text-stone-700 dark:text-foreground pr-4 whitespace-nowrap">
                      ${formatDecimal(benchmarkData.totalCostosHa, 2)}
                    </td>
                    <td className="py-3.5 text-right pr-4 whitespace-nowrap">
                      <div className="flex items-center justify-end">
                        {renderComparisonBadge(diffTotalHa, diffTotalHaPercent, false)}
                      </div>
                    </td>
                    <td className="py-3.5 text-right font-bold text-sm text-primary pr-4 whitespace-nowrap">
                      {producerTotalCostKg > 0 ? (
                        `$${formatDecimal(producerTotalCostKg, 2)}`
                      ) : (
                        <span className="text-stone-400 font-normal">—</span>
                      )}
                    </td>
                    <td className="py-3.5 text-right font-bold text-sm text-stone-700 dark:text-foreground pr-4 whitespace-nowrap">
                      {benchmarkData.totalCostosKg > 0 ? (
                        `$${formatDecimal(benchmarkData.totalCostosKg, 2)}`
                      ) : (
                        <span className="text-stone-400 font-normal">—</span>
                      )}
                    </td>
                    <td className="py-3.5 text-right pr-3 whitespace-nowrap">
                      <div className="flex items-center justify-end">
                        {producerTotalCostKg > 0 && benchmarkData.totalCostosKg > 0 ? (
                          renderComparisonBadge(diffTotalKg, diffTotalKgPercent, false)
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: INTERVALO DE AÑOS (Screenshot 3)                  */}
      {/* ========================================================= */}
      <Dialog open={intervalModalOpen} onOpenChange={setIntervalModalOpen}>
        <DialogContent className="max-w-md bg-card rounded-3xl p-6 sm:p-7 border-none shadow-xl">
          <DialogHeader className="flex flex-row items-center justify-between pb-2">
            <DialogTitle className="text-xl font-bold text-[#2b2623] dark:text-foreground">
              Intervalo de años
            </DialogTitle>
          </DialogHeader>

          {/* Subtabs del modal: Filtrar | Comparar */}
          <div className="flex border-b border-[#e5dfd7] dark:border-border text-sm font-semibold mb-6">
            <button
              onClick={() => setModalTab("filtrar")}
              className={cn(
                "pb-2 px-2 transition-all cursor-pointer",
                modalTab === "filtrar"
                  ? "border-b-2 border-[#54443e] text-[#54443e] dark:text-foreground"
                  : "text-stone-400 hover:text-stone-600 dark:text-muted-foreground"
              )}
            >
              Filtrar
            </button>
            <button
              onClick={() => setModalTab("comparar")}
              className={cn(
                "pb-2 px-4 transition-all cursor-pointer",
                modalTab === "comparar"
                  ? "border-b-2 border-[#54443e] text-[#54443e] dark:text-foreground"
                  : "text-stone-400 hover:text-stone-600 dark:text-muted-foreground"
              )}
            >
              Comparar
            </button>
          </div>

          {/* Opciones de Radio */}
          <div className="space-y-4">
            <RadioGroup
              value={modalRadioOption}
              onValueChange={(val: any) => setModalRadioOption(val)}
              className="space-y-3"
            >
              <label className="flex items-center gap-3 cursor-pointer text-sm font-medium text-[#2b2623] dark:text-foreground">
                <RadioGroupItem
                  value="last3"
                  className="border-stone-400 text-[#4a3e39] dark:text-foreground focus:ring-[#4a3e39]"
                />
                <span>Últimos 3 años</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer text-sm font-medium text-[#2b2623] dark:text-foreground">
                <RadioGroupItem
                  value="last5"
                  className="border-stone-400 text-[#4a3e39] dark:text-foreground focus:ring-[#4a3e39]"
                />
                <span>Últimos 5 años</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer text-sm font-medium text-[#2b2623] dark:text-foreground">
                <RadioGroupItem
                  value="custom"
                  className="border-stone-400 text-[#4a3e39] dark:text-foreground focus:ring-[#4a3e39]"
                />
                <span>Personalizado</span>
              </label>
            </RadioGroup>

            {/* Inputs de Año Inicio y Año Fin (visibles al seleccionar Personalizado) */}
            {modalRadioOption === "custom" && (
              <div className="pt-2 pl-7 flex items-center gap-3 animate-in fade-in-50 duration-150">
                <div className="flex-1 relative">
                  <label className="absolute -top-2 left-3 bg-card px-1 text-[11px] font-medium text-[#8f827a] dark:text-muted-foreground">
                    Año de inicio
                  </label>
                  <select
                    value={customStartYear}
                    onChange={(e) => setCustomStartYear(Number(e.target.value))}
                    className="w-full bg-card border border-[#c8d6e5] dark:border-border text-[#2b2623] dark:text-foreground text-sm font-medium rounded-xl px-3 py-2.5 appearance-none focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
                  >
                    {allHistoricalYears.map((yr) => (
                      <option key={`start-${yr}`} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-stone-500 dark:text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <span className="text-[#8f827a] dark:text-muted-foreground font-semibold text-base">—</span>

                <div className="flex-1 relative">
                  <label className="absolute -top-2 left-3 bg-card px-1 text-[11px] font-medium text-[#8f827a] dark:text-muted-foreground">
                    Año de finalización
                  </label>
                  <select
                    value={customEndYear}
                    onChange={(e) => setCustomEndYear(Number(e.target.value))}
                    className="w-full bg-card border border-[#c8d6e5] dark:border-border text-[#2b2623] dark:text-foreground text-sm font-medium rounded-xl px-3 py-2.5 appearance-none focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
                  >
                    {allHistoricalYears.map((yr) => (
                      <option key={`end-${yr}`} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-stone-500 dark:text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}
          </div>

          <hr className="border-t border-[#ede7df] dark:border-border my-6" />

          {/* Botones del footer del modal */}
          <div className="flex items-center justify-end gap-4">
            <button
              onClick={() => setIntervalModalOpen(false)}
              className="text-sm font-semibold text-[#54443e] dark:text-foreground hover:text-[#2b2623] dark:text-foreground transition-colors px-3 py-2 cursor-pointer"
            >
              Cancelar
            </button>
            <Button
              onClick={handleApplyIntervalModal}
              className="bg-[#4a3e39] hover:bg-[#3d322d] text-white dark:bg-primary dark:hover:bg-primary/90 dark:text-primary-foreground rounded-full px-7 py-2 font-medium text-sm shadow-xs transition-colors"
            >
              Aplicar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sheet para agregar y editar costos */}
      <AddCostoSheet
        open={sheetOpen}
        onOpenChange={(open) => {
          setSheetOpen(open);
          if (!open) setEditingCosto(null);
        }}
        onSave={handleUpdateCosto}
        editingCosto={editingCosto}
        existingCosts={costosFiltered}
      />

      {/* Diálogo para confirmar eliminación de costo */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-card rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#2b2623] dark:text-foreground">¿Eliminar este costo?</AlertDialogTitle>
            <AlertDialogDescription className="text-stone-500 dark:text-muted-foreground">
              Se eliminará permanentemente el registro de costo seleccionado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl border-stone-200 dark:border-border">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Costos;