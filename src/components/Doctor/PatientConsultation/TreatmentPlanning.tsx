/* eslint-disable @typescript-eslint/no-explicit-any */
import { Textarea } from "@/components/ui/Textarea";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import React from "react";
import { Stethoscope } from "lucide-react";
import { SearchableSelect, DataTable, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui";
import { useProcedureQuery } from "@/hooks/procedures/useProcedureQuery";
import { useCreateProcedureMutation } from "@/hooks/procedures/useCreateProcedureMutation";
import { useUpdateProcedureMutation } from "@/hooks/procedures/useUpdateProcedureMutation";
import { useDeleteProcedureMutation } from "@/hooks/procedures/useDeleteProcedureMutation";
import { useModal } from "@/contexts/ModalContext";
import { useAvailableSlotsQuery } from "@/hooks/appointments/useAvailableSlotsQuery";
import { useDoctorsListQuery } from "@/hooks/staff/useDoctorsListQuery";

interface TreatmentPlan {
  id: string;
  tooth: string;
  procedure: string;
  sessions: number;
  duration?: string;
  cost: number;
  discount?: number;
  isActive?: boolean;
  status: string;
  condition?: string;
  planDate?: string;
  // First-session start time — the plan date was always set to today with
  // no time of its own, so this session could never block the doctor's
  // calendar until someone later opened it in Treatments and scheduled it.
  startTime?: string;
}

const conditionLabels: Record<string, string> = {
  caries: "Caries",
  missing: "Missing",
  restored: "Restored",
  endo: "Endo / RCT",
  crown: "Crown",
  extract: "For Extraction",
};

interface TreatmentPlanningProps {
  toothChartState: Record<string, string[]>;
  requiresTreatment: boolean;
  treatmentPlans: TreatmentPlan[];
  treatmentPlanText: string;
  treatmentCost: number | string;
  onRequiresTreatmentChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpdatePlan: (index: number, field: keyof TreatmentPlan, value: any) => void;
  onTreatmentPlanTextChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onTreatmentCostChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onTreatmentCostFocus: () => void;
  onTreatmentCostBlur: (value: string) => void;
  followUpRequired: boolean;
  onFollowUpRequiredChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddPlan?: () => void;
  onRemovePlan?: (index: number) => void;
  errors?: Record<string, string>;
  isEditMode?: boolean;
  originalSessionsMap?: Record<string, number>;
  patientId?: string;
  doctorId?: string;
}

const defaultProcedures = [
  { label: "Dental Filling", value: "Dental Filling" },
  { label: "Root Canal Treatment", value: "Root Canal Treatment" },
  { label: "Crown Placement", value: "Crown Placement" },
  { label: "Tooth Extraction", value: "Tooth Extraction" },
  { label: "Teeth Cleaning", value: "Teeth Cleaning" },
  { label: "Orthodontic Treatment", value: "Orthodontic Treatment" },
  { label: "Dental Implant", value: "Dental Implant" },
  { label: "Dental Bridge", value: "Dental Bridge" },
  { label: "Removable Partial Denture (RPD)", value: "Removable Partial Denture (RPD)" },
  { label: "Complete Denture", value: "Complete Denture" },
  { label: "No Treatment Required", value: "No Treatment Required" }
];

const getRawProceduresList = (rawProceduresData: any): any[] => {
  if (!rawProceduresData) return [];
  const target = rawProceduresData.responseObject !== undefined ? rawProceduresData.responseObject : rawProceduresData;
  if (Array.isArray(target)) {
    return target;
  }
  if (target && typeof target === "object") {
    if (Array.isArray(target.data?.data)) {
      return target.data.data;
    }
    if (Array.isArray(target.data)) {
      return target.data;
    }
    if (Array.isArray(target.procedures)) {
      return target.procedures;
    }
  }
  return [];
};

export function TreatmentPlanning({
  toothChartState,
  requiresTreatment,
  treatmentPlans,
  treatmentPlanText,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  treatmentCost,
  onRequiresTreatmentChange,
  onUpdatePlan,
  onTreatmentPlanTextChange,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onTreatmentCostChange,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onTreatmentCostFocus,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onTreatmentCostBlur,
  followUpRequired,
  onFollowUpRequiredChange,
  onAddPlan,
  onRemovePlan,
  errors = {},
  isEditMode = false,
  originalSessionsMap = {},
  patientId,
  doctorId,
}: TreatmentPlanningProps) {
  const effectivePatientId = patientId && !patientId.startsWith("WALK-") ? patientId : undefined;
  const { data: rawProceduresData, isLoading: isProceduresLoading, isError: isProceduresError, refetch: refetchProcedures } = useProcedureQuery({ all: true, patient_id: effectivePatientId });

  const { doctors: apiDoctors } = useDoctorsListQuery();
  const effectiveDoctorId = React.useMemo(() => {
    if (doctorId && doctorId !== "1") return doctorId;
    if (apiDoctors && apiDoctors.length > 0) return apiDoctors[0].id;
    return null;
  }, [doctorId, apiDoctors]);

  // First-session Start Time now shows this doctor's real slots for today —
  // the plan date here always defaults to today (there's no date picker),
  // so "today" is the only date that makes sense to check availability for.
  const todayStr = React.useMemo(() => {
    const today = new Date();
    const localYear = today.getFullYear();
    const localMonth = String(today.getMonth() + 1).padStart(2, "0");
    const localDay = String(today.getDate()).padStart(2, "0");
    return `${localYear}-${localMonth}-${localDay}`;
  }, []);
  const { data: slotsResponse, isLoading: isSlotsLoading } = useAvailableSlotsQuery(
    effectiveDoctorId,
    todayStr,
  );
  const startTimeSlots = React.useMemo(() => {
    const rawData = (slotsResponse as any)?.data || slotsResponse;
    const rawSlots =
      rawData?.slots ||
      (slotsResponse as any)?.responseObject?.data?.slots ||
      [];
    if (!Array.isArray(rawSlots)) return [];
    return rawSlots.map((slot: any) => {
      const timeStr = slot.time || "";
      const [time, modifier] = timeStr.split(" ");
      // eslint-disable-next-line prefer-const
      let [hours, minutes] = (time || "").split(":");
      if (hours === "12") hours = "00";
      if (modifier === "PM") hours = String(parseInt(hours, 10) + 12);
      const time24 = `${(hours || "00").padStart(2, "0")}:${minutes || "00"}`;
      return {
        value: time24,
        label: slot.time,
        disabled: slot.disabled === true,
      };
    });
  }, [slotsResponse]);
  const { confirmDelete } = useModal();
  const createProcedureMutation = useCreateProcedureMutation();
  const updateProcedureMutation = useUpdateProcedureMutation();
  const deleteProcedureMutation = useDeleteProcedureMutation();

  const handleCreateProcedure = async (newProcedureName: string) => {
    try {
      const created = await createProcedureMutation.mutateAsync({ name: newProcedureName });
      return created?.name || newProcedureName;
    } catch {
      // handled in hook
    }
  };

  const handleUpdateProcedure = async (oldName: string, newName: string) => {
    try {
      const rawList = getRawProceduresList(rawProceduresData);
      const matched = rawList.find((p: any) => p.name === oldName);
      if (matched?.id) {
        await updateProcedureMutation.mutateAsync({ id: matched.id, name: newName });
      }
    } catch {
      // handled in hook
    }
  };

  const handleDeleteProcedure = async (name: string) => {
    confirmDelete(
      "Delete Procedure",
      `Are you sure you want to delete procedure "${name}"?`,
      async () => {
        try {
          const rawList = getRawProceduresList(rawProceduresData);
          const matched = rawList.find((p: any) => p.name === name);
          if (matched?.id) {
            await deleteProcedureMutation.mutateAsync({ id: matched.id });
          }
        } catch {
          // handled in hook
        }
      }
    );
  };

  const apiProcedures = React.useMemo(() => {
    if (isProceduresLoading) {
      return [{ label: "Loading procedures...", value: "", disabled: true }];
    }
    if (isProceduresError) {
      return [{ label: "Error loading procedures", value: "", disabled: true }];
    }

    const rawList = getRawProceduresList(rawProceduresData);
    const filtered = rawList.filter((p: any) => p.status === "ACTIVE" && !p.deleted_at);
    if (filtered.length === 0) {
      return [{ label: "No procedures found", value: "", disabled: true }];
    }

    return filtered.map((p: any) => ({
      label: p.name,
      value: p.name,
      is_free: p.is_free || p.isFree || false,
      from_plan_benefit: p.from_plan_benefit || p.fromPlanBenefit || !p.id || false,
    }));
  }, [rawProceduresData, isProceduresLoading, isProceduresError]);

  const totalPlannedCost = treatmentPlans.reduce((sum, p) => {
    const cost = Number(p.cost) || 0;
    const discountPct = Number(p.discount) || 0;
    const discountAmt = (cost * discountPct) / 100;
    return sum + Math.max(0, cost - discountAmt);
  }, 0);

  // Generate options for the tooth dropdown based on findings
  const findingOptions = React.useMemo(() => {
    if (!toothChartState) return [];
    const pairs = Object.entries(toothChartState).flatMap(([toothNum, conditions]) => {
      const condArray = Array.isArray(conditions) ? conditions : [conditions];
      return condArray
        .filter((c) => c !== "normal")
        .map((cond) => ({
          tooth: toothNum,
          condition: cond,
        }));
    });

    return pairs.map((pair) => {
      const displayTooth = pair.tooth === "FM" || String(pair.tooth) === "-1" ? "Full Mouth" : pair.tooth;
      const displayCond = conditionLabels[pair.condition] || pair.condition;
      return {
        label: `${displayTooth} (${displayCond})`,
        value: `${displayTooth} (${displayCond})`
      };
    });
  }, [toothChartState]);

  // Find the minimum value(s) from originalSessionsMap
  const activeMins = treatmentPlans
    .map(p => p.id ? originalSessionsMap[p.id] : undefined)
    .filter((v): v is number => v !== undefined && v > 1);

  const uniqueMins = Array.from(new Set(activeMins));

  const columns = [
    {
      key: "tooth",
      header: "Tooth",
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider min-w-[200px]",
      render: (plan: TreatmentPlan, index: number) => {
        const valueArray = plan.tooth ? plan.tooth.split(",").map(s => s.trim()).filter(Boolean) : [];
        return (
          <SearchableSelect
            isMulti
            value={valueArray}
            onChange={(val: string[]) => onUpdatePlan(index, "tooth", val.join(", "))}
            options={findingOptions.length > 0 ? findingOptions : [{ label: "No findings available", value: "" }]}
            placeholder="Select Teeth"
            searchPlaceholder="Search tooth..."
            className="h-9 font-semibold text-xs rounded-lg border-purple-200"
          />
        );
      },
    },
    {
      key: "procedure",
      header: "Procedure",
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider",
      render: (plan: TreatmentPlan, index: number) => (
        <SearchableSelect
          value={plan.procedure}
          onChange={(val) => {
            onUpdatePlan(index, "procedure", val);
            const matched = apiProcedures.find((ap) => ap.value === val);
            if (matched && (matched.is_free || matched.isFree)) {
              onUpdatePlan(index, "cost", 0);
              onUpdatePlan(index, "discount", 0);
            }
          }}
          options={(() => {
            const list = apiProcedures.length > 0 ? apiProcedures : defaultProcedures;
            return list.map((opt) => {
              if (typeof opt === "object" && opt !== null) {
                const isFree = opt.is_free || opt.isFree;
                if (isFree) {
                  const isAlreadySelected = treatmentPlans.some(
                    (p, idx) => idx !== index && p.procedure === opt.value
                  );
                  if (isAlreadySelected) {
                    return { ...opt, disabled: true };
                  }
                }
              }
              return opt;
            });
          })()}
          placeholder="Select Procedure"
          searchPlaceholder="Search procedure..."
          className="h-9 font-semibold text-xs rounded-lg border-purple-200"
          onCreateOption={handleCreateProcedure}
          createLabel="Create Procedure"
          isCreating={createProcedureMutation.isPending}
          onDeleteOption={handleDeleteProcedure}
          onEditOption={handleUpdateProcedure}
          capitalizeWords
          onOpenChange={(isOpen) => {
            if (isOpen) {
              refetchProcedures();
            }
          }}
        />
      ),
    },
    {
      key: "cost",
      header: "Cost (₹)",
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider",
      render: (plan: TreatmentPlan, index: number) => {
        const matchingProc = apiProcedures.find((ap) => ap.value === plan.procedure);
        const isFreeProcedure = matchingProc ? !!(matchingProc.is_free || matchingProc.isFree) : false;
        return (
          <div className="flex flex-col gap-1 w-24">
            <Input
              type="number"
              min="0"
              disabled={isFreeProcedure}
              value={isFreeProcedure ? "0" : (plan.cost === 0 ? "" : plan.cost)}
              onChange={(e) => onUpdatePlan(index, "cost", parseInt(e.target.value) || 0)}
              className={`px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-purple-500 ${
                isFreeProcedure 
                  ? "bg-muted text-muted-foreground border-slate-200 cursor-not-allowed" 
                  : "border-purple-200"
              }`}
              placeholder="Cost"
            />
            {isFreeProcedure && (
              <span className="text-[9px] text-green-600 font-bold leading-tight">
                Free due to membership plan
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "discount",
      header: "Discount (%)",
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider",
      render: (plan: TreatmentPlan, index: number) => {
        const matchingProc = apiProcedures.find((ap) => ap.value === plan.procedure);
        const isFreeProcedure = matchingProc ? !!(matchingProc.is_free || matchingProc.isFree) : false;
        return (
          <div className="flex flex-col gap-1 w-24">
            <Input
              type="number"
              min="0"
              max="100"
              disabled={isFreeProcedure}
              value={isFreeProcedure ? "0" : (plan.discount === 0 ? "" : (plan.discount || ""))}
              onChange={(e) => {
                const val = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                onUpdatePlan(index, "discount", val);
              }}
              onInput={(e: React.FormEvent<HTMLInputElement>) => {
                const target = e.currentTarget;
                const val = parseInt(target.value) || 0;
                if (val > 100) {
                  target.value = "100";
                } else if (val < 0) {
                  target.value = "0";
                }
              }}
              className={`px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-purple-500 ${
                isFreeProcedure 
                  ? "bg-muted text-muted-foreground border-slate-200 cursor-not-allowed" 
                  : "border-purple-200"
              }`}
              placeholder="Discount %"
            />
            {isFreeProcedure && (
              <span className="text-[9px] text-green-600 font-bold leading-tight">
                Free due to membership plan
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "sessions",
      header: (isEditMode && uniqueMins.length > 0 ? (
        <span>
          Sessions
          <span className="text-red-500 normal-case font-bold ml-1">
            (min: {uniqueMins.join(', ')})
          </span>
        </span>
      ) : "Sessions") as any,
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider",
      render: (plan: TreatmentPlan, index: number) => {
        const originalMin = isEditMode && originalSessionsMap && plan.id ? (originalSessionsMap[plan.id] || 1) : 1;
        return (
          <div className="flex items-center justify-center">
            <Input
              type="number"
              min={originalMin}
              value={plan.sessions || 1}
              onChange={(e) => {
                const val = Math.max(originalMin, parseInt(e.target.value) || 1);
                onUpdatePlan(index, "sessions", val);
              }}
              className="w-20 px-2 py-1.5 text-sm border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 text-center"
              placeholder="Sessions"
            />
          </div>
        );
      },
    },
    {
      key: "startTime",
      header: "Start Time",
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider",
      // Only the first session is scheduled from here — sessions after the
      // first stay PLANNED either way, so there is nothing to pick a time
      // for until they're scheduled later in Treatments.
      render: (plan: TreatmentPlan, index: number) => (
        <Select
          value={plan.startTime || ""}
          onValueChange={(val) => onUpdatePlan(index, "startTime", val)}
          disabled={!effectiveDoctorId || isSlotsLoading}
        >
          <SelectTrigger className="w-28 h-9 text-xs rounded-lg border-purple-200">
            <SelectValue
              placeholder={
                !effectiveDoctorId
                  ? "No doctor"
                  : isSlotsLoading
                    ? "Loading..."
                    : "Optional"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {startTimeSlots.length === 0 && (
              <div className="px-3 py-2 text-xs text-muted-foreground">
                No slots available today
              </div>
            )}
            {startTimeSlots.map((slot) => (
              <SelectItem key={slot.value} value={slot.value} disabled={slot.disabled}>
                <span className={slot.disabled ? "line-through text-red-400" : ""}>
                  {slot.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    // {
    //   key: "planDate",
    //   header: "Plan Date",
    //   align: "center" as const,
    //   className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider text-center",
    //   render: (plan: TreatmentPlan, index: number) => {
    //     const today = new Date();
    //     const year = today.getFullYear();
    //     const month = String(today.getMonth() + 1).padStart(2, "0");
    //     const day = String(today.getDate()).padStart(2, "0");
    //     const todayStr = `${year}-${month}-${day}`;
    //     return (
    //       <Input
    //         type="date"
    //         value={plan.planDate || ""}
    //         onChange={(e) => onUpdatePlan(index, "planDate", e.target.value)}
    //         min={todayStr}
    //         className="w-full min-w-[130px] px-2 py-1 text-xs border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 bg-card"
    //       />
    //     );
    //   },
    // },
    {
      key: "actions",
      header: "",
      className: "py-3 px-4 text-xs font-bold text-purple-900 uppercase tracking-wider w-10",
      render: (_: any, index: number) => (
        <button
          type="button"
          onClick={() => onRemovePlan?.(index)}
          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          title="Remove Plan"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      )
    }
  ];

  return (
    <div className="px-6 space-y-4">
      <div className="bg-purple-50 rounded-2xl p-4 border border-purple-200 shadow-sm">
        <h3 className="text-lg font-bold text-purple-900 mb-2 flex items-center">
          <Stethoscope className="w-5 h-5 mr-2" />
          Treatment Planning
        </h3>

        <div className="flex items-center mb-2">
          <Input
            type="checkbox"
            name="requiresTreatment"
            checked={requiresTreatment}
            onChange={onRequiresTreatmentChange}
            className="w-4 h-4 text-purple-600 border-border rounded focus:ring-purple-500 cursor-pointer"
          />
          <span className="ml-2 text-sm font-medium text-purple-700">
            Patient requires treatment
          </span>
        </div>

        {requiresTreatment && (
          <div className="mt-4 animate-in fade-in slide-in-from-top-2">
            <DataTable
              columns={columns}
              data={treatmentPlans}
              rowKey={(plan) => plan.id}
            />

            {treatmentPlans.length === 0 && (
              <div className="text-center py-6 text-purple-400 italic text-sm">
                No treatment plans added yet.
              </div>
            )}

            {onAddPlan && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={onAddPlan}
                  className="px-4 py-2 bg-purple-100 hover:bg-purple-200 text-purple-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  Add Procedure
                </button>
              </div>
            )}

            <div className="mt-4 p-4 bg-purple-100/50 rounded-xl border border-purple-200">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-purple-900">Total Planned Cost:</span>
                <span className="text-lg font-bold text-purple-900">
                  ₹{totalPlannedCost.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Label className="block text-sm font-semibold text-muted-foreground mb-2">
            Treatment Plan Description
          </Label>
          <Textarea
            name="treatmentPlan"
            value={treatmentPlanText}
            onChange={onTreatmentPlanTextChange}
            required
            rows={4}
            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 ${errors.treatmentPlan
              ? "border-destructive focus:ring-destructive/30 bg-destructive/5"
              : "border-border focus:ring-primary"
              }`}
            placeholder="Outline the recommended treatment plan and procedures..."
          />
          {errors.treatmentPlan && (
            <p className="mt-1.5 text-xs font-semibold text-destructive flex items-center gap-1">
              <span>⚠</span> {errors.treatmentPlan}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center p-3 bg-muted/40 border border-border/60 rounded-xl mt-4">
            <Input
              type="checkbox"
              name="followUpRequired"
              checked={followUpRequired}
              onChange={onFollowUpRequiredChange}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary cursor-pointer"
            />
            <span className="ml-2 text-sm font-bold text-muted-foreground">
              Follow-up appointment required
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
