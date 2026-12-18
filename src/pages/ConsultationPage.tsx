/* eslint-disable @typescript-eslint/no-explicit-any */
// pages/ConsultationPage.tsx
import React, { useMemo, useEffect, useState } from "react";
import { useConsultationData } from "../hooks/useConsultationData";
import { useModal } from "../contexts/ModalContext";
import { useAuth } from "../contexts/AuthContext";
import { usePatientData } from "../hooks/usePatientData";
import { useStaffData } from "../hooks/useStaffData";
import { useAppointmentData } from "../hooks/useAppointmentData";
import { PatientQueue } from "../components/Doctor/PatientQueue";
import { useDebounce } from "../hooks/useDebounce";
import { useSendConsultationMutation } from "../hooks/consultation/useSendConsultationMutation";
import { Loading } from "@/components/ui";

export const ConsultationPage: React.FC = () => {
  const normalizeConsultationResult = (payload: any) =>
    payload?.data?.data ||
    payload?.data ||
    payload?.responseObject?.data?.data ||
    payload?.responseObject?.data ||
    payload;
  const findConsultationId = (payload: any, depth = 0): string | undefined => {
    if (!payload || depth > 4) return undefined;
    if (typeof payload.id === "string" && payload.id.length === 36) return payload.id;
    if (typeof payload.consultation_id === "string" && payload.consultation_id.length === 36) {
      return payload.consultation_id;
    }
    if (typeof payload !== "object") return undefined;
    for (const value of Object.values(payload)) {
      if (value && typeof value === "object") {
        const nestedId = findConsultationId(value, depth + 1);
        if (nestedId) return nestedId;
      }
    }
    return undefined;
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const debouncedSearch = useDebounce(searchTerm, 500);

  const { patients } = usePatientData();
  const { staffMembers } = useStaffData();
  const { appointments } = useAppointmentData();
  const { mutateAsync: sendConsultation } = useSendConsultationMutation();

  const {
    consultations,
    handleUpdatePatientStatus,
    handleSaveConsultation,
    isLoading,
    updateFilters,
    totalItems,
    totalPages,
    currentPage,
    handlePageChange,
    handleLimitChange,
    filters
  } = useConsultationData();

  const queuedPatients = useMemo(() => {
    return consultations.map((c: any) => {
      let status = (c.status || "").toUpperCase();
      if (status === "WAITING" || status === "SCHEDULED") status = "PENDING";
      else if (status === "IN-CONSULTATION" || status === "CONSULTING") status = "IN_PROGRESS";

      return {
        id: c.id,
        patientId: c.patientId || c.patient_id,
        appointmentId: c.appointmentId || c.appointment_id || "",
        patientName: c.patientName,
        patientPhone: c.patientPhone,
        appointmentTime: c.appointmentTime || new Date(c.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
        treatmentType: c.treatmentType || c.diagnosis || "General Consultation",
        patientConcern: c.patientConcern || c.observations || "",
        checkInTime: new Date(c.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
        status: status,
        slotDurationMins: c.slotDurationMins,
        specificTreatment: c.specificTreatment,
        appointmentNotes: c.appointmentNotes,
        appointmentCost: c.appointmentCost,
        doctorId: c.doctorId || c.doctor_id || c.doctor?.id,
        doctorName: c.doctorName || c.doctor?.name,
      };
    });
  }, [consultations]);

  const {
    setActiveModal,
    setSelectedPatientForDiagnose,
    setPatientFormType,
    setSelectedPatientId,
    setPreFilledPatientData,
    doctorAvailability,
    showToast,
  } = useModal();

  const { state } = useAuth();

  // Fetch consultations and sync filter updates with useConsultationData
  useEffect(() => {
    const apiStatus = filterStatus === "ALL"
      ? undefined
      : filterStatus === "PENDING"
        ? ["PENDING"]
        : filterStatus === "IN_PROGRESS"
          ? ["IN_PROGRESS"]
          : filterStatus === "COMPLETED"
            ? ["COMPLETED"]
            : undefined;

    updateFilters({
      search: debouncedSearch || undefined,
      filters: apiStatus ? { status: apiStatus } : undefined
    });
  }, [debouncedSearch, filterStatus, updateFilters]);

  const activeDoctors = useMemo(
    () => staffMembers.filter((s: any) => s.role === "doctor" || s.role === "admin"),
    [staffMembers]
  );

  const handleSelectPatient = (p: any) => {
    const bg = patients.find((bp: any) => bp.phone === p.patientPhone);
    setSelectedPatientForDiagnose({
      ...p,
      phone: p.patientPhone,
      patientHistory: bg
        ? {
          medicalHistory: bg.medicalHistory || [],
          allergies: bg.allergies || [],
          gender: bg.gender || "",
          dateOfBirth: bg.dateOfBirth || "",
          bloodGroup: bg.bloodGroup || "",
        }
        : undefined,
    });
    setActiveModal("diagnoseForm");
  };

  const handleEditConsultation = (p: any) => {
    const bg = patients.find((bp: any) => bp.phone === p.patientPhone);
    setSelectedPatientForDiagnose({
      ...p,
      consultationId: p.id,
      isEditMode: true,
      phone: p.patientPhone,
      patientHistory: bg
        ? {
          medicalHistory: bg.medicalHistory || [],
          allergies: bg.allergies || [],
          gender: bg.gender || "",
          dateOfBirth: bg.dateOfBirth || "",
          bloodGroup: bg.bloodGroup || "",
        }
        : undefined,
    });
    setActiveModal("diagnoseForm");
  };

  const handleDirectConsultation = (
    name: string,
    phone: string,
    dId?: string,
    dName?: string,
    time?: string
  ) => {
    const trimmedName = (name || "").trim();
    const cleanPhone = (phone || "").replace(/\D/g, "");

    const ex = (trimmedName && cleanPhone) ? patients.find(
      (p: any) =>
        p.name.toLowerCase() === trimmedName.toLowerCase() &&
        p.phone.replace(/\D/g, "") === cleanPhone
    ) : null;

    const fallbackDocId = dId || (activeDoctors.some((d: any) => d.id === state.user?.id) ? state.user?.id : activeDoctors[0]?.id) || "";
    const fallbackDocName = dName || (activeDoctors.find((d: any) => d.id === fallbackDocId)?.name) || state.user?.name || "Doctor";

    if (ex) {
      setSelectedPatientForDiagnose({
        id: `WALK-${Date.now()}`,
        patientId: ex.id,
        patientName: ex.name,
        patientPhone: ex.phone,
        phone: ex.phone,
        treatmentType: ex.treatmentType || "General Consultation",
        patientConcern: "",
        status: "in-consultation",
        doctorId: fallbackDocId,
        doctorName: fallbackDocName,
        appointmentTime: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDirect: true,
        patientHistory: {
          medicalHistory: ex.medicalHistory || [],
          allergies: ex.allergies || [],
          gender: ex.gender || "",
          dateOfBirth: ex.dateOfBirth || "",
          bloodGroup: ex.bloodGroup || "",
        },
      });
      setActiveModal("diagnoseForm");
    } else {
      setSelectedPatientForDiagnose({
        id: `WALK-${Date.now()}`,
        patientId: "",
        patientName: trimmedName,
        patientPhone: phone || "",
        phone: phone || "",
        treatmentType: "General Consultation",
        patientConcern: "",
        status: "in-consultation",
        doctorId: fallbackDocId,
        doctorName: fallbackDocName,
        appointmentTime: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDirect: true,
        patientHistory: {
          medicalHistory: [],
          allergies: [],
        },
      });
      setActiveModal("diagnoseForm");
    }
  };

  const handleRegisterNew = (name: string, phone: string) => {
    setPatientFormType("normal");
    setSelectedPatientId("");
    setPreFilledPatientData({ name, phone });
    setActiveModal("patientForm");
  };

  // Called when the doctor completes a consultation from the modal
  const onCompleteConsultation = async (consultationData: any) => {
    try {
      // Map tooth chart state to tooth_findings array
      const standardConditions = ['normal', 'caries', 'missing', 'restored', 'endo', 'crown', 'extract', 'other'];
      const tooth_findings = Object.entries(consultationData.toothChartState || {})
        .filter(([toothNum]) => toothNum === "FM" || !isNaN(parseInt(toothNum)))
        .flatMap(([toothNum, conditions]) => {
          if (!Array.isArray(conditions)) return [];
          return conditions.map((cond: string) => {
            const condStr = typeof cond === 'string' ? cond.toLowerCase() : '';
            let mappedCondition = condStr.toUpperCase();
            let otherCondition = null;

            if (condStr === 'endo') mappedCondition = 'ENDO_RCT';
            else if (condStr === 'extract') mappedCondition = 'FOR_EXTRACTION';
            else if (condStr === 'normal') mappedCondition = 'HEALTHY';
            else if (!standardConditions.includes(condStr)) {
               mappedCondition = 'OTHER';
               otherCondition = cond;
            } else if (condStr === 'other') {
               mappedCondition = 'OTHER';
               otherCondition = null;
            }

            const isFM = toothNum === "FM";
            const n = parseInt(toothNum);
            let cType = "ADULT";
            if (isFM) {
              cType = "ADULT"; // Backend strictly requires ADULT or PEDIATRIC
            } else if ((n >= 51 && n <= 55) || (n >= 61 && n <= 65) || (n >= 71 && n <= 75) || (n >= 81 && n <= 85)) {
              cType = "PEDIATRIC";
            }

            return {
              tooth_number: isFM ? -1 : n,
              condition: mappedCondition,
              other_condition: otherCondition,
              chart_type: cType
            };
          });
        });

      // Map treatment plans to treatments array
      const treatments = (consultationData.treatmentPlans || [])
        .map((tp: any) => {
          let toothArray: number[] = [];
          if (Array.isArray(tp.tooth)) {
            toothArray = tp.tooth.map((t: any) => {
              const str = String(t).trim();
              if (str.toUpperCase() === "FM" || str.includes("Full Mouth") || str.startsWith("-1")) return -1;
              const parsed = parseInt(str);
              return isNaN(parsed) ? null : parsed;
            }).filter((n: any) => n !== null) as number[];
          } else if (typeof tp.tooth === "string" && tp.tooth.trim()) {
            toothArray = tp.tooth.split(",").map((s: string) => {
              const str = s.trim();
              if (str.toUpperCase() === "FM" || str.includes("Full Mouth") || str.startsWith("-1")) return -1;
              const parsed = parseInt(str);
              return isNaN(parsed) ? null : parsed;
            }).filter((n: any) => n !== null) as number[];
          } else if (typeof tp.tooth === "number") {
            toothArray = [tp.tooth];
          }

          // Several Full Mouth findings each map to -1; keep each tooth once.
          toothArray = Array.from(new Set(toothArray));

          if (toothArray.length === 0) {
            toothArray = [-1]; // Fallback to -1 / FM
          }

          return {
            tooth_number: toothArray,
            procedure: tp.procedure,
            total_sessions: parseInt(tp.sessions || tp.total_sessions || tp.totalSessions) || 1,
            duration_min: tp.duration ? parseInt(tp.duration) : 15,
            est_cost: parseFloat(tp.cost) || 0,
            discount_value: parseFloat(tp.discount_value) || 0,
            treatment_date: tp.planDate || new Date().toISOString().split('T')[0],
            start_time: tp.startTime || undefined,
            is_active: tp.isActive ?? true
          };
        });

      // Map prescriptions array
      const prescriptions = (consultationData.prescriptions || [])
        .filter((p: any) => p.medicine)
        .map((p: any) => ({
          medicine_name: p.medicine,
          dosage: p.dosage,
          timing: p.timing,
          frequency: p.frequency,
          duration: parseInt(p.duration) || 1,
          duration_type: p.durationUnit || 'days',
          qty: parseInt(p.qty) || 1,
          instructions: p.instructions || ''
        }));

      const resolvedPatientId = consultationData.patientId;
      const isWalkIn = resolvedPatientId && String(resolvedPatientId).startsWith("WALK-");
      const apiPayload: any = {
        patientId: isWalkIn ? undefined : resolvedPatientId,
        patient_name: isWalkIn
          ? (consultationData.patientName || consultationData.name || consultationData.directPatientName)
          : (consultationData.isDirect && !resolvedPatientId ? consultationData.directPatientName : undefined),
        country_code: consultationData.directCountryCode || consultationData.country_code || "+91",
        patient_phone: isWalkIn
          ? (consultationData.patientPhone || consultationData.phone || consultationData.directPatientPhone)
          : (consultationData.isDirect && !resolvedPatientId ? consultationData.directPatientPhone : undefined),
        appointmentId: consultationData.appointmentId,
        observations: consultationData.observations,
        diagnosis: consultationData.diagnosis,
        treatmentPlan: consultationData.treatmentPlan,
        treatmentCost: consultationData.treatmentCost,
        followUpRequired: consultationData.followUpRequired,
        consultationNotes: consultationData.consultationNotes,
        status: "COMPLETED",
        toothFindings: tooth_findings,
        treatments: treatments,
        prescriptions: prescriptions
      };

      if (consultationData.followUpRequired) {
        apiPayload.appointment_info = {
          patient_id: isWalkIn ? undefined : resolvedPatientId,
          doctor_id: consultationData.followUpDoctorId,
          date: consultationData.followUpDate,
          start_time: consultationData.followUpTime,
          slot_duration_mins: 15
        };
      }

      // Create the consultation using POST by passing the payload without an ID
      const consultationResult = await handleSaveConsultation(apiPayload);
      const normalizedConsultation = normalizeConsultationResult(consultationResult);
      const consultationSendId = findConsultationId(normalizedConsultation) || findConsultationId(consultationResult);

      if (
        consultationData.isDirect &&
        consultationSendId &&
        String(consultationSendId).length === 36 &&
        !String(consultationSendId).startsWith("WALK-")
      ) {
        await sendConsultation({
          id: String(consultationSendId),
          type: "PRESCRIPTION",
        });
      }

      showToast("Consultation completed successfully", "success");
      return normalizedConsultation;
    } catch (err: any) {
      let errorMessage = "Failed to save consultation";
      if (err?.response?.data?.message) {
        errorMessage = Array.isArray(err.response.data.message)
          ? err.response.data.message.join(", ")
          : err.response.data.message;
      } else if (err?.message) {
        errorMessage = err.message;
      }
      showToast(errorMessage, "error");
      throw err;
    }
  };

  if (isLoading) {
    return <Loading type="spinner" text="Loading consultations..." />;
  }

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col">
      <PatientQueue
        doctorName={state.user?.name || "Doctor"}
        queuedPatients={queuedPatients}
        onSelectPatient={handleSelectPatient}
        onEditConsultation={handleEditConsultation}
        onUpdatePatientStatus={handleUpdatePatientStatus}
        onDirectConsultation={handleDirectConsultation}
        onRegisterNew={handleRegisterNew}
        patients={patients}
        doctors={activeDoctors}
        appointments={appointments}
        doctorAvailability={doctorAvailability}
        onUpdateConsultation={onCompleteConsultation}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filterStatus={filterStatus}
        onFilterStatusChange={setFilterStatus}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={handlePageChange}
        perPage={filters.limit || 10}
        onPerPageChange={handleLimitChange}
      />
    </div>
  );
};

export default ConsultationPage;
