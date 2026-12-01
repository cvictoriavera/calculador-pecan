import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { 
  TrendingUp, 
  Scale, 
  Trees, 
  DollarSign, 
  ArrowRight,
  PieChart as PieChartIcon,
  Table2
} from "lucide-react";
import { 
  ResponsiveContainer, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";

const COST_DISTRIBUTION = [
  { name: "Mano de Obra", value: 87704, percentage: "37.2%", color: "#a37764" },
  { name: "Insumos", value: 43912, percentage: "18.6%", color: "#baab92" },
  { name: "Administración", value: 39431, percentage: "16.7%", color: "#a28777" },
  { name: "Cosecha", value: 24760, percentage: "10.5%", color: "#6b4c42" },
  { name: "Energía", value: 20428, percentage: "8.7%", color: "#c49a6c" },
  { name: "Combustible", value: 12954, percentage: "5.5%", color: "#c39e88" },
  { name: "Mantenimiento", value: 6544, percentage: "2.8%", color: "#8a655a" },
];

const PROVINCE_DISTRIBUTION = [
  { name: "Córdoba", has: 31.6, fincas: 2, produccion: 25590 },
  { name: "Buenos Aires", has: 23.3, fincas: 2, produccion: 7198 },
  { name: "Tucumán", has: 14.0, fincas: 1, produccion: 11592 },
];

export default function ResumenEjecutivo() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 max-w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-lg md:text-2xl font-bold tracking-tight text-primary m-0">
              Resumen Ejecutivo
            </h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-semibold px-2.5 py-0.5 rounded-full">
              Panel Estadístico
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Visión global consolidada del clúster de productores de pecán, rendimientos y costos.
          </p>
        </div>

        <Button
          onClick={() => navigate("/indicadores")}
          className="gap-2 bg-primary text-primary-foreground rounded-xl font-medium shadow-xs hover:bg-primary/90"
        >
          <Table2 className="w-4 h-4" />
          <span>Ver Tablas de Indicadores</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Superficie Monitoreada</p>
            <Trees className="w-4 h-4 md:w-5 md:h-5 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[2.2]" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">68,9</span>
            <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">Has</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Distribuido en <span className="font-semibold text-foreground">5 fincas</span> (Córdoba, BsAs, Tucumán)
          </p>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Volumen de Cosecha</p>
            <Scale className="w-4 h-4 md:w-5 md:h-5 text-amber-600 shrink-0 stroke-[2.2]" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">44.380</span>
            <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">Kg</span>
          </div>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
            Rendimiento promedio: 644 kg/ha
          </p>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Costo Total Operativo</p>
            <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-[#e08a28] shrink-0 stroke-[2.2]" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">$235.733</span>
            <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">USD</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Promedio: <span className="font-semibold text-foreground">$3.421 / Ha</span>
          </p>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Costo Unitario por Kilo</p>
            <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-sky-600 shrink-0 stroke-[2.2]" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">$5,31</span>
            <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">USD/Kg</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Rango: <span className="font-semibold text-foreground">$4,16 - $10,47</span> / Kg
          </p>
        </Card>
      </div>

      {/* Middle Row: Cost Distribution and Regional Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cost Distribution Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="p-5 border-b border-border/60">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>
                  Estructura Porcentual de Costos
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Distribución total del gasto acumulado ($235.733 USD)
                </p>
              </div>
              <PieChartIcon className="w-4 h-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 items-center gap-4">
            <div className="h-[240px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={COST_DISTRIBUTION}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    innerRadius={50}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {COST_DISTRIBUTION.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      color: "hsl(var(--popover-foreground))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                    formatter={(val) => [`$ ${Number(val ?? 0).toLocaleString()} USD`, "Costo"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 text-xs">
              {COST_DISTRIBUTION.map((item) => (
                <div key={item.name} className="flex items-center justify-between py-1 border-b border-border/40 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="font-medium text-foreground">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground font-mono">$ {item.value.toLocaleString()}</span>
                    <span className="font-bold text-foreground w-12 text-right">{item.percentage}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Regional Analysis */}
        <Card>
          <CardHeader className="p-5 border-b border-border/60">
            <CardTitle>
              Distribución por Provincia
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Superficie y producción por provincia
            </p>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {PROVINCE_DISTRIBUTION.map((prov) => (
              <div key={prov.name} className="p-3 rounded-xl bg-muted/40 border border-border/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-foreground">{prov.name}</span>
                  <Badge variant="secondary" className="text-xs font-normal">
                    {prov.fincas} {prov.fincas === 1 ? 'finca' : 'fincas'}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Superficie:</span>
                    <span className="font-bold text-foreground">{prov.has} Has</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Producción:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{prov.produccion.toLocaleString()} Kg</span>
                  </div>
                </div>
              </div>
            ))}

            <div className="pt-2">
              <Button
                variant="outline"
                onClick={() => navigate("/indicadores")}
                className="w-full text-xs gap-2 rounded-xl"
              >
                <span>Explorar Indicadores Detallados</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
