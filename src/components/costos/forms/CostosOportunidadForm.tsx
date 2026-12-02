import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CurrencyInput } from "@/components/ui/currency-input";
import { calcularTotalOportunidad, formatCurrency } from "@/lib/calculations";
import {
  costosOportunidadFormSchema,
  type CostosOportunidadFormData,
} from "@/lib/validationSchemas";

interface CostosOportunidadFormProps {
  onSave: (data: any) => void;
  onCancel: () => void;
  initialData?: any;
  existingCosts?: any[];
}

export default function CostosOportunidadForm({ onSave, onCancel, initialData }: CostosOportunidadFormProps) {
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CostosOportunidadFormData>({
    resolver: zodResolver(costosOportunidadFormSchema),
    defaultValues: {
      type: "Arrendamiento",
      cantidad: initialData?.cantidad || 0,
      precioUnidad: initialData?.precioUnidad || 0,
    },
  });

  const watchedCantidad = watch("cantidad");
  const watchedPrecio = watch("precioUnidad");
  const total = calcularTotalOportunidad(watchedCantidad || 0, watchedPrecio || 0);

  const onSubmit = (data: CostosOportunidadFormData) => {
    console.log('CostosOportunidadForm onSubmit called with data:', data);
    // Validate that all required fields are filled
    if (!data.cantidad || data.cantidad <= 0) {
      alert('Por favor ingresa una cantidad válida mayor a 0.');
      return;
    }
    if (!data.precioUnidad || data.precioUnidad <= 0) {
      alert('Por favor ingresa un precio por unidad válido mayor a 0.');
      return;
    }

    console.log('CostosOportunidadForm validation passed, calling onSave');
    onSave({
      category: "costos-oportunidad",
      details: {
        type: data.type,
        cantidad: data.cantidad,
        precioUnidad: data.precioUnidad,
        total,
      },
      total_amount: total,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card space-y-4">
        <h4 className="text-sm font-bold tracking-tight text-primary dark:text-foreground">
          Arrendamiento
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
              Cantidad
            </Label>
            <Controller
              name="cantidad"
              control={control}
              render={({ field }) => (
                <Input
                  type="number"
                  value={field.value || ""}
                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                />
              )}
            />
            {errors.cantidad && (
              <p className="text-xs text-destructive mt-1">
                {errors.cantidad.message}
              </p>
            )}
          </div>
          <div>
            <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
              Precio por unidad
            </Label>
            <Controller
              name="precioUnidad"
              control={control}
              render={({ field }) => (
                <CurrencyInput
                  value={field.value || ""}
                  onChange={field.onChange}
                  placeholder="0"
                />
              )}
            />
            {errors.precioUnidad && (
              <p className="text-xs text-destructive mt-1">
                {errors.precioUnidad.message}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
        <div className="flex justify-between items-center gap-2">
          <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
            Total Costos de Oportunidad:
          </span>
          <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
            {formatCurrency(total, true)}
          </span>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1 rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          className="flex-1 rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
          disabled={total <= 0}
        >
          Guardar
        </Button>
      </div>
    </form>
  );
}
