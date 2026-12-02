import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, ArrowLeft, FileText, Users, AlertTriangle } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
  calcularCostoStaff,
  formatCurrency,
} from "@/lib/calculations";

const tiposGastosAdmin = [
  {
    id: "gastos-generales",
    label: "Gastos Generales",
    icon: FileText,
    color: "bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400",
    description: "Contador, consultorias, telefonia, internet, etc"
  },
  {
    id: "staff-administrativo",
    label: "Staff Administrativo",
    icon: Users,
    color: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400",
    description: "Personal administrativo"
  },
];

const gastosGeneralesOptions = [
  { key: "contador", label: "Contador" },
  { key: "consultoria_tecnica", label: "Consultoría Técnica" },
  { key: "consultoria_juridica", label: "Consultoría Jurídica" },
  { key: "gastos_bancarios", label: "Gastos bancarios" },
  { key: "telefonia", label: "Telefonía" },
  { key: "energia_oficina", label: "Energía eléctrica (oficina)" },
  { key: "internet", label: "Internet" },
  { key: "software", label: "Software gestión" },
  { key: "materiales", label: "Materiales escritorio" },
  { key: "viajes_combustible", label: "Viajes (combustible)" },
  { key: "viajes_viaticos", label: "Viajes (viáticos)" },
  { key: "asociacion", label: "Asociación productores" },
  { key: "publicidad", label: "Publicidad" },
  { key: "seguros", label: "Seguros" },
  { key: "impuestos", label: "Impuestos" },
  { key: "otros", label: "Otros" },
];

const rolesAdmin = [
  "Gerente general",
  "Secretaria",
  "Otros",
];

interface GastoGeneralItem {
  id: string;
  tipo: string;
  monto: number;
}

interface StaffAdminItem {
  id: string;
  rol: string;
  remuneracion: number;
  cargasSociales: number;
  nroProfesionales: number;
}

interface GastosAdminFormProps {
  onSave: (data: any) => void;
  onCancel: () => void;
  initialData?: any;
  existingCosts?: any[];
}

