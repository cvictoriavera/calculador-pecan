import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  yieldCurveFormSchema,
  type YieldCurveFormData
} from "@/lib/validationSchemas";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Info, Save, X, Plus, Loader2 } from "lucide-react"; // Agregado Loader2

interface EditarCurvaRendimientoProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: YieldCurveFormData) => void;
  editingData?: YieldCurveFormData;
  isSaving?: boolean; // Agregada prop isSaving
}

export function EditarCurvaRendimientoForm({ open, onOpenChange, onSave, editingData, isSaving = false }: EditarCurvaRendimientoProps) {
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors }
  } = useForm<YieldCurveFormData>({
    resolver: zodResolver(yieldCurveFormSchema),
    defaultValues: {
      rows: Array.from({ length: 20 }, (_, i) => ({
        age: i + 1,
        yield_kg: 0,
      })),
    },
  });

  useEffect(() => {
    if (editingData) {
      setValue("rows", editingData.rows);
    }
  }, [editingData, setValue]);
  
  const watchedRows = watch("rows");

  // Prepare chart data
  const chartData = watchedRows.map(row => ({
    age: row.age,
    kg: row.yield_kg,
  }));
  
  const addNewRow = () => {
    const maxAge = Math.max(...watchedRows.map(row => row.age));
    const newRow = { age: maxAge + 1, yield_kg: 0 };
    setValue("rows", [...watchedRows, newRow]);
  };
  
  const onFormSubmit = (data: YieldCurveFormData) => {
    onSave(data);
  };
  
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-5xl overflow-y-auto bg-background">
        <SheetHeader className="pb-4 border-b border-stone-200/60 dark:border-border">
          <SheetTitle className="text-base md:text-lg font-bold tracking-tight text-primary dark:text-foreground">
            Configuración de Curva de Rendimiento
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col pt-4 space-y-5">
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground mb-4">
              Define cuántos kilos esperas que produzca UN solo árbol según su edad, bajo condiciones normales de manejo.
            </p>

            <Alert className="mb-5 rounded-xl border border-stone-200/70 dark:border-border bg-card text-foreground">
              <Info className="h-4 w-4 text-accent" />
              <AlertDescription className="text-xs sm:text-sm text-muted-foreground">
                <strong className="text-primary dark:text-foreground">Importante:</strong> Ingresa el valor unitario por árbol. El sistema calculará automáticamente los totales por hectárea basándose en la densidad de plantación de cada monte.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-5 min-h-0">
              {/* Left Side: Inputs */}
              <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card space-y-4 flex flex-col min-h-0">
                <h3 className="text-sm font-bold tracking-tight text-primary dark:text-foreground">
                  Estándar de Productividad (Kg/Planta)
                </h3>
                <div className="w-full">
                  <div className="overflow-y-auto space-y-2 max-h-80 pr-1">
                    {watchedRows.map((row, index) => (
                      <div key={row.age} className="flex items-center gap-3">
                        <Label className="w-16 text-xs font-semibold text-primary/90 dark:text-foreground/85 shrink-0">
                          Año {row.age}
                        </Label>
                        <Controller
                          name={`rows.${index}.yield_kg`}
                          control={control}
                          render={({ field }) => (
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="0.0"
                              value={field.value || ""}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              className="flex-1 h-9 tabular-nums"
                            />
                          )}
                        />
                        <span className="text-xs text-muted-foreground w-6 shrink-0">kg</span>
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addNewRow}
                    className="gap-2 mt-4 w-full rounded-xl border-dashed border-stone-300 dark:border-border bg-transparent hover:bg-muted/60 text-primary dark:text-foreground text-sm"
                    disabled={isSaving}
                  >
                    <Plus className="h-4 w-4" />
                    Agregar Año
                  </Button>
                  {errors.rows && (
                    <p className="text-xs text-destructive mt-1.5">
                      {errors.rows.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Right Side: Chart */}
              <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card space-y-4">
                <h3 className="text-sm font-bold tracking-tight text-primary dark:text-foreground">
                  Vista Previa de la Curva
                </h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                      <XAxis
                        dataKey="age"
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        label={{
                          value: 'Edad (Años)',
                          position: 'insideBottom',
                          offset: -8,
                          fill: 'hsl(var(--muted-foreground))',
                          fontSize: 11,
                        }}
                      />
                      <YAxis
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        label={{
                          value: 'Kg / Planta',
                          angle: -90,
                          position: 'insideLeft',
                          fill: 'hsl(var(--muted-foreground))',
                          fontSize: 11,
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--popover))",
                          color: "hsl(var(--popover-foreground))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                        labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                        formatter={(value) => [`${value ?? 0} kg`, "Producción"]}
                        labelFormatter={(label) => `Año ${label}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="kg"
                        stroke="#c49a6c"
                        strokeWidth={2.5}
                        dot={{ fill: '#c49a6c', strokeWidth: 2, r: 3 }}
                        activeDot={{ r: 5, fill: '#c49a6c' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-stone-200/60 dark:border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="gap-2 rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
              disabled={isSaving}
            >
              <X className="h-4 w-4" />
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSubmit(onFormSubmit)}
              className="gap-2 rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Guardar y Recalcular Proyecciones
                </>
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}