import { useState, useEffect } from "react"; // <--- CORREGIDO AQUÍ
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
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/contexts/AppContext";
import { CurrencyInput } from "@/components/ui/currency-input";
import { formatCurrency } from "@/lib/calculations";
import {
  registrarProduccionFormSchema,
  type RegistrarProduccionFormData
} from "@/lib/validationSchemas";
import {
  ChevronRight,
  ChevronLeft,
  ClipboardList,
  Package,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2
} from "lucide-react";
import { getYieldModelsByProject } from "@/services/yieldModelService";

interface MonteProduccion {
  monteId: string;
  nombre: string;
  hectareas: number;
  edad: number;
  kgRecolectados: number;
}

interface RegistrarProduccionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: RegistrarProduccionFormData) => void;
  isSaving?: boolean;
  editingData?: {
    precioPromedio: number;
    metodo: "detallado" | "total";
    produccionPorMonte: MonteProduccion[];
  };
}

export function RegistrarProduccionForm({ open, onOpenChange, onSave, editingData, isSaving = false }: RegistrarProduccionProps) {
  const { montes, currentCampaign, currentProjectId } = useApp();
  const [step, setStep] = useState(1);
  const [showJovenes, setShowJovenes] = useState(false);
  
  // ESTADO PARA LA CURVA REAL
  const [yieldCurve, setYieldCurve] = useState<Array<{year: number, kg: number}>>([]);

  // EFECTO: CARGAR CURVA DESDE BD
  useEffect(() => {
    const loadCurve = async () => {
        if (!currentProjectId) return;
        try {
            const models = await getYieldModelsByProject(currentProjectId);
            const activeModel = models.find((m: any) => m.is_active == 1) || models[0];
            
            if (activeModel && activeModel.yield_data) {
                const parsedData = typeof activeModel.yield_data === 'string' 
                    ? JSON.parse(activeModel.yield_data) 
                    : activeModel.yield_data;
                setYieldCurve(parsedData);
            }
        } catch (error) {
            console.error("Error cargando curva de rendimiento para distribución:", error);
        }
    };
    if (open) loadCurve();
  }, [currentProjectId, open]);

  // HELPER: Obtener rendimiento estimado por edad según curva real
  const getEstimatedYieldPerTree = (edad: number) => {
    if (!yieldCurve || yieldCurve.length === 0) return 0;
    
    // Buscar coincidencia exacta
    const match = yieldCurve.find(y => y.year === edad);
    if (match) return match.kg;

    // Si es mayor al último año registrado, usar el último (meseta)
    const lastPoint = yieldCurve[yieldCurve.length - 1];
    if (edad > lastPoint.year) return lastPoint.kg;

    return 0;
  };

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors }
  } = useForm<RegistrarProduccionFormData>({
    resolver: zodResolver(registrarProduccionFormSchema),
    defaultValues: editingData ? {
      precioPromedio: editingData.precioPromedio,
      metodo: editingData.metodo,
      pesoTotal: editingData.metodo === "total" ? editingData.produccionPorMonte.reduce((acc, p) => acc + p.kgRecolectados, 0) : 0,
      montesSeleccionados: editingData.metodo === "total" ? editingData.produccionPorMonte.filter(p => p.kgRecolectados > 0).map(p => p.monteId) : [],
      produccionPorMonte: editingData.produccionPorMonte,
    } : {
      precioPromedio: 0,
      metodo: "detallado",
      pesoTotal: 0,
      montesSeleccionados: montes.filter((m) => m.añoPlantacion <= currentCampaign && (currentCampaign - m.añoPlantacion) >= 7).map((m) => m.id),
      produccionPorMonte: montes
        .filter((m) => m.añoPlantacion <= currentCampaign)
        .map((m) => ({
          monteId: m.id,
          nombre: m.nombre,
          hectareas: m.hectareas,
          edad: currentCampaign - m.añoPlantacion,
          kgRecolectados: 0,
        })),
    },
  });

  const watchedValues = watch();
  const watchedMetodo = watch("metodo");
  const watchedProduccionPorMonte = watch("produccionPorMonte");

  // Filter montes that exist in current campaign
  const montesDisponibles = montes
    .filter((m) => m.añoPlantacion <= currentCampaign)
    .map((m) => ({
      ...m,
      edad: currentCampaign - m.añoPlantacion,
    }));

  const montesProductivos = montesDisponibles.filter((m) => m.edad >= 7);
  const montesJovenes = montesDisponibles.filter((m) => m.edad < 7);

  // Calculate totals from watched values
  const totalKg = watchedProduccionPorMonte?.reduce((acc, p) => acc + (p?.kgRecolectados || 0), 0) || 0;
  const facturacionEstimada = totalKg * (watchedValues?.precioPromedio || 0);

  const canProceedStep1 = (watchedValues?.precioPromedio || 0) > 0 && watchedValues?.metodo;
  const canProceedStep2 = totalKg > 0;

  const onFormSubmit = (data: RegistrarProduccionFormData) => {
    onSave(data);
    reset();
    setStep(1);
    setShowJovenes(false);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto bg-background">
        <SheetHeader className="pb-4 border-b border-stone-200/60 dark:border-border">
          <SheetTitle className="text-base md:text-lg font-bold tracking-tight text-primary dark:text-foreground">
            {editingData ? "Editar Producción" : "Cierre de Campaña"} {currentCampaign}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit(onFormSubmit)}>

        {/* Progress Steps */}
        <div className="flex items-center justify-between my-5 px-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`flex items-center ${s < 3 ? "flex-1" : ""}`}>
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                  step >= s
                    ? "bg-accent text-white shadow-xs"
                    : "bg-muted text-muted-foreground border border-stone-200/70 dark:border-border"
                }`}
              >
                {step > s ? <Check className="h-4 w-4" /> : s}
              </div>
              {s < 3 && (
                <div
                  className={`flex-1 h-0.5 mx-2.5 rounded-full transition-colors ${
                    step > s ? "bg-accent" : "bg-stone-200 dark:bg-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Configuración Global */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-bold tracking-tight text-primary dark:text-foreground mb-4">
                Configuración Global
              </h3>

              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card">
                  <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                    Precio Promedio de Venta (USD/Kg)
                  </Label>
                  <Controller
                    name="precioPromedio"
                    control={control}
                    render={({ field }) => (
                      <CurrencyInput
                        value={field.value || ""}
                        onChange={field.onChange}
                        placeholder="0.00"
                      />
                    )}
                  />
                  {errors.precioPromedio && (
                    <p className="text-xs text-destructive mt-1.5">
                      {errors.precioPromedio.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-2.5 block">
                    Método de Carga
                  </Label>
                  <div className="grid grid-cols-1 gap-3">
                    <Card
                      className={`cursor-pointer rounded-xl shadow-2xs transition-all ${
                        watchedMetodo === "detallado"
                          ? "border-accent ring-1 ring-accent bg-accent/5 dark:bg-accent/10"
                          : "border-stone-200/70 dark:border-border bg-card hover:bg-muted/60 dark:hover:bg-muted/50"
                      }`}
                      onClick={() => setValue("metodo", "detallado")}
                    >
                      <CardContent className="p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-accent/15 text-accent dark:bg-accent/20 shrink-0">
                          <ClipboardList className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary dark:text-foreground mb-0">
                            Detallado por Monte
                          </p>
                          <p className="text-xs text-muted-foreground mb-0 mt-0.5">
                            Tengo el peso de cada lote individual
                          </p>
                        </div>
                        {watchedMetodo === "detallado" && (
                          <Check className="h-4 w-4 text-accent shrink-0" />
                        )}
                      </CardContent>
                    </Card>

                    <Card
                      className={`cursor-pointer rounded-xl shadow-2xs transition-all ${
                        watchedMetodo === "total"
                          ? "border-accent ring-1 ring-accent bg-accent/5 dark:bg-accent/10"
                          : "border-stone-200/70 dark:border-border bg-card hover:bg-muted/60 dark:hover:bg-muted/50"
                      }`}
                      onClick={() => setValue("metodo", "total")}
                    >
                      <CardContent className="p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-accent/15 text-accent dark:bg-accent/20 shrink-0">
                          <Package className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary dark:text-foreground mb-0">
                            Total General / A Granel
                          </p>
                          <p className="text-xs text-muted-foreground mb-0 mt-0.5">
                            Tengo el ticket de balanza total
                          </p>
                        </div>
                        {watchedMetodo === "total" && (
                          <Check className="h-4 w-4 text-accent shrink-0" />
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={() => setStep(2)}
                disabled={!canProceedStep1}
                className="rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
              >
                Siguiente
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Ingreso de Datos */}
        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold tracking-tight text-primary dark:text-foreground">
              Ingreso de Producción
            </h3>

            {watchedMetodo === "detallado" ? (
              <div className="space-y-4">
                {/* Montes Productivos */}
                {montesProductivos.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
                      Montes Productivos ({">"}6 años)
                    </h4>
                    <div className="space-y-2.5">
                      {montesProductivos.map((monte) => (
                        <div
                          key={monte.id}
                          className="flex items-center gap-3.5 p-3.5 rounded-xl border border-stone-200/70 dark:border-border bg-card"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-primary dark:text-foreground truncate">
                              {monte.nombre}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {monte.hectareas} ha · {monte.edad} años
                            </p>
                          </div>
                          <div className="w-32">
                            <Controller
                              name={`produccionPorMonte.${montesDisponibles.findIndex(m => m.id === monte.id)}.kgRecolectados`}
                              control={control}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  placeholder="Kg"
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                />
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Montes Jóvenes - Collapsible */}
                {montesJovenes.length > 0 && (
                  <div className="border-t border-stone-200/60 dark:border-border pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full justify-between rounded-xl text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted"
                      onClick={() => setShowJovenes(!showJovenes)}
                    >
                      <span>
                        Montes en Crecimiento ({montesJovenes.length})
                      </span>
                      {showJovenes ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>

                    {showJovenes && (
                      <div className="space-y-2.5 mt-3">
                        <p className="text-xs text-muted-foreground">
                          Registrar cosecha temprana si aplica
                        </p>
                        {montesJovenes.map((monte) => (
                          <div
                            key={monte.id}
                            className="flex items-center gap-3.5 p-3.5 rounded-xl border border-stone-200/70 dark:border-border bg-muted/35 dark:bg-card/60"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-primary dark:text-foreground truncate">
                                  {monte.nombre}
                                </p>
                                <Badge variant="secondary" className="text-[11px] font-medium">
                                  Joven
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground tabular-nums">
                                {monte.hectareas} ha · {monte.edad} años
                              </p>
                            </div>
                            <div className="w-32">
                              <Controller
                                name={`produccionPorMonte.${montesDisponibles.findIndex(m => m.id === monte.id)}.kgRecolectados`}
                                control={control}
                                render={({ field }) => (
                                  <Input
                                    type="number"
                                    placeholder="Kg"
                                    value={field.value || ""}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                )}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card">
                  <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                    Peso Total Recolectado (Kg)
                  </Label>
                  <Controller
                    name="pesoTotal"
                    control={control}
                    render={({ field }) => (
                      <Input
                        type="number"
                        placeholder="Ingrese el peso total"
                        value={field.value || ""}
                        onChange={(e) => {
                          const pesoTotalInput = parseFloat(e.target.value) || 0;
                          field.onChange(pesoTotalInput);

                          // LÓGICA DE DISTRIBUCIÓN CIENTÍFICA
                          const watchedMontesSeleccionados = watch("montesSeleccionados") || [];
                          const selectedMontes = montesDisponibles.filter(m => watchedMontesSeleccionados.includes(m.id));
                          
                          // A) Calcular Potencial Teórico de cada monte
                          const montesConPotencial = selectedMontes.map(monte => {
                             // Obtener rendimiento teórico de la curva (Kg/planta)
                             const yieldPerTree = getEstimatedYieldPerTree(monte.edad);
                             
                             // Usar plantas_por_hectarea si existe, o densidad, o default
                             // @ts-ignore
                             const densidad = monte.plantas_por_hectarea || monte.densidad || 0;
                             
                             // Potencial = Has * Plantas/Ha * Kg/Planta
                             const potencial = monte.hectareas * densidad * yieldPerTree;
                             
                             return { ...monte, potencial };
                          });

                          const totalPotencial = montesConPotencial.reduce((acc, m) => acc + m.potencial, 0);

                          // B) Distribuir proporcionalmente
                          if (selectedMontes.length > 0) {
                            const newProduccionPorMonte = watchedProduccionPorMonte?.map(p => {
                              if (watchedMontesSeleccionados.includes(p.monteId)) {
                                const datosMonte = montesConPotencial.find(m => m.id === p.monteId);
                                
                                let proportion = 0;
                                if (totalPotencial > 0) {
                                    // Método Robusto: Por potencial productivo
                                    proportion = (datosMonte?.potencial || 0) / totalPotencial;
                                } else {
                                    // Fallback: Por área
                                    const totalHas = selectedMontes.reduce((acc, m) => acc + m.hectareas, 0);
                                    proportion = datosMonte ? datosMonte.hectareas / totalHas : 0;
                                }

                                return { ...p, kgRecolectados: Math.round(pesoTotalInput * proportion) };
                              }
                              return { ...p, kgRecolectados: 0 };
                            }) || [];
                            
                            setValue("produccionPorMonte", newProduccionPorMonte);
                          }
                        }}
                        className="h-11 text-base font-semibold tabular-nums"
                      />
                    )}
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    * La distribución automática considera hectáreas, densidad de plantación y la curva de rendimiento configurada.
                  </p>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-2.5 block">
                    ¿Qué montes contribuyeron a esta cosecha?
                  </Label>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {montesDisponibles.map((monte) => (
                      <div
                        key={monte.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-stone-200/70 dark:border-border bg-card"
                      >
                        <Controller
                          name="montesSeleccionados"
                          control={control}
                          render={({ field }) => (
                            <Checkbox
                              checked={field.value?.includes(monte.id) || false}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                let newSelection = [];
                                if (checked) {
                                  newSelection = [...current, monte.id];
                                } else {
                                  newSelection = current.filter(id => id !== monte.id);
                                }
                                field.onChange(newSelection);

                                // RECALCULAR AL CAMBIAR SELECCIÓN
                                const pesoTotal = watch("pesoTotal") || 0;
                                if (pesoTotal > 0) {
                                    const selected = montesDisponibles.filter(m => newSelection.includes(m.id));
                                    
                                    const montesConPotencial = selected.map(m => {
                                        const yieldPerTree = getEstimatedYieldPerTree(m.edad);
                                        // @ts-ignore
                                        const densidad = m.plantas_por_hectarea || m.densidad || 0;
                                        return { ...m, potencial: m.hectareas * densidad * yieldPerTree };
                                    });
                                    const totalPotencial = montesConPotencial.reduce((acc, mk) => acc + mk.potencial, 0);

                                    const newProduccion = watchedProduccionPorMonte?.map(p => {
                                        if (newSelection.includes(p.monteId)) {
                                            const datos = montesConPotencial.find(m => m.id === p.monteId);
                                            let proportion = 0;
                                            if (totalPotencial > 0) {
                                                proportion = (datos?.potencial || 0) / totalPotencial;
                                            } else {
                                                const totalHas = selected.reduce((acc, mh) => acc + mh.hectareas, 0);
                                                proportion = datos ? datos.hectareas / totalHas : 0;
                                            }
                                            return { ...p, kgRecolectados: Math.round(pesoTotal * proportion) };
                                        }
                                        return { ...p, kgRecolectados: 0 };
                                    }) || [];
                                    setValue("produccionPorMonte", newProduccion);
                                }
                              }}
                            />
                          )}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-primary dark:text-foreground truncate">
                              {monte.nombre}
                            </p>
                            {monte.edad < 7 && (
                              <Badge variant="secondary" className="text-[11px] font-medium">
                                Joven
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {monte.hectareas} ha · {monte.edad} años
                          </p>
                        </div>
                        {watchedValues?.montesSeleccionados?.includes(monte.id) && (watchedValues?.pesoTotal || 0) > 0 && (
                          <div className="text-right shrink-0">
                            <p className="text-sm font-bold text-accent tabular-nums">
                              {watchedProduccionPorMonte?.find((p) => p?.monteId === monte.id)?.kgRecolectados?.toLocaleString() || 0}{" "}
                              Kg
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Estimado
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                className="rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Anterior
              </Button>
              <Button
                type="button"
                onClick={() => setStep(3)}
                disabled={!canProceedStep2}
                className="rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
              >
                Siguiente
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Revisión */}
        {step === 3 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold tracking-tight text-primary dark:text-foreground">
              Revisión y Confirmación
            </h3>

            <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Precio Promedio</span>
                <span className="font-semibold text-primary dark:text-foreground tabular-nums">
                  {formatCurrency(watchedValues?.precioPromedio || 0, true)}/Kg
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Producción Total</span>
                <span className="font-semibold text-primary dark:text-foreground tabular-nums">
                  {totalKg.toLocaleString()} Kg
                </span>
              </div>
              <div className="flex justify-between items-center border-t border-primary/15 dark:border-border pt-2.5">
                <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
                  Facturación Estimada
                </span>
                <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
                  {formatCurrency(facturacionEstimada, true)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200/70 dark:border-border bg-card overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted/60">
                  <tr>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">
                      Monte
                    </th>
                    <th className="text-right p-3 text-xs font-semibold text-muted-foreground">
                      Hectáreas
                    </th>
                    <th className="text-right p-3 text-xs font-semibold text-muted-foreground">
                      Producción (Kg)
                    </th>
                    <th className="text-right p-3 text-xs font-semibold text-muted-foreground">
                      Facturación
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {watchedProduccionPorMonte
                    ?.filter((p) => p?.kgRecolectados > 0)
                    .map((prod, index) => (
                      <tr key={prod?.monteId || index} className="border-t border-stone-200/60 dark:border-border">
                        <td className="p-3 text-sm font-semibold text-primary dark:text-foreground">
                          {prod?.nombre}
                        </td>
                        <td className="p-3 text-xs sm:text-sm text-right text-muted-foreground tabular-nums">
                          {prod?.hectareas} ha
                        </td>
                        <td className="p-3 text-sm text-right text-primary dark:text-foreground tabular-nums">
                          {prod?.kgRecolectados.toLocaleString()}
                        </td>
                        <td className="p-3 text-sm text-right text-accent font-semibold tabular-nums">
                          {formatCurrency((prod?.kgRecolectados || 0) * (watchedValues?.precioPromedio || 0), true)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(2)}
                className="rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Anterior
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Confirmar y Guardar
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
        </form>
      </SheetContent>
    </Sheet>
  );
}