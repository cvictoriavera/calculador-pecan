import { useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
  calcularTotalMantenimientos,
  formatCurrency,
} from "@/lib/calculations";
import {
  mantenimientosFormSchema,
  type MantenimientosFormData,
} from "@/lib/validationSchemas";

interface MantenimientosFormProps {
  onSave: (data: any) => void;
  onCancel: () => void;
  initialData?: any;
  existingCosts?: any[];
}

export default function MantenimientosForm({ onSave, onCancel, initialData }: MantenimientosFormProps) {
  const [nextId, setNextId] = useState(1);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<MantenimientosFormData>({
    resolver: zodResolver(mantenimientosFormSchema),
    defaultValues: {
      type: "mantenimientos",
      items: initialData?.items || [{
        id: "item_1",
        nombreHerramienta: "",
        precioReparacion: 0,
      }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchedItems = watch("items");
  const totalGeneral = calcularTotalMantenimientos(watchedItems || []);

  const onSubmit = (data: MantenimientosFormData) => {
    console.log('MantenimientosForm onSubmit called with data:', data);

    // Validate that all required fields are filled
    for (const item of data.items) {
      if (!item.nombreHerramienta || item.nombreHerramienta.trim() === '') {
        alert('Por favor ingresa el nombre de la herramienta para todos los items.');
        return;
      }
      if (!item.precioReparacion || item.precioReparacion <= 0) {
        alert('Por favor ingresa un precio de reparación válido mayor a 0 para todos los items.');
        return;
      }
    }

    console.log('MantenimientosForm validation passed, calling onSave');

    // Use the calculated total instead of the form data total
    const calculatedTotal = calcularTotalMantenimientos(data.items);

    onSave({
      category: "mantenimientos",
      details: {
        type: "Mantenimientos",
        items: data.items,
        total: calculatedTotal,
      },
      total_amount: calculatedTotal,
    });
  };

  const addItem = () => {
    const newId = `item_${nextId}`;
    append({
      id: newId,
      nombreHerramienta: "",
      precioReparacion: 0,
    });
    setNextId(prev => prev + 1);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit(onSubmit)(e);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <p className="text-xs sm:text-sm text-muted-foreground">
        Registra las herramientas reparadas y su costo de reparación.
      </p>

      {fields.map((field, index) => (
        <div
          key={field.id}
          className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card space-y-3"
        >
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1 space-y-3">
              <div>
                <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                  Nombre de la herramienta
                </Label>
                <Input
                  {...register(`items.${index}.nombreHerramienta`)}
                  placeholder="Ej: Podadora eléctrica"
                />
                {errors.items?.[index]?.nombreHerramienta && (
                  <p className="text-xs text-destructive mt-1">
                    {errors.items[index]?.nombreHerramienta?.message}
                  </p>
                )}
              </div>
              <div>
                <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                  Precio reparación
                </Label>
                <Controller
                  name={`items.${index}.precioReparacion`}
                  control={control}
                  render={({ field }) => (
                    <CurrencyInput
                      value={field.value || ""}
                      onChange={field.onChange}
                      placeholder="0"
                    />
                  )}
                />
                {errors.items?.[index]?.precioReparacion && (
                  <p className="text-xs text-destructive mt-1">
                    {errors.items[index]?.precioReparacion?.message}
                  </p>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={() => remove(index)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        className="w-full rounded-xl border-dashed border-stone-300 dark:border-border bg-transparent hover:bg-muted/60 text-primary dark:text-foreground text-sm"
        onClick={addItem}
      >
        <Plus className="h-4 w-4 mr-2" />
        Agregar Herramienta
      </Button>

      {fields.length > 0 && (
        <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
          <div className="flex justify-between items-center gap-2">
            <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
              Total Mantenimientos:
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
              {formatCurrency(totalGeneral, true)}
            </span>
          </div>
        </div>
      )}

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
          disabled={fields.length === 0}
        >
          Guardar
        </Button>
      </div>
    </form>
  );
}
