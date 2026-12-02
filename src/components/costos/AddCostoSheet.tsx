import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Beaker,
  Fuel,
  Users,
  Zap,
  Wheat,
  FileText,
  Wrench,
  TrendingUp,
  ArrowLeft,
  MoreHorizontal,
} from "lucide-react";
import InsumosForm from "./forms/InsumosForm";
import CombustibleForm from "./forms/CombustibleForm";
import ManoObraForm from "./forms/ManoObraForm";
import EnergiaForm from "./forms/EnergiaForm";
import CosechaForm from "./forms/CosechaForm";
import GastosAdminForm from "./forms/GastosAdminForm";
import MantenimientosForm from "./forms/MantenimientosForm";
import CostosOportunidadForm from "./forms/CostosOportunidadForm";
import OtrosForm from "./forms/OtrosForm";

interface Categoria {
  id: string;
  label: string;
  icon: any;
  color: string;
  disabled?: boolean;
}

const categorias: Categoria[] = [
  { id: "insumos", label: "Insumos (Agroquímicos)", icon: Beaker, color: "bg-[#baab92]/20 text-[#7d6c51] dark:bg-[#baab92]/15 dark:text-[#d5c8b2]" },
  { id: "combustible", label: "Combustible", icon: Fuel, color: "bg-[#c39e88]/20 text-[#8a5f46] dark:bg-[#c39e88]/15 dark:text-[#d8b7a3]" },
  { id: "mano-obra", label: "Mano de Obra", icon: Users, color: "bg-[#a37764]/20 text-[#7c5240] dark:bg-[#a37764]/15 dark:text-[#cca290]" },
  { id: "energia", label: "Energía Eléctrica", icon: Zap, color: "bg-[#c49a6c]/20 text-[#8b6338] dark:bg-[#c49a6c]/15 dark:text-[#dcb78c]" },
  { id: "cosecha", label: "Cosecha y Poscosecha", icon: Wheat, color: "bg-[#6b4c42]/15 text-[#6b4c42] dark:bg-[#a37764]/20 dark:text-[#d4b0a2]" },
  { id: "gastos-admin", label: "Gastos Administrativos", icon: FileText, color: "bg-[#a28777]/20 text-[#71584a] dark:bg-[#a28777]/15 dark:text-[#cbb5a8]" },
  { id: "mantenimientos", label: "Mantenimientos", icon: Wrench, color: "bg-[#8a655a]/20 text-[#6d4b41] dark:bg-[#8a655a]/20 dark:text-[#c5a297]" },
  { id: "costos-oportunidad", label: "Costos de Oportunidad", icon: TrendingUp, color: "bg-[#E4C7B8]/35 text-[#8a5d46] dark:bg-[#E4C7B8]/15 dark:text-[#e4c7b8]" },
  { id: "otros", label: "Otros", icon: MoreHorizontal, color: "bg-[#7c7168]/15 text-[#5e544c] dark:bg-[#7c7168]/25 dark:text-[#c2b8b0]" },
];


interface CostoRegistro {
  id: number;
  project_id: number;
  campaign_id: number;
  category: string;
  details?: any;
  total_amount: number;
  created_at: string;
  updated_at: string;
}

interface AddCostoSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (categoria: string, data: any) => void;
  editingCosto?: CostoRegistro | null;
  existingCosts?: CostoRegistro[];
}

