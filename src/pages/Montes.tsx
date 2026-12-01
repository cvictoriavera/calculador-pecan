import { useState } from "react";
import { isTrialMode } from '@/lib/trialMode';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Calendar, Pencil, MoreVertical, Trash2 } from "lucide-react";
import { InfoCard } from "@/components/InfoCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useApp } from "@/contexts/AppContext";
import type { Monte } from "@/contexts/AppContext";
import { AddMonteDialog } from "@/components/AddMonteDialog";
import { EditMonteDialog } from "@/components/EditMonteDialog";
import { toast } from "sonner";

const Montes = () => {
  const { montes, currentCampaign, deleteMonte, montesLoading, isChangingProject } = useApp();

  const maxMontes = 3;
  const currentMontes = montes.length;
  const isDisabled = isTrialMode() && currentMontes >= maxMontes;
  const [editingMonte, setEditingMonte] = useState<Monte | null>(null);
  const [deletingMonte, setDeletingMonte] = useState<Monte | null>(null);

  // Show loading spinner while data is being fetched
  if (montesLoading || isChangingProject) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando datos del proyecto...</p>
        </div>
      </div>
    );
  }
  
  // Filter montes based on selected campaign and sort by planting year (oldest first)
  const filteredMontes = montes
    .filter((monte) => monte.añoPlantacion <= currentCampaign)
    .sort((a, b) => a.añoPlantacion - b.añoPlantacion);

  const montesWithAge = filteredMontes.map((monte) => ({
    ...monte,
    edad: currentCampaign - monte.añoPlantacion,
  }));

  const handleDeleteMonte = async () => {
    if (!deletingMonte) return;

    try {
      await deleteMonte(deletingMonte.id);
      toast.success("Monte eliminado exitosamente");
      setDeletingMonte(null);
    } catch (error) {
      console.error('Error deleting monte:', error);
      toast.error("Error al eliminar el monte");
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg md:text-2xl font-bold tracking-tight text-primary m-0">Mis Montes</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Gestión de lotes de producción</p>
        </div>
        <div className="flex items-center gap-2">
          <AddMonteDialog disabled={isDisabled} />
          {isTrialMode() && (
            <span className="text-xs sm:text-sm text-muted-foreground">
              ({currentMontes}/{maxMontes})
            </span>
          )}
        </div>
      </div>

      {/* Educational Card */}
      <InfoCard
        storageKey="hide_info_montes"
        title='¿Qué consideramos un "Monte" o un "Lote"?'
      >
        Definimos como un <strong>Monte individual</strong> a un sector de tierra con una densidad especifica y donde los árboles tienen el mismo año de plantación.
      </InfoCard>

      {/* Summary Cards */}
      {montesWithAge.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5 flex flex-col justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Total Montes</p>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                {montesWithAge.length}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">lotes</span>
            </div>
          </Card>

          <Card className="p-5 flex flex-col justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Superficie Total</p>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                {montesWithAge.reduce((acc, m) => acc + m.hectareas, 0).toFixed(1)}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">ha</span>
            </div>
          </Card>

          <Card className="p-5 flex flex-col justify-between gap-2">
            <p className="text-sm md:text-base font-semibold text-primary">Edad Promedio</p>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary dark:text-foreground tracking-tight">
                {Math.round(montesWithAge.reduce((acc, m) => acc + m.edad, 0) / montesWithAge.length)}
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">años</span>
            </div>
          </Card>
        </div>
      )}

      {/* Montes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {montesWithAge.map((monte) => (
          <Card
            key={monte.id}
            className="hover:shadow-lg transition-all relative"
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8 text-muted-foreground hover:text-foreground"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditingMonte(monte)}>
                  <Pencil className="h-4 w-4 mr-2" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setDeletingMonte(monte)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <CardHeader>
              <div className="flex justify-between items-start pr-8">
                <CardTitle>{monte.nombre}</CardTitle>
                {monte.edad < 7 ? (
                  <Badge variant="secondary" className="bg-warning text-warning-foreground">
                    En Crecimiento
                  </Badge>
                ) : (
                  <Badge className="bg-accent text-accent-foreground">Producción</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground font-medium">{monte.hectareas} hectáreas</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">
                  Plantación: {monte.añoPlantacion} ({monte.edad} años)
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State (hidden when there's data) */}
      {montesWithAge.length === 0 && (
        <Card className="border-border/50 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {montes.length === 0 
                ? "Aún no has registrado montes"
                : `No hay montes en la Campaña ${currentCampaign}`
              }
            </h3>
            <p className="text-muted-foreground mb-6 text-center max-w-md">
              {montes.length === 0
                ? "Comienza agregando tu primer lote de producción para comenzar a gestionar tus campañas"
                : "Los montes se filtran según el año de la campaña seleccionada. Cambia la campaña o agrega nuevos montes."
              }
            </p>
            <AddMonteDialog />
          </CardContent>
        </Card>
      )}

      {/* Edit Monte Dialog */}
      {editingMonte && (
        <EditMonteDialog
          monte={editingMonte}
          open={!!editingMonte}
          onOpenChange={(open) => !open && setEditingMonte(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingMonte} onOpenChange={(open) => !open && setDeletingMonte(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar monte?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente el monte "{deletingMonte?.nombre}" y todos sus datos asociados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMonte} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Montes;
