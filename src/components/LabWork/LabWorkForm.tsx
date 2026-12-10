/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FlaskConical, Paperclip, Upload, X, FileText } from "lucide-react";
import {
  Modal,
  Button,
  LabeledField,
  Form,
  FormInput,
  FormDateInput,
  FormTextarea,
  toast,
  Loading,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { usePatientQuery } from "../../hooks/patients/usePatientQuery";
import { usePatientTreatmentPlansQuery } from "../../hooks/treatment/usePatientTreatmentPlansQuery";
import { useLabNamesQuery } from "../../hooks/labWork/useLabNamesQuery";
import { useCreateLabNameMutation } from "../../hooks/labWork/useCreateLabNameMutation";
import { useUpdateLabNameMutation } from "../../hooks/labWork/useUpdateLabNameMutation";
import { useDeleteLabNameMutation } from "../../hooks/labWork/useDeleteLabNameMutation";
import { useModal } from "@/contexts/ModalContext";
import { getFileUrl } from "../../services/apiClient";
import { LabWork, LabWorkAttachment } from "../../types";
import { labWorkSchema, type LabWorkFormData } from "@/lib/schemas/labWork.schema";



function formatFileSize(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface LabWorkFormSaveData extends LabWorkFormData {
  labNameId?: string;
  existingAttachmentIds: string[];
}

interface LabWorkFormProps {
  onClose: () => void;
  onSave: (data: LabWorkFormSaveData) => void;
  labWork?: LabWork;
  existingLabNames: string[];
  isSaving?: boolean;
  isLoading?: boolean;
}

export function LabWorkForm({
  onClose,
  onSave,
  labWork,
  isSaving,
  isLoading,
}: LabWorkFormProps) {
  if (isLoading) {
    return (
      <Modal
        title={labWork ? "Edit Lab Work" : "Add Lab Work"}
        onClose={onClose}
        size="5xl"
        icon={<FlaskConical className="w-4 h-4" />}
      >
        <div className="flex h-60 items-center justify-center">
          <Loading type="spinner" text="Loading data..." />
        </div>
      </Modal>
    );
  }

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const form = useForm<LabWorkFormData>({
    resolver: zodResolver(labWorkSchema) as any,
    defaultValues: {
      patientId: labWork?.patientId ?? "",
      patientName: labWork?.patientName ?? "",
      treatmentId: labWork?.treatmentId ?? "",
      treatmentName: labWork?.treatmentName ?? "",
      labName: labWork?.labName ?? "",
      workType: labWork?.workType ?? "",
      unitsCount: labWork?.unitsCount ?? 1,
      hasWarranty: labWork?.hasWarranty ?? false,
      warrantyYears: labWork?.warrantyYears ?? undefined,
      warrantyEndDate: labWork?.warrantyEndDate ?? "",
      createdDate: labWork?.createdDate ?? new Date().toISOString().split("T")[0],
      price: labWork?.price ?? 0,
      notes: labWork?.notes ?? "",
      rawFiles: [],
    },
  });

  const formData = form.watch();

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [existingAttachments, setExistingAttachments] = useState<LabWorkAttachment[]>(
    labWork?.attachments ?? [],
  );

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [patientSearchInput, setPatientSearchInput] = useState("");
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [isDragging, setIsDragging] = useState(false);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [patientSearchQuery, setPatientSearchQuery] = useState("");

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    const handler = setTimeout(() => setPatientSearchQuery(patientSearchInput), 400);
    return () => clearTimeout(handler);
  }, [patientSearchInput]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: rawPatientsData } = usePatientQuery({
    search: patientSearchQuery || undefined,
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const apiPatients = useMemo(() => {
    if (!rawPatientsData) return [];
    if (Array.isArray(rawPatientsData)) return rawPatientsData;
    const target = (rawPatientsData as any).responseObject !== undefined ? (rawPatientsData as any).responseObject : rawPatientsData;
    let list: any[] = [];
    if (Array.isArray(target)) {
      list = target;
    } else if (target && typeof target === "object") {
      if (Array.isArray(target.data?.data?.data)) list = target.data.data.data;
      else if (Array.isArray(target.data?.data)) list = target.data.data;
      else if (Array.isArray(target.data)) list = target.data;
      else if (Array.isArray(target.patients)) list = target.patients;
      else if (Array.isArray(target.data?.patients)) list = target.data.patients;
    }
    return list.map((p: any) => ({
      ...p,
      id: p.id,
      name: p.name || p.full_name || "",
      phone: p.phone || p.mobile || "",
      country_code: p.country_code || "",
      avatar: getFileUrl(p.profile_picture_url) || getFileUrl(p.profile_picture) || getFileUrl(p.avatar) || "",
    }));
  }, [rawPatientsData]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [labSearchInput, setLabSearchInput] = useState("");
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [labSearch, setLabSearch] = useState("");

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    const handler = setTimeout(() => setLabSearch(labSearchInput), 400);
    return () => clearTimeout(handler);
  }, [labSearchInput]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: rawLabNamesData, isLoading: isLabNamesLoading } = useLabNamesQuery({
    search: labSearch || undefined,
  });
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const createLabNameMutation = useCreateLabNameMutation();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const updateLabNameMutation = useUpdateLabNameMutation();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const deleteLabNameMutation = useDeleteLabNameMutation();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { confirmDelete } = useModal();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [deletingLabName, setDeletingLabName] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const apiLabNames = useMemo(() => {
    if (!rawLabNamesData) return [];
    if (Array.isArray(rawLabNamesData)) return rawLabNamesData;
    const target = (rawLabNamesData as any).responseObject !== undefined ? (rawLabNamesData as any).responseObject : rawLabNamesData;
    if (Array.isArray(target)) return target;
    if (target && typeof target === "object") {
      if (Array.isArray(target.data?.data?.data)) return target.data.data.data;
      if (Array.isArray(target.data?.data)) return target.data.data;
      if (Array.isArray(target.data)) return target.data;
      if (Array.isArray(target.labNames)) return target.labNames;
      if (Array.isArray(target.data?.labNames)) return target.data.labNames;
      if (Array.isArray(target.list)) return target.list;
      if (Array.isArray(target.rows)) return target.rows;
      if (Array.isArray(target.results)) return target.results;
    }
    return [];
  }, [rawLabNamesData]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const labOptions = useMemo(() => {
    const apiNames = apiLabNames.map((lab: any) => typeof lab === "string" ? lab : (lab.name || "")).filter(Boolean);
    const currentName = labWork?.labName ? [labWork.labName] : [];
    const names = Array.from(new Set([...apiNames, ...currentName]));
    return names.map((name) => ({ label: name, value: name }));
  }, [apiLabNames, labWork]);

  const handleCreateLabName = async (name: string) => {
    try {
      await createLabNameMutation.mutateAsync({ name });
      toast.success("Lab added successfully");
      form.setValue("labName", name, { shouldValidate: true });
    } catch (err: any) {
      toast.error(err?.message || "Failed to create lab");
    }
  };

  const handleUpdateLabName = async (oldName: string, newName: string) => {
    try {
      const lab = apiLabNames.find((l: any) => (typeof l === "string" ? l : l.name) === oldName);
      if (!lab || typeof lab === "string" || !lab.id) {
        form.setValue("labName", newName, { shouldValidate: true });
        return;
      }
      await updateLabNameMutation.mutateAsync({ id: lab.id, name: newName });
      toast.success("Lab updated successfully");
      if (formData.labName === oldName) {
        form.setValue("labName", newName, { shouldValidate: true });
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update lab");
    }
  };

  const handleDeleteLabName = async (nameToDelete: string) => {
    const lab = apiLabNames.find((l: any) => (typeof l === "string" ? l : l.name) === nameToDelete);
    if (!lab || typeof lab === "string" || !lab.id) {
      toast.error("Lab not found");
      return;
    }

    confirmDelete(
      "Delete Lab",
      `Are you sure you want to delete the lab "${nameToDelete}"?`,
      async () => {
        try {
          setDeletingLabName(nameToDelete);
          await deleteLabNameMutation.mutateAsync({ id: lab.id });
          if (formData.labName === nameToDelete) {
            form.setValue("labName", "");
          }
        } finally {
          setDeletingLabName(null);
        }
      }
    );
  };

  // Procedures CRUD list
  // Load treatments for the patient, filtered by status ["PLANNED", "IN_PROGRESS"]
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: treatmentPagesData, isLoading: isTreatmentsLoading } = usePatientTreatmentPlansQuery(
    formData.patientId || undefined,
    {
      enabled: !!formData.patientId,
      limit: 100,
      filters: { status: ["PLANNED", "IN_PROGRESS"] },
    },
  );

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const inProgressTreatments = useMemo(() => {
    const pages = (treatmentPagesData as any)?.pages || [];
    const all = pages.flatMap((p: any) => p?.data?.data ?? p?.data ?? []);
    // Keep currently assigned treatment plan selectable
    if (
      labWork?.treatmentId &&
      formData.patientId === labWork.patientId &&
      !all.some((t: any) => t.id === labWork.treatmentId)
    ) {
      all.push({ id: labWork.treatmentId, procedure: labWork.treatmentName || labWork.treatmentId });
    }
    return all;
  }, [treatmentPagesData, labWork, formData.patientId]);

  // Auto-suggest the warranty end date from created date + warranty years,
  // without overriding a value the user has already picked manually.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (!formData.hasWarranty || !formData.warrantyYears || !formData.createdDate) return;
    if (formData.warrantyEndDate) return;
    const base = new Date(formData.createdDate);
    if (isNaN(base.getTime())) return;
    base.setFullYear(base.getFullYear() + Number(formData.warrantyYears));
    form.setValue("warrantyEndDate", base.toISOString().split("T")[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.hasWarranty, formData.warrantyYears, formData.createdDate]);

  const handleFileDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const allowed = /\.(pdf|jpe?g|png|docx?)$/i;
    const files = Array.from(e.dataTransfer.files || []).filter((f) => allowed.test(f.name));
    if (files.length === 0) return;
    const current = (form.getValues("rawFiles") || []) as File[];
    form.setValue("rawFiles", [...current, ...files]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const current = (form.getValues("rawFiles") || []) as File[];
    form.setValue("rawFiles", [...current, ...files]);
    e.target.value = "";
  };

  const removeStagedFile = (index: number) => {
    const current = (form.getValues("rawFiles") || []) as File[];
    form.setValue(
      "rawFiles",
      current.filter((_, i) => i !== index),
    );
  };

  const removeExistingAttachment = (id: string) => {
    setExistingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = (data: LabWorkFormData) => {
    const selectedLab = apiLabNames.find((l: any) => (typeof l === "string" ? l : l.name) === data.labName);
    const labNameId = selectedLab && typeof selectedLab === "object" ? selectedLab.id : "";
    onSave({
      ...data,
      labNameId,
      existingAttachmentIds: existingAttachments.map((a) => a.id),
    });
  };

  const rawFiles = (formData.rawFiles || []) as File[];

  return (
    <Modal
      title={labWork ? "Edit Lab Work" : "Add Lab Work"}
      onClose={onClose}
      size="5xl"
      icon={<FlaskConical className="w-4 h-4" />}
      footer={
        <div className="flex justify-end gap-3 w-full">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(handleSubmit)} disabled={isSaving}>
            {isSaving ? "Saving…" : labWork ? "Save Changes" : "Add Entry"}
          </Button>
        </div>
      }
    >
      <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LabeledField label="Patient" required error={form.formState.errors.patientName?.message}>
            <SearchableSelect
              value={formData.patientId || "none"}
              onChange={(val) => {
                if (val === "none") return;
                const p = apiPatients.find((p: any) => p.id === val);
                form.setValue("patientId", val, { shouldValidate: true });
                form.setValue("patientName", p?.name || "", { shouldValidate: true });
              }}
              onSearchChange={setPatientSearchInput}
              options={[
                { label: "Select Patient", value: "none", avatar: "", phone: "" },
                ...apiPatients.map((p: any) => {
                  const formattedPhone = p.phone ? (p.country_code ? `${p.country_code} ${p.phone}` : p.phone) : "";
                  return {
                    label: p.name,
                    searchLabel: `${p.name} ${formattedPhone}`,
                    value: p.id,
                    avatar: p.avatar,
                    phone: formattedPhone,
                  };
                }),
              ]}
              renderOption={(opt: any) => {
                if (opt.value === "none") return <span className="text-muted-foreground">{opt.label}</span>;
                return (
                  <div className="flex items-center gap-2 py-0.5">
                    {opt.avatar ? (
                      <img
                        src={opt.avatar}
                        alt={opt.label}
                        className="w-6 h-6 rounded-full object-cover shrink-0 border border-border"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0 border border-primary/20">
                        {opt.label.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="truncate font-semibold text-foreground text-xs">{opt.label}</span>
                      {opt.phone && (
                        <span className="text-[10px] text-muted-foreground font-mono">{opt.phone}</span>
                      )}
                    </div>
                  </div>
                );
              }}
              renderValue={(opt: any) => {
                if (opt.value === "none") return <span>{opt.label}</span>;
                return (
                  <div className="flex items-center gap-2">
                    {opt.avatar ? (
                      <img
                        src={opt.avatar}
                        alt={opt.label}
                        className="w-5 h-5 rounded-full object-cover shrink-0 border border-border"
                      />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold text-primary shrink-0 border border-primary/20">
                        {opt.label.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span>{opt.label}</span>
                  </div>
                );
              }}
              placeholder="Select Patient"
              searchPlaceholder="Search Patient..."
              className="w-full bg-white"
            />
          </LabeledField>

          <LabeledField label="Treatment" required error={form.formState.errors.treatmentId?.message}>
            <SearchableSelect
              value={formData.treatmentId || "none"}
              disabled={!formData.patientId}
              isLoading={isTreatmentsLoading}
              onChange={(val) => {
                const targetVal = val === "none" ? "" : val;
                const t = inProgressTreatments.find((t: any) => t.id === targetVal);
                form.setValue("treatmentId", targetVal, { shouldValidate: true });
                form.setValue("treatmentName", t?.procedure || "");
              }}
              options={[
                { label: "Select Treatment", value: "none" },
                ...inProgressTreatments.map((t: any) => ({
                  label: t.procedure,
                  value: t.id,
                })),
              ]}
              placeholder={!formData.patientId ? "Select a patient first" : "Select ongoing treatment"}
              searchPlaceholder="Search treatment..."
              className="w-full bg-white"
            />
          </LabeledField>

          <LabeledField label="Lab Name" required error={form.formState.errors.labName?.message}>
            <SearchableSelect
              value={formData.labName || "none"}
              onChange={(val) => {
                const targetVal = val === "none" ? "" : val;
                form.setValue("labName", targetVal, { shouldValidate: true });
              }}
              onCreateOption={handleCreateLabName}
              onEditOption={handleUpdateLabName}
              onDeleteOption={handleDeleteLabName}
              isCreating={createLabNameMutation.isPending}
              isDeletingValue={deletingLabName}
              isLoading={isLabNamesLoading}
              onSearchChange={setLabSearchInput}
              createLabel="Create lab"
              capitalizeWords
              options={[
                { label: "Select Lab", value: "none" },
                ...labOptions,
              ]}
              placeholder="Select or add lab"
              searchPlaceholder="Search or add lab name..."
              className="w-full bg-white"
            />
          </LabeledField>

          <FormInput
            control={form.control}
            name="workType"
            label="Work / Tooth No."
            placeholder="e.g. Crown - #14"
          />

          <FormInput
            control={form.control}
            name="unitsCount"
            label="No. of Units"
            type="number"
            min={1}
          />

          <LabeledField label="Warranty">
            <Select
              value={formData.hasWarranty ? "yes" : "no"}
              onValueChange={(val) => {
                const hasWarranty = val === "yes";
                form.setValue("hasWarranty", hasWarranty);
                if (!hasWarranty) {
                  form.setValue("warrantyYears", undefined);
                  form.setValue("warrantyEndDate", "");
                }
              }}
            >
              <SelectTrigger className="w-full h-11 px-4 text-sm font-semibold rounded-xl border border-input bg-card shadow-sm text-foreground">
                <SelectValue placeholder="Select Warranty Option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="yes" className="text-xs font-semibold">Warranty</SelectItem>
                <SelectItem value="no" className="text-xs font-semibold">No Warranty</SelectItem>
              </SelectContent>
            </Select>
          </LabeledField>

          {formData.hasWarranty && (
            <>
              <FormInput
                control={form.control}
                name="warrantyYears"
                label="Warranty (Years)"
                type="number"
                min={1}
              />
              <FormDateInput
                control={form.control}
                name="warrantyEndDate"
                label="Warranty Valid Till"
              />
            </>
          )}

          <FormInput
            control={form.control}
            name="price"
            label="Price"
            type="text"
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              const numVal = val === "" ? 0 : parseInt(val, 10);
              form.setValue("price", numVal, { shouldValidate: true });
            }}
          />

          <FormDateInput
            control={form.control}
            name="createdDate"
            label="Created Date"
            className="sm:col-start-2"
          />
        </div>

        <FormTextarea
          control={form.control}
          name="notes"
          label="Notes"
          placeholder="Any additional instructions or notes for this lab work..."
          rows={3}
        />

        <div>
          <Label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            Documents
          </Label>
          <div className="space-y-3">
            <Input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onChange={handleFileSelect}
              className="hidden"
              id="labwork-document-upload"
            />
            <Label
              htmlFor="labwork-document-upload"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              className={`flex flex-col items-center justify-center gap-1.5 px-4 py-6 rounded-2xl border-2 border-dashed cursor-pointer text-center transition-all ${
                isDragging
                  ? "border-primary bg-primary/10"
                  : "border-border bg-muted/20 hover:border-primary/50 hover:bg-primary/5"
              }`}
            >
              <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </span>
              <span className="text-sm font-bold text-foreground">
                <span className="text-primary">Click to upload</span> or drag and drop
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                PDF, JPG, PNG, DOC or DOCX
              </span>
            </Label>

            {existingAttachments.length + rawFiles.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Attached ({existingAttachments.length + rawFiles.length})
                </p>
                {existingAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-border bg-card shadow-sm"
                  >
                    <a
                      href={getFileUrl(att.file_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 min-w-0 hover:text-primary"
                    >
                      <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold truncate">{att.file_name}</span>
                        {att.file_size && (
                          <span className="block text-[10px] text-muted-foreground">
                            {formatFileSize(att.file_size)}
                          </span>
                        )}
                      </span>
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeExistingAttachment(att.id)}
                      className="w-7 h-7 text-destructive hover:bg-destructive/10 rounded-lg shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}

                {rawFiles.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-primary/20 bg-primary/5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Paperclip className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold truncate">{file.name}</span>
                        <span className="block text-[10px] text-muted-foreground">
                          {formatFileSize(file.size)} · Ready to upload
                        </span>
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeStagedFile(index)}
                      className="w-7 h-7 text-destructive hover:bg-destructive/10 rounded-lg shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </form>
      </Form>
    </Modal>
  );
}
