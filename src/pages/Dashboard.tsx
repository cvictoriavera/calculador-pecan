import { useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, DollarSign, Sprout, BarChart3, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";
import { useApp } from "@/contexts/AppContext";
import { useCalculationsStore } from "@/stores/calculationsStore";
import { formatCurrency } from "@/lib/calculations";
import { useDataStore } from "@/stores";

const Dashboard = () => {
  // 1. Traemos las campañas
  const { campaigns, campaignsLoading } = useApp();

  // 2. IMPORTANTE: Nos suscribimos a los datos crudos para que el componente
  // se actualice cuando terminen de cargarse desde el servidor.
  const costs = useDataStore(state => state.costs);
  const investments = useDataStore(state => state.investments);
  const productions = useDataStore(state => state.productions);
  const loadAllProductions = useDataStore(state => state.loadAllProductions);

  // 3. Traemos las funciones de cálculo
  const { getTotalCostsByCampaign, getTotalInvestmentsByCampaign } = useCalculationsStore();

  useEffect(() => {
    if (campaigns && campaigns.length > 0) {
      loadAllProductions(campaigns);
    }
  }, [campaigns, loadAllProductions]);

  /// 4. Calculamos los datos. Agregamos 'costs', 'investments' y 'productions' a las dependencias.
  const dashboardData = useMemo(() => {
    if (!campaigns || campaigns.length === 0) return [];

    const sortedCampaigns = [...campaigns].sort((a, b) => a.year - b.year);
    let acumulado = 0;

    return sortedCampaigns.map((camp) => {
      // CAMBIO: Calcular producción real sumando el array 'productions'
      const production = productions
        .filter(p => String(p.campaign_id) === String(camp.id))
        .reduce((sum, p) => sum + Number(p.quantity_kg || 0), 0);

      const price = parseFloat(camp.average_price || "0");
      const ingresos = production * price; // Esto arregla Ingresos y Payback automáticamente

      const costosCamp = getTotalCostsByCampaign(camp.id);
      const inversionesCamp = getTotalInvestmentsByCampaign(camp.id);

      const flujoCaja = ingresos - costosCamp - inversionesCamp;
      acumulado += flujoCaja;

      return {
        year: camp.year.toString(),
        produccion: production,
        ingresos: ingresos,
        costos: costosCamp,
        inversiones: inversionesCamp,
        flujoCaja: flujoCaja,
        flujoAcumulado: acumulado,
        id: camp.id
      };
    });
  }, [campaigns, getTotalCostsByCampaign, getTotalInvestmentsByCampaign, costs, investments, productions]);

  // 3. Calculamos KPIs Generales (Totales o del año actual)
  const kpis = useMemo(() => {
    if (dashboardData.length === 0) return null;

    const currentCalendarYear = new Date().getFullYear().toString();
    let displayIndex = dashboardData.findIndex(d => d.year === currentCalendarYear);

    // Si no hay campaña para el año actual, mostramos la última
    if (displayIndex === -1) {
      displayIndex = dashboardData.length - 1;
    }

    // Datos del año actual o el último registrado
    const currentYearData = dashboardData[displayIndex];
    const previousYearData = displayIndex > 0 ? dashboardData[displayIndex - 1] : null;

    // Cálculo simple de variaciones (evitando división por cero)
    const getVariation = (current: number, previous: number) => {
      if (!previous) return 0;
      return ((current - previous) / previous) * 100;
    };

    // Año de Payback (primer año donde el acumulado se vuelve positivo)
    const paybackYearObj = dashboardData.find(d => d.flujoAcumulado >= 0);
    const paybackYear = paybackYearObj ? paybackYearObj.year : "N/A";

    return {
      displayYear: currentYearData.year,
      produccionTotal: currentYearData.produccion,
      produccionVar: previousYearData ? getVariation(currentYearData.produccion, previousYearData.produccion) : 0,
      ingresosTotal: currentYearData.ingresos,
      ingresosVar: previousYearData ? getVariation(currentYearData.ingresos, previousYearData.ingresos) : 0,
      costosTotal: currentYearData.costos,
      costosRatio: currentYearData.ingresos ? (currentYearData.costos / currentYearData.ingresos) * 100 : 0,
      paybackYear
    };
  }, [dashboardData]);

  if (campaignsLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Si no hay datos, mostrar estado vacío
  if (dashboardData.length === 0) {
    return (
      <div className="text-center py-10">
        <h2 className="text-xl ">No hay datos registrados</h2>
        <p className="text-muted-foreground">Comienza creando una campaña y registrando movimientos.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg md:text-2xl font-bold tracking-tight text-primary m-0">Inicio</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">Visión general de tu operación pecanera</p>
      </div>

      {/* KPI Cards */}
      {kpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card className="p-5 flex flex-col justify-between gap-2.5 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm md:text-base font-semibold text-primary">Producción {kpis.displayYear}</p>
              <Sprout className="w-4 h-4 md:w-5 md:h-5 text-accent shrink-0 stroke-[2.2]" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                {kpis.produccionTotal.toLocaleString("es-AR")}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">Kg</span>
            </div>
            <p className={`text-xs font-semibold ${kpis.produccionVar >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-[#c9534b] dark:text-[#e06c65]"}`}>
              {kpis.produccionVar > 0 ? "+" : ""}{kpis.produccionVar.toFixed(1)}%{" "}
              <span className="font-medium text-muted-foreground">vs. año anterior</span>
            </p>
          </Card>

          <Card className="p-5 flex flex-col justify-between gap-2.5 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm md:text-base font-semibold text-primary">Ingresos {kpis.displayYear}</p>
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-accent shrink-0 stroke-[2.2]" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                ${kpis.ingresosTotal.toLocaleString("es-AR")}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">USD</span>
            </div>
            <p className={`text-xs font-semibold ${kpis.ingresosVar >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-[#c9534b] dark:text-[#e06c65]"}`}>
              {kpis.ingresosVar > 0 ? "+" : ""}{kpis.ingresosVar.toFixed(1)}%{" "}
              <span className="font-medium text-muted-foreground">vs. año anterior</span>
            </p>
          </Card>

          <Card className="p-5 flex flex-col justify-between gap-2.5 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm md:text-base font-semibold text-primary">Costos Operativos</p>
              <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-[#e08a28] shrink-0 stroke-[2.2]" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                ${kpis.costosTotal.toLocaleString("es-AR")}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">USD</span>
            </div>
            <p className="text-xs font-medium text-muted-foreground">{kpis.costosRatio.toFixed(1)}% de los ingresos</p>
          </Card>

          <Card className="p-5 flex flex-col justify-between gap-2.5 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm md:text-base font-semibold text-primary">Payback Estimado</p>
              <BarChart3 className="w-4 h-4 md:w-5 md:h-5 text-accent shrink-0 stroke-[2.2]" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                {kpis.paybackYear}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">Año</span>
            </div>
            <p className="text-xs font-medium text-muted-foreground">Recupero de inversión</p>
          </Card>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Evolución de Producción</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              {/* Usamos dashboardData en lugar de productionData */}
              <BarChart data={dashboardData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis dataKey="year" stroke="hsl(var(--muted-foreground))" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [`${value} kg`, "Producción"]}
                />
                <Bar dataKey="produccion" fill="#a37764" radius={[6, 6, 0, 0]} name="Producción" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Análisis de Payback</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              {/* Usamos dashboardData en lugar de paybackData */}
              <LineChart data={dashboardData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis dataKey="year" stroke="hsl(var(--muted-foreground))" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [`$${Number(value ?? 0).toLocaleString()}`, ""]}
                />
                <Legend />
                <Line type="monotone" dataKey="ingresos" stroke="#a37764" strokeWidth={2} name="Ingresos" />
                <Line type="monotone" dataKey="costos" stroke="#c49a6c" strokeWidth={2} name="Costos" />
                <Line
                  type="monotone"
                  dataKey="flujoAcumulado"
                  stroke="#c39e88"
                  strokeWidth={2.5}
                  name="Flujo Acumulado"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Payback Table */}
      <Card>
        <CardHeader>
          <CardTitle>Tabla Payback</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Campaña</th>
                  <th className="text-right p-3 text-sm font-semibold text-muted-foreground">Ingresos</th>
                  <th className="text-right p-3 text-sm font-semibold text-muted-foreground">Costos Op.</th>
                  <th className="text-right p-3 text-sm font-semibold text-muted-foreground">Inversiones</th>
                  <th className="text-right p-3 text-sm font-semibold text-muted-foreground">Margen de Caja</th>
                  <th className="text-right p-3 text-sm font-semibold text-muted-foreground">Margen Acumulado</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.map((row) => {
                  return (
                    <tr key={row.year} className="border-b border-border/50 hover:bg-secondary/50 transition-colors">
                      <td className="p-3 text-sm font-medium text-foreground">{row.year}</td>
                      <td className="p-3 text-sm text-right text-accent font-semibold">
                        {formatCurrency(row.ingresos)}
                      </td>
                      <td className="p-3 text-sm text-right text-foreground">
                        {formatCurrency(row.costos)}
                      </td>
                      <td className="p-3 text-sm text-right text-foreground">
                        ${row.inversiones.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </td>
                      <td className="p-3 text-sm text-right text-foreground font-medium">
                        ${row.flujoCaja.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </td>
                      <td
                        className={`p-3 text-sm text-right font-bold ${row.flujoAcumulado >= 0 ? "text-accent" : "text-destructive"
                          }`}
                      >
                        ${row.flujoAcumulado.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;