export default function GastosAdminForm({ onSave, onCancel, initialData, existingCosts }: GastosAdminFormProps) {
  const hasDetailedRecords = existingCosts?.some(
    cost => cost.category === 'gastos-admin' && !cost.details?.quickMode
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
  const [selectedType, setSelectedType] = useState<typeof tiposGastosAdmin[0] | null>(() => {
    // If we have initialData and not quick mode, find the matching type
    if (initialData?.type && !initialData.quickMode) {
      return tiposGastosAdmin.find(t => t.label === initialData.type) || null;
    }
    return null;
  });

  // Estado para gastos generales
  const [gastosGeneralesItems, setGastosGeneralesItems] = useState<GastoGeneralItem[]>(() => {
    // Initialize with initialData if available
    if (initialData?.type === "Gastos Generales" && initialData?.data?.items) {
      return initialData.data.items.map((item: any, index: number) => ({
        id: item.id || `gasto_${index + 1}`,
        tipo: item.tipo || "",
        monto: item.monto || 0,
      }));
    }
    return [];
  });

  // Estado para staff administrativo
  const [staffItems, setStaffItems] = useState<StaffAdminItem[]>(() => {
    // Initialize with initialData if available
    if (initialData?.type === "Staff Administrativo" && initialData?.data?.staff) {
      return initialData.data.staff.map((item: any, index: number) => ({
        id: item.id || `staff_${index + 1}`,
        rol: item.rol || "",
        remuneracion: item.remuneracion || 0,
        cargasSociales: item.cargasSociales || 30,
        nroProfesionales: item.nroProfesionales || 1,
      }));
    }
    return [];
  });

  const handleTypeSelect = (tipo: typeof tiposGastosAdmin[0]) => {
    setSelectedType(tipo);
    setCurrentStep('form');

    // If we have initialData for this type, use it
    if (initialData?.type === tipo.label && initialData?.data) {
      const initialDataObj = initialData.data;
      if (tipo.id === "gastos-generales" && initialDataObj.items) {
        setGastosGeneralesItems(initialDataObj.items.map((item: any, index: number) => ({
          id: item.id || `gasto_${index + 1}`,
          tipo: item.tipo || "",
          monto: item.monto || 0,
        })));
        setStaffItems([]);
      } else if (tipo.id === "staff-administrativo" && initialDataObj.staff) {
        setStaffItems(initialDataObj.staff.map((item: any, index: number) => ({
          id: item.id || `staff_${index + 1}`,
          rol: item.rol || "",
          remuneracion: item.remuneracion || 0,
          cargasSociales: item.cargasSociales || 30,
          nroProfesionales: item.nroProfesionales || 1,
        })));
        setGastosGeneralesItems([]);
      }
      return;
    }

    // Check if there's existing data for this type
    const existingCost = existingCosts?.find(cost =>
      cost.category === 'gastos-admin' &&
      cost.details?.type === tipo.label
    );

    if (existingCost && existingCost.details?.data) {
      // Load existing data
      const existingData = existingCost.details.data;

      if (tipo.id === "gastos-generales" && existingData.items) {
        setGastosGeneralesItems(existingData.items.map((item: any, index: number) => ({
          id: item.id || `gasto_${index + 1}`,
          tipo: item.tipo || "",
          monto: item.monto || 0,
        })));
        setStaffItems([]);
      } else if (tipo.id === "staff-administrativo" && existingData.staff) {
        setStaffItems(existingData.staff.map((item: any, index: number) => ({
          id: item.id || `staff_${index + 1}`,
          rol: item.rol || "",
          remuneracion: item.remuneracion || 0,
          cargasSociales: item.cargasSociales || 30,
          nroProfesionales: item.nroProfesionales || 1,
        })));
        setGastosGeneralesItems([]);
      }
    } else {
      // Initialize with one empty item based on selected type
      if (tipo.id === "gastos-generales") {
        setGastosGeneralesItems([{
          id: `gasto_1`,
          tipo: "",
          monto: 0,
        }]);
        setStaffItems([]);
      } else if (tipo.id === "staff-administrativo") {
        setStaffItems([{
          id: `staff_1`,
          rol: "",
          remuneracion: 0,
          cargasSociales: 30,
          nroProfesionales: 1,
        }]);
        setGastosGeneralesItems([]);
      }
    }
  };

  const handleBack = () => {
    setCurrentStep('selection');
    setSelectedType(null);
    setGastosGeneralesItems([]);
    setStaffItems([]);
  };

  // Funciones para gastos generales
  const addGastoGeneral = () => {
    const nextId = gastosGeneralesItems.length + 1;
    const newItem: GastoGeneralItem = {
      id: `gasto_${nextId}`,
      tipo: "",
      monto: 0,
    };
    setGastosGeneralesItems([...gastosGeneralesItems, newItem]);
  };

  const removeGastoGeneral = (id: string) => {
    setGastosGeneralesItems(gastosGeneralesItems.filter(item => item.id !== id));
  };

  const updateGastoGeneral = (id: string, updates: Partial<GastoGeneralItem>) => {
    setGastosGeneralesItems(gastosGeneralesItems.map(item =>
      item.id === id ? { ...item, ...updates } : item
    ));
  };

  // Funciones para staff administrativo
  const addStaffItem = () => {
    const nextId = staffItems.length + 1;
    const newItem: StaffAdminItem = {
      id: `staff_${nextId}`,
      rol: "",
      remuneracion: 0,
      cargasSociales: 0,
      nroProfesionales: 1,
    };
    setStaffItems([...staffItems, newItem]);
  };

  const removeStaffItem = (id: string) => {
    setStaffItems(staffItems.filter(item => item.id !== id));
  };

  const updateStaffItem = (id: string, updates: Partial<StaffAdminItem>) => {
    setStaffItems(staffItems.map(item =>
      item.id === id ? { ...item, ...updates } : item
    ));
  };

  // Calcular totales
  const totalGastosGenerales = gastosGeneralesItems.reduce((sum, item) => sum + item.monto, 0);
  const totalStaff = staffItems.reduce((sum, item) =>
    sum + calcularCostoStaff(item.remuneracion, item.cargasSociales, item.nroProfesionales), 0
  );

  const hasHistoricalRoles = staffItems.some(
    (item) => item.rol === "Consultoría Técnica" || item.rol === "Consultoría Jurídica"
  );

  // Obtener roles disponibles (excluyendo los ya seleccionados, excepto "Otros")
  const getAvailableRoles = () => {
    const selectedRoles = staffItems.map(item => item.rol).filter(rol => rol.trim() !== '');
    const rolesToFilter = selectedRoles.filter(role => role !== "Otros");
    return rolesAdmin.filter(role => role === "Otros" || !rolesToFilter.includes(role));
  };

  // Obtener tipos de gastos disponibles (excluyendo los ya seleccionados)
  const getAvailableGastoTypes = () => {
    const selectedTypes = gastosGeneralesItems.map(item => item.tipo).filter(tipo => tipo.trim() !== '');
    return gastosGeneralesOptions.filter(option => !selectedTypes.includes(option.key));
  };

  // Handle save for quick mode
  const handleQuickSave = () => {
    // Validate at least total > 0
    if (quickTotal <= 0) {
      alert('Por favor ingresa un total mayor a 0.');
      return;
    }

    const costData = {
      category: "gastos-admin",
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
    if (!selectedType) return;

    // Check if this type already exists to determine if we need to update
    const existingCost = existingCosts?.find(cost =>
      cost.category === 'gastos-admin' &&
      cost.details?.type === selectedType.label
    );

    if (selectedType.id === "gastos-generales") {
      if (gastosGeneralesItems.length === 0) return;

      // Validate gastos generales items
      for (const item of gastosGeneralesItems) {
        if (!item.tipo || item.tipo.trim() === '') {
          alert('Por favor selecciona un tipo de gasto para todos los items.');
          return;
        }
        if (!item.monto || item.monto <= 0) {
          alert('Por favor ingresa un monto válido mayor a 0 para todos los items.');
          return;
        }
      }

      const costData = {
        category: "gastos-admin",
        details: {
          type: selectedType.label,
          data: {
            items: gastosGeneralesItems,
          },
          breakdown: {
            total_items: gastosGeneralesItems.length,
            total_amount: totalGastosGenerales,
          }
        },
        total_amount: totalGastosGenerales,
        existingId: existingCost?.id, // Include existing ID if updating
      };
      onSave(costData);
    } else if (selectedType.id === "staff-administrativo") {
      if (staffItems.length === 0) return;

      // Validate staff items
      for (const item of staffItems) {
        if (!item.rol || item.rol.trim() === '') {
          alert('Por favor selecciona un rol para todos los miembros del staff.');
          return;
        }
        if (item.rol === 'Otros') {
          alert('Por favor especifica el nombre del rol personalizado.');
          return;
        }
        if (!item.remuneracion || item.remuneracion <= 0) {
          alert('Por favor ingresa una remuneración válida mayor a 0.');
          return;
        }
        if (!item.cargasSociales || item.cargasSociales <= 0) {
          alert('Por favor ingresa cargas sociales válidas mayor a 0.');
          return;
        }
        if (!item.nroProfesionales || item.nroProfesionales <= 0) {
          alert('Por favor ingresa un número válido de profesionales mayor a 0.');
          return;
        }
      }

      const costData = {
        category: "gastos-admin",
        details: {
          type: selectedType.label,
          data: {
            staff: staffItems,
          },
          breakdown: {
            total_staff: staffItems.length,
            total_amount: totalStaff,
          }
        },
        total_amount: totalStaff,
        existingId: existingCost?.id, // Include existing ID if updating
      };
      onSave(costData);
    }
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
            Carga Rápida de Gastos Administrativos
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Ingresa el total de costos administrativos en el año
          </p>
        </div>

        {/* Quick form */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card">
            <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
              Total costo de gastos administrativos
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
              Tipos de gastos administrativos de referencia
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {tiposGastosAdmin.map((tipo) => {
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
            <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
              Total Gastos Administrativos:
            </span>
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
            Seleccionar Tipo de Gasto Administrativo
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Elige el tipo de gasto administrativo que deseas registrar
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {tiposGastosAdmin.map((tipo) => {
            const IconComponent = tipo.icon;
            const isAlreadyRegistered = existingCosts?.some(
              cost => cost.category === 'gastos-admin' && cost.details?.type === tipo.label
            );
            return (
              <button
                key={tipo.id}
                onClick={() => handleTypeSelect(tipo)}
                disabled={isAlreadyRegistered}
                className={`flex flex-col items-center gap-3 p-5 rounded-xl border text-center transition-colors ${isAlreadyRegistered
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

      {/* Form content based on selected type */}
      {selectedType.id === "gastos-generales" ? (
        <div className="space-y-3.5">
          {gastosGeneralesItems.map((item) => (
            <div key={item.id} className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 space-y-3">
                  {/* Tipo de gasto */}
                  <div>
                    <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                      Tipo de Gasto
                    </Label>
                    <Select
                      value={item.tipo}
                      onValueChange={(value) => updateGastoGeneral(item.id, { tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar tipo de gasto..." />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableGastoTypes().map((option) => (
                          <SelectItem key={option.key} value={option.key}>
                            {option.label}
                          </SelectItem>
                        ))}
                        {/* Si ya tiene un tipo seleccionado, mostrarlo aunque esté duplicado */}
                        {item.tipo && !getAvailableGastoTypes().find(opt => opt.key === item.tipo) && (
                          <SelectItem value={item.tipo}>
                            {gastosGeneralesOptions.find(opt => opt.key === item.tipo)?.label || item.tipo}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Monto */}
                  <div>
                    <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                      Monto Anual
                    </Label>
                    <CurrencyInput
                      value={item.monto || ""}
                      onChange={(value) => updateGastoGeneral(item.id, { monto: value })}
                      placeholder="0"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                  onClick={() => removeGastoGeneral(item.id)}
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
            onClick={addGastoGeneral}
          >
            <Plus className="h-4 w-4 mr-2" />
            Agregar Gasto General
          </Button>

          {/* Total display */}
          {totalGastosGenerales > 0 && (
            <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
              <div className="flex justify-between items-center gap-2">
                <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
                  Total Gastos Generales:
                </span>
                <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
                  {formatCurrency(totalGastosGenerales, true)}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {hasHistoricalRoles && (
            <div className="p-4 border border-amber-500/30 bg-amber-500/10 rounded-xl text-amber-700 dark:text-amber-300 text-xs sm:text-sm flex gap-3 items-start">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block mb-1">Cambio de Categoría Detectado</span>
                Las opciones de Consultoría Técnica y Jurídica ahora se registran en "Gastos Generales".
                Recomendamos eliminar este ítem de Staff y registrar su monto anual consolidado directamente en Gastos Generales para mantener tus datos organizados.
              </div>
            </div>
          )}
          {staffItems.map((item) => (
            <div key={item.id} className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-card space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 space-y-3">
                  {/* Rol */}
                  <div>
                    <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                      Rol/Puesto
                    </Label>
                    <Select
                      value={rolesAdmin.includes(item.rol) ? item.rol : (item.rol ? "Otros" : "")}
                      onValueChange={(value) => updateStaffItem(item.id, { rol: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar rol..." />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableRoles().map((role) => (
                          <SelectItem key={role} value={role}>
                            {role}
                          </SelectItem>
                        ))}
                        {/* Si ya tiene un rol seleccionado (y no es 'Otros'), mostrarlo aunque esté duplicado */}
                        {item.rol && item.rol !== "Otros" && !getAvailableRoles().includes(item.rol) && (
                          <SelectItem value={item.rol}>
                            {item.rol}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Rol personalizado si se selecciona 'Otros' */}
                  {(item.rol ? (!rolesAdmin.includes(item.rol) || item.rol === "Otros") : false) && (
                    <div className="mt-2">
                      <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                        Especifique el rol/puesto
                      </Label>
                      <Input
                        value={item.rol === "Otros" ? "" : item.rol}
                        onChange={(e) => updateStaffItem(item.id, { rol: e.target.value || "Otros" })}
                        placeholder="Ej. Asesor Técnico, Auditor..."
                      />
                    </div>
                  )}

                  {/* Remuneración and Cargas Sociales */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                        Remuneración Anual
                      </Label>
                      <CurrencyInput
                        value={item.remuneracion || ""}
                        onChange={(value) => updateStaffItem(item.id, { remuneracion: value })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                        Cargas Sociales (%)
                      </Label>
                      <Input
                        type="number"
                        value={item.cargasSociales || ""}
                        onChange={(e) => updateStaffItem(item.id, { cargasSociales: parseFloat(e.target.value) || 0 })}
                        placeholder="30"
                      />
                    </div>
                  </div>

                  {/* Número de profesionales */}
                  <div>
                    <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                      Número de Profesionales
                    </Label>
                    <Input
                      type="number"
                      value={item.nroProfesionales || ""}
                      onChange={(e) => updateStaffItem(item.id, { nroProfesionales: parseInt(e.target.value) || 1 })}
                      placeholder="1"
                      min="1"
                    />
                  </div>

                  {/* Cost calculation display */}
                  <div className="flex justify-end pt-2.5 border-t border-stone-200/70 dark:border-border">
                    <span className="text-sm font-bold text-primary dark:text-foreground tabular-nums">
                      Costo Anual: {formatCurrency(calcularCostoStaff(
                        item.remuneracion,
                        item.cargasSociales,
                        item.nroProfesionales
                      ), true)}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                  onClick={() => removeStaffItem(item.id)}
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
            onClick={addStaffItem}
          >
            <Plus className="h-4 w-4 mr-2" />
            Agregar Staff
          </Button>

          {/* Total display */}
          {totalStaff > 0 && (
            <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
              <div className="flex justify-between items-center gap-2">
                <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
                  Total Staff Administrativo:
                </span>
                <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
                  {formatCurrency(totalStaff, true)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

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
          disabled={
            (selectedType.id === "gastos-generales" && gastosGeneralesItems.length === 0) ||
            (selectedType.id === "staff-administrativo" && staffItems.length === 0)
          }
        >
          Guardar
        </Button>
      </div>
    </div>
  );
}
