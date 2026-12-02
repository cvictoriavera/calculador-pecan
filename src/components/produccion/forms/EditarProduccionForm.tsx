import React, { useState, useEffect, useMemo } from "react";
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
  Check,
  ChevronDown,
  ChevronUp,
  Loader2
} from "lucide-react";

interface MonteProduccion {
  monteId: string;
  nombre: string;
  hectareas: number;
  edad: number;
  kgRecolectados: number;
}

interface EditarProduccionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: RegistrarProduccionFormData) => void;
  isSaving?: boolean;
  campaignYear?: number; // The year of the campaign being edited (overrides global context)
  editingData: {
    precioPromedio: number;
    metodo: "detallado" | "total";
    produccionPorMonte: MonteProduccion[];
  };
}

export const EditarProduccionForm = React.memo<EditarProduccionProps>(function EditarProduccionForm({ open, onOpenChange, onSave, editingData, isSaving = false, campaignYear }) {
  const { currentCampaign, montes } = useApp();
  // If a specific campaignYear is provided (editing a different campaign), use it.
  // Otherwise fall back to the globally selected campaign year.
  const targetYear = campaignYear ?? currentCampaign;
  const [showJovenes, setShowJovenes] = useState(false);

  // Filter montes that exist in the target campaign year
  const montesDisponibles = useMemo(() => {
    return montes
      .filter((m) => m.añoPlantacion <= targetYear)
      .map((m) => ({
        ...m,
        edad: targetYear - m.añoPlantacion,
      }));
  }, [montes, targetYear]);

  const montesProductivos = montesDisponibles.filter((m) => m.edad >= 7);
  const montesJovenes = montesDisponibles.filter((m) => m.edad < 7);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors }
  } = useForm<RegistrarProduccionFormData>({
    resolver: zodResolver(registrarProduccionFormSchema),
    defaultValues: {
      precioPromedio: 0,
      metodo: "detallado",
      pesoTotal: 0,
      montesSeleccionados: [],
      produccionPorMonte: [],
    },
  });

  useEffect(() => {

    if (editingData && montesDisponibles.length > 0) {

      const produccionPorMonte = montesDisponibles.map(monte => {

        const existingData = editingData.produccionPorMonte.find(
          (p: MonteProduccion) => String(p.monteId) === String(monte.id)
        );

        return {
          monteId: monte.id,
          nombre: monte.nombre,
          hectareas: monte.hectareas,
          edad: monte.edad,
          kgRecolectados: existingData ? Number(existingData.kgRecolectados) : 0,
        };
      });


      // Prepare form data
      const formData: RegistrarProduccionFormData = {
        precioPromedio: editingData.precioPromedio,
        metodo: editingData.metodo,
        produccionPorMonte,
        pesoTotal: 0,
        montesSeleccionados: [],
      };

      // Handle total method specific fields
      if (editingData.metodo === "total") {
        const totalKg = produccionPorMonte.reduce((acc: number, p) => acc + (p.kgRecolectados || 0), 0);
        const montesSeleccionados = produccionPorMonte
          .filter((p) => p.kgRecolectados > 0)
          .map((p) => p.monteId);
        formData.pesoTotal = totalKg;
        formData.montesSeleccionados = montesSeleccionados;
      }

      // Reset the entire form with new data
      reset(formData);
    }
  }, [editingData, montesDisponibles, reset]);

  if (!editingData) return null;

  const watchedValues = watch();
  const watchedMetodo = watch("metodo");
  const watchedPesoTotal = watch("pesoTotal") || 0;
  const watchedMontesSeleccionados = watch("montesSeleccionados") || [];
  const watchedProduccionPorMonte = watch("produccionPorMonte") || [];

  // Los cálculos siguen igual, basados en el watch original
  const totalKg = watchedProduccionPorMonte.reduce((acc, p) => acc + (p?.kgRecolectados || 0), 0);
  const facturacionEstimada = totalKg * (watchedValues?.precioPromedio || 0);

  const onFormSubmit = (data: RegistrarProduccionFormData) => {
    onSave(data);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-background">
        <SheetHeader className="pb-4 border-b border-stone-200/60 dark:border-border">
          <SheetTitle className="text-base md:text-lg font-bold tracking-tight text-primary dark:text-foreground">
            Editar Producción {targetYear}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-5 mt-5">
          {/* Precio de Venta */}
          <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card">
            <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
              Precio de Venta (USD/Kg)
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

          {/* Ingreso de Producción */}
          {watchedMetodo === "detallado" ? (
            <div className="space-y-4">
              {/* Montes Productivos */}
              {montesProductivos.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
                    Montes Productivos ({">"}6 años)
                  </h4>
                  <div className="space-y-2.5">
                    {montesProductivos.map((monte) => {
                      const index = montesDisponibles.findIndex(m => m.id === monte.id);
                      return (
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
                              name={`produccionPorMonte.${index}.kgRecolectados`}
                              control={control}
                              render={({ field: inputField }) => (
                                <Input
                                  type="number"
                                  placeholder="Kg"
                                  value={inputField.value || ""}
                                  onChange={(e) => inputField.onChange(parseFloat(e.target.value) || 0)}
                                />
                              )}
                            />
                          </div>
                        </div>
                      );
                    })}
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
                        Producción temprana si aplica
                      </p>
                      {montesJovenes.map((monte) => {
                        const index = montesDisponibles.findIndex(m => m.id === monte.id);
                        return (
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
                                name={`produccionPorMonte.${index}.kgRecolectados`}
                                control={control}
                                render={({ field: inputField }) => (
                                  <Input
                                    type="number"
                                    placeholder="Kg"
                                    value={inputField.value || ""}
                                    onChange={(e) => inputField.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                )}
                              />
                            </div>
                          </div>
                        );
                      })}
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
                        field.onChange(parseFloat(e.target.value) || 0);
                        // Distribute weight proportionally
                        const totalWeight = parseFloat(e.target.value) || 0;
                        const selectedMontes = montesDisponibles.filter(m => watchedMontesSeleccionados.includes(m.id));
                        const totalHectareas = selectedMontes.reduce((acc, m) => acc + m.hectareas, 0);

                        if (totalHectareas > 0) {
                          const newProduccionPorMonte = watchedProduccionPorMonte?.map(p => {
                            if (watchedMontesSeleccionados.includes(p.monteId)) {
                              const monte = selectedMontes.find(m => m.id === p.monteId);
                              const proportion = monte ? monte.hectareas / totalHectareas : 0;
                              return { ...p, kgRecolectados: Math.round(totalWeight * proportion) };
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
                              if (checked) {
                                field.onChange([...current, monte.id]);
                              } else {
                                field.onChange(current.filter(id => id !== monte.id));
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
                      {watchedMontesSeleccionados?.includes(monte.id) && watchedPesoTotal > 0 && (
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-accent tabular-nums">
                            {watchedProduccionPorMonte?.find((p) => p?.monteId === monte.id)?.kgRecolectados?.toLocaleString() || 0}{" "}
                            Kg
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Proporcional
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Resumen de Facturación */}
          <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Producción Total</span>
              <span className="font-semibold text-primary dark:text-foreground tabular-nums">
                {totalKg.toLocaleString()} Kg
              </span>
            </div>
            <div className="flex justify-between items-center border-t border-primary/15 dark:border-border pt-2.5">
              <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
                Total Facturado
              </span>
              <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
                {formatCurrency(facturacionEstimada, true)}
              </span>
            </div>
          </div>

          {/* Tabla de Facturación por Monte */}
          <div className="rounded-xl border border-stone-200/70 dark:border-border bg-card overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted/60">
                <tr>
                  <th className="text-left p-3 text-xs font-semibold text-muted-foreground">
                    Monte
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
                  .filter((p) => p?.kgRecolectados > 0)
                  .map((prod) => (
                    <tr key={prod?.monteId} className="border-t border-stone-200/60 dark:border-border">
                      <td className="p-3 text-sm font-semibold text-primary dark:text-foreground">
                        {prod?.nombre}
                        {prod?.edad < 7 && (
                          <Badge variant="secondary" className="ml-2 text-[11px] font-medium">
                            Joven
                          </Badge>
                        )}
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

          {/* Botón de Guardar */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
              disabled={isSaving}
            >
              Cancelar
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
                  Guardar Cambios
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
});