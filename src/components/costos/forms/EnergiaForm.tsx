import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Switch } from "@/components/ui/switch";
import { formatCurrency } from "@/lib/calculations";
import { Zap, ArrowLeft } from "lucide-react";

const tiposEnergia = [
  {
    id: "Instalaciones",
    label: "Instalaciones",
    icon: Zap,
    color: "bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400",
    description: "Energía para instalaciones generales"
  },
  {
    id: "Riego",
    label: "Riego",
    icon: Zap,
    color: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400",
    description: "Energía para sistemas de riego"
  },
];

interface EnergiaFormProps {
  onSave: (data: any) => void;
  onCancel: () => void;
  initialData?: any;
  existingCosts?: any[];
}

export default function EnergiaForm({ onSave, onCancel, initialData, existingCosts }: EnergiaFormProps) {
  const hasDetailedRecords = existingCosts?.some(
    cost => cost.category === 'energia' && !cost.details?.quickMode
  );

  const [isQuickMode, setIsQuickMode] = useState<boolean>(() => {
    // For new loads, start with quick mode (true) if no detailed records exist
    // For editing, use the mode from initialData (true if quick, false if detailed)
    if (initialData) {
      return initialData.quickMode || false;
    }
    return !hasDetailedRecords;
  });
  const [quickTotal, setQuickTotal] = useState<number>(() => {
    // Initialize with initialData total if available
    if (initialData?.total) {
      return initialData.total;
    }
    return 0;
  });
  const [currentStep, setCurrentStep] = useState<'selection' | 'form'>(() => {
    // If we have initialData and not quick mode, start directly in form mode
    return (initialData && !initialData.quickMode) ? 'form' : 'selection';
  });
  const [selectedType, setSelectedType] = useState<typeof tiposEnergia[0] | null>(() => {
    // If we have initialData and not quick mode, find the matching type
    if (initialData?.type && !initialData.quickMode) {
      return tiposEnergia.find(t => t.label === initialData.type) || null;
    }
    return null;
  });
  const [subtotalAnual, setSubtotalAnual] = useState(() => {
    // Initialize with initialData if available
    return initialData?.data?.subtotalAnual || 0;
  });

  const handleTypeSelect = (tipo: typeof tiposEnergia[0]) => {
    setSelectedType(tipo);
    setCurrentStep('form');

    // If we have initialData for this type, use it
    if (initialData?.type === tipo.label && initialData?.data) {
      setSubtotalAnual(initialData.data.subtotalAnual || 0);
      return;
    }

    // Check if there's existing data for this type
    const existingCost = existingCosts?.find(cost =>
      cost.category === 'energia' &&
      cost.details?.type === tipo.label
    );

    if (existingCost && existingCost.details?.data) {
      // Load existing data
      setSubtotalAnual(existingCost.details.data.subtotalAnual || 0);
    } else {
      // Reset to default
      setSubtotalAnual(0);
    }
  };

  const handleBack = () => {
    setCurrentStep('selection');
    setSelectedType(null);
    setSubtotalAnual(0);
  };

  // Handle save for quick mode
  const handleQuickSave = () => {
    // Validate at least total > 0
    if (quickTotal <= 0) {
      alert('Por favor ingresa un total mayor a 0.');
      return;
    }

    const costData = {
      category: "energia",
      details: {
        quickMode: true,
        total: quickTotal,
      },
      total_amount: quickTotal,
      existingId: initialData?.existingId,
    };

    onSave(costData);
  };

  const handleSave = () => {
    if (!selectedType) {
      alert('Por favor selecciona un tipo de energía.');
      return;
    }
    if (subtotalAnual <= 0) {
      alert('Por favor ingresa un subtotal anual válido mayor a 0.');
      return;
    }

    // Check if this type already exists to determine if we need to update
    const existingCost = existingCosts?.find(cost =>
      cost.category === 'energia' &&
      cost.details?.type === selectedType.label
    );

    const costData = {
      category: "energia",
      details: {
        type: selectedType.label,
        data: {
          subtotalAnual: subtotalAnual,
        }
      },
      total_amount: subtotalAnual,
      existingId: existingCost?.id, // Include existing ID if updating
    };

    onSave(costData);
  };

  if (isQuickMode) {
    return (
      <div className="space-y-5">
        {/* Mode switch - only show for new entries if no detailed records exist */}
        {!initialData && !hasDetailedRecords && (
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-stone-200/70 dark:border-border bg-card">
            <div>
              <Label className="text-sm font-semibold text-primary dark:text-foreground">Modo de Carga</Label>
              <p className="text-xs text-muted-foreground">Activa para carga rápida</p>
            </div>
            <Switch
              checked={isQuickMode}
              onCheckedChange={setIsQuickMode}
            />
          </div>
        )}

        <div className="text-center">
          <h3 className="text-base font-bold tracking-tight text-primary dark:text-foreground mb-1">
            Carga Rápida de Energía
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Ingresa el total de costos de energía en el año
          </p>
        </div>

        {/* Quick form */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card">
            <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
              Total costo de energía
            </Label>
            <CurrencyInput
              value={quickTotal || ""}
              onChange={setQuickTotal}
              placeholder="0"
            />
          </div>

          {/* Reference list */}
          <div>
            <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-2 block">
              Tipos de energía de referencia
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {tiposEnergia.map((tipo) => {
                const IconComponent = tipo.icon;
                return (
                  <div key={tipo.id} className="flex items-center gap-3 p-3 rounded-xl border border-stone-200/70 dark:border-border bg-card">
                    <div className={`p-2 rounded-xl ${tipo.color} flex-shrink-0`}>
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-sm text-primary dark:text-foreground block">{tipo.label}</span>
                      <p className="text-xs text-muted-foreground">{tipo.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Total */}
        <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
          <div className="flex justify-between items-center gap-2">
            <span className="text-sm font-semibold text-primary dark:text-muted-foreground">Total Energía:</span>
            <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
              {formatCurrency(quickTotal, true)}
            </span>
          </div>
        </div>

        {/* Buttons */}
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
            onClick={() => handleQuickSave()}
            className="flex-1 rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
            disabled={quickTotal === 0}
          >
            Guardar
          </Button>
        </div>
      </div>
    );
  }

  if (currentStep === 'selection') {
    return (
      <div className="space-y-5">
        {/* Mode switch - only show for new entries if no detailed records exist */}
        {!initialData && !hasDetailedRecords && (
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-stone-200/70 dark:border-border bg-card">
            <div>
              <Label className="text-sm font-semibold text-primary dark:text-foreground">Modo de Carga</Label>
              <p className="text-xs text-muted-foreground">Activa para carga rápida</p>
            </div>
            <Switch
              checked={isQuickMode}
              onCheckedChange={setIsQuickMode}
            />
          </div>
        )}

        <div className="text-center">
          <h3 className="text-base font-bold tracking-tight text-primary dark:text-foreground mb-1">
            Seleccionar Tipo de Energía
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Elige el tipo de energía que deseas registrar
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {tiposEnergia.map((tipo) => {
            const IconComponent = tipo.icon;
            const isAlreadyRegistered = existingCosts?.some(
              cost => cost.category === 'energia' && cost.details?.type === tipo.label
            );
            return (
              <button
                key={tipo.id}
                onClick={() => handleTypeSelect(tipo)}
                disabled={isAlreadyRegistered}
                className={`flex flex-col items-center gap-3 p-5 rounded-xl border text-center transition-colors ${
                  isAlreadyRegistered
                    ? "border-stone-200/50 dark:border-border/50 bg-muted/40 dark:bg-muted/20 text-muted-foreground cursor-not-allowed opacity-60"
                    : "border-stone-200/70 dark:border-border bg-card hover:bg-muted/60 hover:border-primary/40 dark:hover:bg-muted/50 text-foreground shadow-2xs"
                }`}
              >
                <div className={`p-3 rounded-xl ${isAlreadyRegistered ? "bg-muted text-muted-foreground" : tipo.color}`}>
                  <IconComponent className="h-5 w-5" />
                </div>
                <div className="flex flex-col items-center">
                  <span className="font-semibold text-sm text-primary dark:text-foreground">{tipo.label}</span>
                  <p className="text-xs text-muted-foreground mt-1">{tipo.description}</p>
                  {isAlreadyRegistered && (
                    <span className="text-[11px] text-muted-foreground mt-2 bg-muted px-2 py-0.5 rounded-full border border-stone-200/70 dark:border-border font-medium">
                      Ya registrado
                    </span>
                  )}
                </div>
              </button>
            );
          })}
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
        </div>
      </div>
    );
  }

  if (!selectedType) return null;

  const IconComponent = selectedType.icon;

  return (
    <div className="space-y-5">
      {/* Mode switch - only show for new entries if no detailed records exist */}
      {!initialData && !hasDetailedRecords && (
        <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-stone-200/70 dark:border-border bg-card">
          <div>
            <Label className="text-sm font-semibold text-primary dark:text-foreground">Modo de Carga</Label>
            <p className="text-xs text-muted-foreground">Activa para carga rápida</p>
          </div>
          <Switch
            checked={isQuickMode}
            onCheckedChange={setIsQuickMode}
          />
        </div>
      )}

      {/* Header with back button */}
      <div className="flex items-center gap-2.5">
        {!initialData && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${selectedType.color}`}>
            <IconComponent className="h-4 w-4" />
          </div>
          <h3 className="text-base font-bold tracking-tight text-primary dark:text-foreground">
            {selectedType.label}
          </h3>
        </div>
      </div>

      {/* Form */}
      <div className="space-y-4">
        <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card">
          <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
            Subtotal Anual
          </Label>
          <CurrencyInput
            value={subtotalAnual || ""}
            onChange={setSubtotalAnual}
            placeholder="0"
          />
        </div>

        {/* Total display */}
        {subtotalAnual > 0 && (
          <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
            <div className="flex justify-between items-center gap-2">
              <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
                Total {selectedType.label}:
              </span>
              <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
                {formatCurrency(subtotalAnual, true)}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        {initialData ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="flex-1 rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
          >
            Cancelar
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="flex-1 rounded-xl border-stone-200 dark:border-border bg-card hover:bg-muted text-primary dark:text-foreground"
          >
            Atrás
          </Button>
        )}
        <Button
          onClick={handleSave}
          className="flex-1 rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
          disabled={subtotalAnual <= 0}
        >
          Guardar
        </Button>
      </div>
    </div>
  );
}