export default function AddCostoSheet({ open, onOpenChange, onSave, editingCosto, existingCosts = [] }: AddCostoSheetProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [existingCostoForCategory, setExistingCostoForCategory] = useState<CostoRegistro | null>(null);

  // Actualizar el estado cuando editingCosto cambia
  useEffect(() => {
    if (editingCosto) {
      setSelectedCategory(editingCosto.category);
      setExistingCostoForCategory(editingCosto);
    } else {
      setSelectedCategory(null);
      setExistingCostoForCategory(null);
    }
  }, [editingCosto]);

  const handleClose = () => {
    setSelectedCategory(null);
    setExistingCostoForCategory(null);
    onOpenChange(false);
  };

  // Función para manejar la selección de categoría
  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);

    // Para categorías sin subtipos, buscar si ya existe un registro
    if (!hasSubtypes(categoryId)) {
      const existing = findExistingCosto(categoryId);
      setExistingCostoForCategory(existing);
    } else {
      setExistingCostoForCategory(null);
    }
  };

  const handleBack = () => {
    if (editingCosto) {
      handleClose();
    } else {
      setSelectedCategory(null);
      setExistingCostoForCategory(null);
    }
  };

  const handleSave = (data: any) => {
    console.log('AddCostoSheet handleSave called with data:', data, 'selectedCategory:', selectedCategory);
    if (selectedCategory) {
      // Si estamos editando un registro existente, incluir el ID para actualizarlo
      if (existingCostoForCategory) {
        console.log('Updating existing cost with ID:', existingCostoForCategory.id);
        onSave(selectedCategory, { ...data, existingId: existingCostoForCategory.id });
      } else {
        console.log('Creating new cost');
        onSave(selectedCategory, data);
      }
      handleClose();
    }
  };

  // Determinar si una categoría tiene subtipos internos
  const hasSubtypes = (category: string) => {
    return ['insumos', 'combustible', 'energia', 'gastos-admin'].includes(category);
  };

  // Buscar registro existente para una categoría
  const findExistingCosto = (category: string) => {
    return existingCosts.find(costo => costo.category === category) || null;
  };

  const getInitialData = () => {
    if (editingCosto?.details) return editingCosto.details;
    if (existingCostoForCategory?.details) return existingCostoForCategory.details;
    return undefined;
  };

  // Determinar qué categorías deben estar deshabilitadas
  const getDisabledCategories = () => {
    const disabledCategories = new Set<string>();

    existingCosts.forEach(cost => {
      const category = cost.category;

      // Para categorías con subtipos, solo deshabilitar si hay un modo rápido
      if (hasSubtypes(category)) {
        if (cost.details?.quickMode) {
          disabledCategories.add(category);
        }
      } else {
        // Para categorías sin subtipos, deshabilitar si existe cualquier entrada
        disabledCategories.add(category);
      }
    });

    return disabledCategories;
  };

  const renderForm = () => {
    const initialData = getInitialData();

    switch (selectedCategory) {
      case "insumos":
        return <InsumosForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "combustible":
        return <CombustibleForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "mano-obra":
        return <ManoObraForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "energia":
        return <EnergiaForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "cosecha":
        return <CosechaForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "gastos-admin":
        return <GastosAdminForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "mantenimientos":
        return <MantenimientosForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "costos-oportunidad":
        return <CostosOportunidadForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      case "otros":
        return <OtrosForm onSave={handleSave} onCancel={handleBack} initialData={initialData} existingCosts={existingCosts} />;
      default:
        return null;
    }
  };

  const selectedCat = categorias.find((c) => c.id === selectedCategory);

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="right" className="w-full sm:max-w-xl md:max-w-2xl overflow-hidden flex flex-col bg-background">
        <SheetHeader className="flex-shrink-0 pb-4 border-b border-stone-200/60 dark:border-border">
          {selectedCategory ? (
            <div className="flex items-center gap-3 pr-6">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBack}
                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2.5">
                {selectedCat && (
                  <div className={`p-2 rounded-xl ${selectedCat.color}`}>
                    <selectedCat.icon className="h-4 w-4" />
                  </div>
                )}
                <SheetTitle className="text-base md:text-lg font-bold tracking-tight text-primary dark:text-foreground">
                  {selectedCat?.label}
                </SheetTitle>
              </div>
            </div>
          ) : (
            <SheetTitle className="text-base md:text-lg font-bold tracking-tight text-primary dark:text-foreground">
              {editingCosto ? "Editar Costo Operativo" : "Nuevo Costo Operativo"}
            </SheetTitle>
          )}
        </SheetHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          {!selectedCategory ? (
            <div className="space-y-2.5 py-4">
              <p className="text-xs sm:text-sm text-muted-foreground mb-3">
                Selecciona la categoría de costo que deseas registrar:
              </p>
              {categorias.map((cat) => {
                const disabledCategories = getDisabledCategories();
                const isDisabled = disabledCategories.has(cat.id);

                return (
                  <button
                    key={cat.id}
                    onClick={() => !isDisabled && handleCategorySelect(cat.id)}
                    disabled={isDisabled}
                    className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl border transition-colors text-left ${
                      isDisabled
                        ? "border-stone-200/50 dark:border-border/50 bg-muted/40 dark:bg-muted/20 text-muted-foreground cursor-not-allowed opacity-60"
                        : "border-stone-200/70 dark:border-border bg-card hover:bg-muted/60 hover:border-primary/40 dark:hover:bg-muted/50 text-foreground shadow-2xs"
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl shrink-0 ${isDisabled ? "bg-muted text-muted-foreground" : cat.color}`}>
                      <cat.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={`text-sm font-semibold block ${isDisabled ? "text-muted-foreground" : "text-primary dark:text-foreground"}`}>
                        {cat.label}
                      </span>
                      {isDisabled && (
                        <span className="block text-xs text-muted-foreground mt-0.5">
                          Ya existe un registro para esta categoría
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-4">{renderForm()}</div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
