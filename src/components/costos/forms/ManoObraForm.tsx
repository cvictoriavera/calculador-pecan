import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/calculations";

interface StaffMember {
  id: string;
  role: string;
  salary_base: number;
  social_tax_pct: number;
  people_count: number;
  apply_aguinaldo: number;
}

interface ManoObraFormProps {
  onSave: (data: any) => void;
  onCancel: () => void;
  initialData?: any;
  existingCosts?: any[];
}

// Opciones disponibles de roles
const availableRoles = [
  "Ing. Agrónomo",
  "Encargado",
  "Peón rural",
  "Tractorista"
];

export default function ManoObraForm({ onSave, onCancel, initialData }: ManoObraFormProps) {
  const [isQuickMode, setIsQuickMode] = useState<boolean>(() => {
    // For new loads, start with quick mode (true)
    // For editing, use the mode from initialData (true if quick, false if detailed)
    if (initialData) {
      return initialData.quickMode || false;
    }
    return true;
  });
  const [quickTotal, setQuickTotal] = useState<number>(() => {
    // Initialize with initialData total if available
    if (initialData?.total) {
      return initialData.total;
    }
    return 0;
  });
  const [staffList, setStaffList] = useState<StaffMember[]>(() => {
    // Initialize with initialData if available
    if (initialData?.data?.staff_list && Array.isArray(initialData.data.staff_list)) {
      return initialData.data.staff_list.map((member: any, index: number) => ({
        id: member.id || `staff_${index + 1}`,
        role: member.role || "",
        salary_base: member.salary_base || 0,
        social_tax_pct: member.social_tax_pct || 30,
        people_count: member.people_count || 1,
        apply_aguinaldo: member.apply_aguinaldo || 0,
      }));
    }
    return [
      {
        id: "staff_1",
        role: "",
        salary_base: 0,
        social_tax_pct: 30,
        people_count: 1,
        apply_aguinaldo: 0,
      }
    ];
  });

  const [nextId, setNextId] = useState(() => {
    // Set nextId based on initialData or default
    if (initialData?.data?.staff_list && Array.isArray(initialData.data.staff_list)) {
      const maxId = Math.max(...initialData.data.staff_list.map((s: any) => parseInt((s.id || 'staff_1').split('_')[1])));
      return maxId + 1;
    }
    return 2;
  });

  const [globals, setGlobals] = useState(() => {
    // Initialize with initialData if available
    if (initialData?.data?.globals) {
      return {
        overtime_monthly_est: initialData.data.globals.overtime_monthly_est || 0,
        personnel_expenses_yearly: initialData.data.globals.personnel_expenses_yearly || 0,
      };
    }
    return {
      overtime_monthly_est: 0,
      personnel_expenses_yearly: 0,
    };
  });

  // Funciones para manejar personal
  const addStaffMember = () => {
    const newMember: StaffMember = {
      id: `staff_${nextId}`,
      role: "",
      salary_base: 0,
      social_tax_pct: 30,
      people_count: 1,
      apply_aguinaldo: 0,
    };
    setStaffList(prev => [...prev, newMember]);
    setNextId(prev => prev + 1);
  };

  const removeStaffMember = (id: string) => {
    setStaffList(staffList.filter(member => member.id !== id));
  };

  const updateStaffMember = (id: string, updates: Partial<StaffMember>) => {
    setStaffList(staffList.map(member =>
      member.id === id ? { ...member, ...updates } : member
    ));
  };

  // Cálculos
  const calculateStaffMemberTotal = (member: StaffMember) => {
    const monthlyBase = member.salary_base * member.people_count;
    const socialTax = monthlyBase * (member.social_tax_pct / 100);
    const aguinaldo = member.apply_aguinaldo * member.people_count;
    const monthlyTotal = monthlyBase + socialTax;
    const annualTotal = (monthlyTotal * 12) + aguinaldo;

    return {
      monthly_base: monthlyBase,
      social_tax: socialTax,
      aguinaldo: aguinaldo,
      monthly_total: monthlyTotal,
      annual_total: annualTotal
    };
  };

  const calculateTotalLaborCost = () => {
    const staffTotals = staffList.map(member => calculateStaffMemberTotal(member));

    const totalMonthlyPayroll = staffTotals.reduce((sum, staff) => sum + staff.monthly_total, 0) + globals.overtime_monthly_est;
    const totalAnnualGross = (totalMonthlyPayroll * 12) + globals.personnel_expenses_yearly;

    return {
      total_monthly_payroll: totalMonthlyPayroll,
      total_annual_gross: totalAnnualGross,
      staff_breakdown: staffTotals
    };
  };

  // Calcular roles disponibles (excluyendo los ya seleccionados)
  const getAvailableRoles = () => {
    const selectedRoles = staffList.map(member => member.role).filter(role => role.trim() !== '');
    return availableRoles.filter(role => !selectedRoles.includes(role));
  };

  // Handle save for quick mode
  const handleQuickSave = () => {
    // Validate at least total > 0
    if (quickTotal <= 0) {
      alert('Por favor ingresa un total mayor a 0.');
      return;
    }

    const costData = {
      category: "mano-obra",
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
    if (staffList.length === 0) return;

    // Validate that all required fields are filled
    for (const member of staffList) {
      if (!member.role || member.role.trim() === '') {
        alert('Por favor selecciona un rol para todos los miembros del personal.');
        return;
      }
      if (!member.salary_base || member.salary_base <= 0) {
        alert('Por favor ingresa un sueldo base válido mayor a 0 para todos los miembros.');
        return;
      }
      if (!member.social_tax_pct || member.social_tax_pct <= 0) {
        alert('Por favor ingresa cargas sociales válidas mayor a 0.');
        return;
      }
      if (!member.people_count || member.people_count <= 0) {
        alert('Por favor ingresa una cantidad de personas válida mayor a 0.');
        return;
      }
    }

    const breakdown = calculateTotalLaborCost();

    const costData = {
      category: "mano-obra",
      details: {
        type: "Personal",
        data: {
          staff_list: staffList,
          globals: globals
        },
        breakdown: {
          total_monthly_payroll: breakdown.total_monthly_payroll,
          total_annual_gross: breakdown.total_annual_gross
        }
      },
      total_amount: breakdown.total_annual_gross
    };

    onSave(costData);
  };

  const totals = calculateTotalLaborCost();

  if (isQuickMode) {
    return (
      <div className="space-y-5">
        {/* Mode switch - only show for new entries */}
        {!initialData && (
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
            Carga Rápida de Mano de Obra
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Ingresa el total de costos de mano de obra en el año
          </p>
        </div>

        {/* Quick form */}
        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-3">
            <CardTitle className="text-sm font-bold text-primary dark:text-foreground">
              Total Anual de Mano de Obra
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-4">
            <div>
              <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                Total costo de mano de obra
              </Label>
              <CurrencyInput
                value={quickTotal || ""}
                onChange={setQuickTotal}
                placeholder="0"
              />
            </div>
          </CardContent>
        </Card>

        {/* Total */}
        <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
          <div className="flex justify-between items-center gap-2">
            <span className="text-sm font-semibold text-primary dark:text-muted-foreground">
              Total Mano de Obra:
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

  return (
    <div className="space-y-5">
      {/* Mode switch - only show for new entries */}
      {!initialData && (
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

      {/* Header */}
      <div className="text-center">
        <p className="text-xs sm:text-sm text-muted-foreground">
          Gestiona el personal y calcula costos anuales incluyendo aguinaldo y cargas sociales
        </p>
      </div>

      {/* Staff List */}
      <Card className="shadow-sm">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-sm font-bold text-primary dark:text-foreground">Personal</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-4">
          {staffList.map((member) => {
            const calculations = calculateStaffMemberTotal(member);
            return (
              <div key={member.id} className="p-4 rounded-xl border border-stone-200/70 dark:border-border bg-muted/35 dark:bg-background/50 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 space-y-3">
                    {/* Role */}
                    <div>
                      <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                        Rol/Puesto
                      </Label>
                      <Select
                        value={member.role}
                        onValueChange={(value) => updateStaffMember(member.id, { role: value })}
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
                          {/* Si ya tiene un rol seleccionado, mostrarlo aunque esté duplicado */}
                          {member.role && !getAvailableRoles().includes(member.role) && (
                            <SelectItem value={member.role}>
                              {member.role}
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Salary and People Count */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                          Sueldo Base Mensual
                        </Label>
                        <CurrencyInput
                          value={member.salary_base || ''}
                          onChange={(value) => updateStaffMember(member.id, { salary_base: value })}
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                          Cantidad de Personas
                        </Label>
                        <Input
                          type="number"
                          value={member.people_count || ''}
                          onChange={(e) => updateStaffMember(member.id, { people_count: parseInt(e.target.value) || 1 })}
                          placeholder="1"
                          min="1"
                        />
                      </div>
                    </div>

                    {/* Social Tax and Aguinaldo */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                          Cargas Sociales (%)
                        </Label>
                        <Input
                          type="number"
                          value={member.social_tax_pct || ''}
                          onChange={(e) => updateStaffMember(member.id, { social_tax_pct: parseFloat(e.target.value) || 0 })}
                          placeholder="30"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                          Aguinaldo Anual por Persona
                        </Label>
                        <CurrencyInput
                          value={member.apply_aguinaldo || ''}
                          onChange={(value) => updateStaffMember(member.id, { apply_aguinaldo: value })}
                          placeholder="0"
                        />
                      </div>
                    </div>

                    {/* Calculations Display */}
                    <div className="p-3 rounded-lg bg-primary/5 dark:bg-card border border-stone-200/70 dark:border-border">
                      <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                        <div>
                          <span className="text-xs text-muted-foreground block">Mensual (base + cargas)</span>
                          <div className="font-bold text-primary dark:text-foreground tabular-nums mt-0.5">
                            {formatCurrency(calculations.monthly_total, true)}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Anual total</span>
                          <div className="font-bold text-primary dark:text-foreground tabular-nums mt-0.5">
                            {formatCurrency(calculations.annual_total, true)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                    onClick={() => removeStaffMember(member.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={addStaffMember}
            className="w-full rounded-xl border-dashed border-stone-300 dark:border-border bg-transparent hover:bg-muted/60 text-primary dark:text-foreground text-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Agregar Personal
          </Button>
        </CardContent>
      </Card>

      {/* Global Costs */}
      <Card className="shadow-sm">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-sm font-bold text-primary dark:text-foreground">Costos Adicionales</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                Horas Extras Mensuales Estimadas
              </Label>
              <CurrencyInput
                value={globals.overtime_monthly_est || ''}
                onChange={(value) => setGlobals(prev => ({ ...prev, overtime_monthly_est: value }))}
                placeholder="0"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold text-primary/90 dark:text-foreground/85 mb-1.5 block">
                Gastos del Personal (Anuales)
              </Label>
              <CurrencyInput
                value={globals.personnel_expenses_yearly || ''}
                onChange={(value) => setGlobals(prev => ({ ...prev, personnel_expenses_yearly: value }))}
                placeholder="0"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Indumentaria, herramientas, capacitación, etc.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Total Summary */}
      <div className="p-4 rounded-xl bg-primary/10 dark:bg-card border border-primary/15 dark:border-border">
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Nómina mensual total:</span>
            <span className="font-semibold text-primary dark:text-foreground tabular-nums">
              {formatCurrency(totals.total_monthly_payroll, true)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Gastos anuales del personal:</span>
            <span className="font-semibold text-primary dark:text-foreground tabular-nums">
              {formatCurrency(globals.personnel_expenses_yearly, true)}
            </span>
          </div>
          <div className="flex justify-between items-center border-t border-primary/15 dark:border-border pt-2.5">
            <span className="text-sm font-semibold text-primary dark:text-muted-foreground">Costo Total Anual:</span>
            <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-foreground tracking-tight tabular-nums">
              {formatCurrency(totals.total_annual_gross, true)}
            </span>
          </div>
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
          onClick={handleSave}
          className="flex-1 rounded-xl bg-accent hover:bg-accent/90 text-white font-medium"
          disabled={staffList.length === 0}
        >
          Guardar
        </Button>
      </div>
    </div>
  );
}
