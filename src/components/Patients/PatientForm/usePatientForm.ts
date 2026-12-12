/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  patientSchema,
  type PatientFormData,
} from "@/lib/schemas/patient.schema";
import { generatePatientId, generateBarcode } from "./utils";
import { useCheckEmployeeQuery } from "@/hooks/patients/useCheckEmployeeQuery";
import { useDebounce } from "@/hooks/useDebounce";
import { toast } from "@/components/ui";

const REVERSE_BLOOD_GROUP_MAP: Record<string, string> = {
  "A_POSITIVE": "A+",
  "A_NEGATIVE": "A-",
  "B_POSITIVE": "B+",
  "B_NEGATIVE": "B-",
  "AB_POSITIVE": "AB+",
  "AB_NEGATIVE": "AB-",
  "O_POSITIVE": "O+",
  "O_NEGATIVE": "O-",
};

export const usePatientForm = (patient: any, type?: "normal" | "person") => {
  // True both for the "Person" (new family member) flow and when editing an
  // existing patient who is already a family member under a primary patient
  // (identified by a primary_patient_id set on them) — Relation applies to
  // both cases, not just brand-new family member registration.
  const isFamilyMember =
    type === "person" ||
    !!(patient?.primary_patient_id || patient?.primaryPatientId || patient?.parentId);

  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: string;
  }>({});

  const [matchedCorporateEmp, setMatchedCorporateEmp] = useState<any>(null);

  // Extra non-schema fields needed by the form
  const [extraData, setExtraData] = useState({
    consentCorrectDetails: false,
    consentExamination: false,
    consentRisks: false,
    consentStorage: false,
    consentEmergency: false,
    optWhatsApp: true,
    optPhotos: false,
    patientSignature: "",
    guardianName: "",
    guardianSignature: "",
    category: "regular" as
      | "regular"
      | "corporate"
      | "membership"
      | "family"
      | "staff"
      | "vip"
      | "complimentary",
    defaultDiscount: 0,
    corporatePlanId: "",
    corporatePlanName: "",
    corporatePlanCode: "",
    corporateMemberId: "",
    isFOC: false,
    rawAvatarFile: null as File | null,
    rawDentalFiles: [] as File[],
    rawConsentFormFile: null as File | null,
    consentFormUrl: "",
    habit: "",
  });

  const form = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema) as any,
    defaultValues: {
      name: "",
      email: "",
      country_code: "+91",
      phone: "",
      dateOfBirth: "",
      gender: "",
      address: "",
      emergencyContact: "",
      emergencyName: "",
      emergencyRelation: "",
      customEmergencyRelation: "",
      medicalHistory: "",
      pastDentalHistory: "",
      allergies: "",
      allergyOther: "",
      allergyNotes: "",
      patientId: generatePatientId(),
      barcode: "",
      bloodGroup: "",
      relation: "",
      customRelation: "",
      occupation: "",
      maritalStatus: "",
      insuranceProvider: "",
      insuranceNumber: "",
      referredBy: "",
      avatar: "",
      dentalFiles: [],
      remove_image_ids: [],
      previousDoctorName: "",
      previousClinicName: "",
      previousDoctorPhone: "",
      previousClinicAddress: "",
      previousLastVisitDate: "",
      previousReason: "",
      previousTreatments: [],
    },
  });

  // Provide a formData-compatible object for all sub-components
  const formData = { ...form.watch(), ...extraData } as any;
  const setFormData = (updater: any) => {
    const current = form.getValues();
    const updated =
      typeof updater === "function"
        ? updater({ ...current, ...extraData })
        : updater;
    // Split schema fields vs extra fields
    const schemaKeys = Object.keys(patientSchema.shape);
    const schemaUpdates: Partial<PatientFormData> = {};
    const extraUpdates: Partial<typeof extraData> = {};
    for (const [k, v] of Object.entries(updated)) {
      if (schemaKeys.includes(k)) (schemaUpdates as any)[k] = v;
      else (extraUpdates as any)[k] = v;
    }
    if (Object.keys(schemaUpdates).length) {
      Object.entries(schemaUpdates).forEach(([k, v]) =>
        form.setValue(k as keyof PatientFormData, v as any),
      );
    }
    if (Object.keys(extraUpdates).length) {
      setExtraData((prev) => ({ ...prev, ...extraUpdates }));
    }
  };

  useEffect(() => {
    if (patient) {
      const schemaKeys = Object.keys(patientSchema.shape);
      const schemaUpdates: Partial<PatientFormData> = {};
      const extraUpdates: Partial<typeof extraData> = {};

      const getHistoryString = (historyField: any) => {
        if (!historyField) return "";
        if (typeof historyField === "string") return historyField;
        if (Array.isArray(historyField)) {
          return historyField.map((m: any) => {
            if (typeof m === "object" && m !== null) {
              return m.history_id || m.medical_history_id || m.id || m.name || "";
            }
            return String(m);
          }).join("\n");
        }
        return "";
      };

      const getAllergiesString = (allergiesField: any) => {
        if (!allergiesField) return "";
        if (typeof allergiesField === "string") return allergiesField;
        if (Array.isArray(allergiesField)) {
          return allergiesField.map((a: any) => {
            if (typeof a === "object" && a !== null) {
              return a.allergy_id || a.id || a.allergy_name || a.name || "";
            }
            return String(a);
          }).join("\n");
        }
        return "";
      };

      const merged = {
        ...patient,
        name: patient.name || patient.full_name || "",
        email: patient.email || "",
        phone: patient.phone || patient.mobile || "",
        avatar: patient.profile_picture || patient.avatar || "",
        gender: patient.gender ? patient.gender.toLowerCase() : "",
        dateOfBirth: (patient.date_of_birth || patient.dateOfBirth) ? (patient.date_of_birth || patient.dateOfBirth).split("T")[0] : "",
        previousLastVisitDate: (patient.last_visit_date || patient.previousLastVisitDate) ? (patient.last_visit_date || patient.previousLastVisitDate).split("T")[0] : "",
        patientSignature: patient.consent_signature_url || patient.consent_signature_image || patient.patientSignature || "",
        guardianName: patient.guardian_name || patient.guardianName || "",
        consentFormUrl: patient.consent_form_url || patient.consent_form_image || patient.consentFormUrl || "",
        patientId: patient.patient_id || patient.patientId || generatePatientId(),
        medicalHistory: getHistoryString(patient.medicalHistories || patient.medical_histories || patient.medicalHistory),
        allergies: getAllergiesString(patient.allergies),
        dentalFiles: (patient.dentalFiles || patient.dental_files || []).map((file: any) => {
          if (typeof file === "string") return { url: file, name: file.split('/').pop() || "" };
          return {
            id: file.id || file.file_id || undefined,
            name: file.name || file.file_name || "",
            url: file.url || file.image_url || file.file_url || file.path || "",
            type: file.type || file.mime_type || file.file_type || ""
          };
        }),
        pastDentalHistory: patient.past_dental_history || patient.pastDentalHistory || "",
        previousTreatments: (patient.previous_treatments || patient.previousTreatments || []).map((t: any) => typeof t === 'object' ? (t.treatment_name || t.name || t.id || '') : t),
        previousDoctorName: patient.previous_doctor_name || patient.previousDoctorName || "",
        previousClinicName: patient.clinic_name || patient.previousClinicName || "",
        previousDoctorPhone: patient.doctor_phone || patient.previousDoctorPhone || "",
        previousClinicAddress: patient.clinic_address || patient.previousClinicAddress || "",
        previousReason: patient.reason_for_treatment || patient.previousReason || "",
        emergencyName: patient.emergency_contact_name || patient.emergencyName || "",
        emergencyContact: patient.emergency_contact_phone || patient.emergencyContact || "",
        emergencyRelation: patient.emergency_contact_relation || patient.emergencyRelation || "",
        bloodGroup: REVERSE_BLOOD_GROUP_MAP[patient.blood_group] || patient.blood_group || patient.bloodGroup || "",
        maritalStatus: patient.marital_status ? patient.marital_status.toLowerCase() : (patient.maritalStatus ? patient.maritalStatus.toLowerCase() : ""),
        referredBy: patient.referred_by || patient.referredBy || "",
        category: patient.patient_category ? patient.patient_category.toLowerCase() : (patient.category || "regular"),
        defaultDiscount: patient.discount_percentage !== undefined ? patient.discount_percentage : (patient.defaultDiscount !== undefined ? patient.defaultDiscount : 0),
        isFOC: patient.is_foc || patient.isFOC || false,
        habit: patient.habits || patient.habit || "",
        relation: patient.relation_type || patient.relationType || patient.relation || "",
      };

      for (const [k, v] of Object.entries(merged)) {
        if (schemaKeys.includes(k)) (schemaUpdates as any)[k] = v;
        else (extraUpdates as any)[k] = v;
      }
      Object.entries(schemaUpdates).forEach(([k, v]) =>
        form.setValue(k as keyof PatientFormData, v as any),
      );
      if (Object.keys(extraUpdates).length)
        setExtraData((prev) => ({ ...prev, ...extraUpdates }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient]);

  useEffect(() => {
    const patientId = form.watch("patientId");
    if (!form.getValues("barcode") && patientId) {
      form.setValue("barcode", generateBarcode(patientId));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.watch("patientId")]);

  const rawSearchPhone = form.watch("phone")?.trim() || "";
  const searchCountryCode = form.watch("country_code")?.trim() || "+91";
  const rawSearchName = form.watch("name")?.trim() || "";
  const debouncedSearchPhone = useDebounce(rawSearchPhone, 400);
  const debouncedSearchName = useDebounce(rawSearchName, 400);
  const phoneToSearch = debouncedSearchPhone.length >= 7 ? debouncedSearchPhone : "";
  // A 3+ char name alone is enough to look a member up — previously this
  // required a phone too, so typing just a name never found a match.
  const searchName = debouncedSearchName.length >= 3 ? debouncedSearchName : "";
  const { data: checkEmployeeResponse } = useCheckEmployeeQuery(phoneToSearch, searchName, searchCountryCode);

  // Corporate Lookup logic using API
  useEffect(() => {
    // We get response wrapped in responseObject.data
    const data = (checkEmployeeResponse as any)?.responseObject?.data || (checkEmployeeResponse as any)?.data || checkEmployeeResponse;
    const emp = data?.employee || data?.member || (data?.is_member === undefined && data?.is_employee === undefined && Object.keys(data || {}).length > 0 ? data : null);
    const isEmployee = data?.is_employee ?? data?.is_member ?? !!emp;

    if ((phoneToSearch || searchName) && emp && isEmployee && !emp.error && Object.keys(emp).length > 0) {
      setMatchedCorporateEmp(emp);
    } else {
      setMatchedCorporateEmp(null);
    }
  }, [checkEmployeeResponse, phoneToSearch, searchName]);

  const acceptCorporateEmployee = () => {
    if (!matchedCorporateEmp) return;
    const emp = matchedCorporateEmp;
    
    if (emp.name || emp.full_name) form.setValue("name", emp.name || emp.full_name);
    if (emp.gender) form.setValue("gender", emp.gender.toLowerCase());
    if (emp.date_of_birth) form.setValue("dateOfBirth", emp.date_of_birth.split("T")[0]);
    if (emp.designation) form.setValue("occupation", emp.designation);
    if (emp.email) form.setValue("email", emp.email);
    if (emp.phone) form.setValue("phone", emp.phone);
    if (emp.country_code || emp.countryCode) {
      form.setValue("country_code", emp.country_code || emp.countryCode);
    }
    
    const plan = emp.corporate_plan || emp.membership || {};
    // Only default to "membership" when the match actually carries an active
    // plan/enrollment — a member whose plan was cancelled still matches by
    // phone/name, but should register as a regular patient, not membership.
    const hasActivePlan = !!(emp.corporate_plan || emp.membership);

    setExtraData((prev) => ({
      ...prev,
      category: hasActivePlan ? "membership" : "regular",
      // Same reasoning as category — don't carry over a stale plan id from a
      // cancelled enrollment, or the Patient Category dropdown re-locks to
      // "Membership" via its own corporatePlanId check.
      corporatePlanId: hasActivePlan
        ? (plan.plan_id || plan.id || emp.corporate_plan_id || emp.corporatePlanId || emp.company_id)
        : undefined,
      corporatePlanName: plan.plan_name || emp.company_name || emp.companyName || "Corporate Plan",
      corporatePlanCode: hasActivePlan ? plan.plan_code || undefined : undefined,
      corporateMemberId: emp.id || emp.emp_id || emp.employee_id || emp.employeeId,
    }));
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const val =
      type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    const schemaKeys = Object.keys(patientSchema.shape);
    if (schemaKeys.includes(name)) {
      form.setValue(name as keyof PatientFormData, val as any, {
        shouldValidate: true,
      });
    } else {
      setExtraData((prev) => ({ ...prev, [name]: val }));
    }
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const n = { ...prev };
        delete n[name];
        return n;
      });
    }
  };

  const validateStep = (stepNumber: number) => {
    const errors: { [key: string]: string } = {};
    if (stepNumber === 1) {
      if (!form.getValues("name")?.trim()) errors.name = "Name is required";
      const phoneVal = form.getValues("phone")?.trim();
      if (!phoneVal) {
        errors.phone = "Phone number is required";
      }
      const email = form.getValues("email");
      if (email && !/\S+@\S+\.\S+/.test(email))
        errors.email = "Please enter a valid email address";
      if (isFamilyMember) {
        const relation = form.getValues("relation")?.trim();
        if (!relation) errors.relation = "Relation is required";
      }
    }
    if (stepNumber === 2) {
      // Previous Dentist Details validation removed as per request
    }
    if (stepNumber === 3) {
      // Signature is optional as per request
    }
    return errors;
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const modalContainers = document.querySelectorAll(".overflow-y-auto");
    modalContainers.forEach((el) => {
      el.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  const handleNext = (step: number, setStep: (s: number) => void) => {
    const errors = validateStep(step);
    setValidationErrors(errors);
    if (Object.keys(errors).length === 0) {
      setStep(step + 1);
      setTimeout(scrollToTop, 50);
    } else {
      const firstError = Object.values(errors)[0];
      toast.error(firstError);
      setTimeout(scrollToTop, 50);
    }
  };

  const handlePrevious = (step: number, setStep: (s: number) => void) => {
    setStep(step - 1);
    setTimeout(scrollToTop, 50);
  };

  const applyCustomRelation = () => {
    const customRelation = form.getValues("customRelation") ?? "";
    if (customRelation.trim()) {
      form.setValue("relation", customRelation);
      form.setValue("customRelation", "");
    }
  };

  const handleCustomRelation = (value: string) => {
    form.setValue("customRelation", value);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Profile picture size cannot exceed 2MB.");
        e.target.value = "";
        return;
      }
      setExtraData((prev) => ({ ...prev, rawAvatarFile: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        form.setValue("avatar", reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConsentFormUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
      const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
      const isInvalid = !allowedExtensions.includes(fileExt) || file.type === 'image/svg+xml' || fileExt === 'svg';

      if (isInvalid) {
        toast.error("Unsupported file type. Only JPG, JPEG, PNG, WEBP, and PDF files are allowed.");
        e.target.value = "";
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Consent form size cannot exceed 5MB.");
        e.target.value = "";
        return;
      }
      setExtraData((prev) => ({ ...prev, rawConsentFormFile: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setExtraData((prev) => ({ ...prev, consentFormUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDentalFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles: File[] = [];

    for (const file of files) {
      const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
      const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
      const isInvalid = !allowedExtensions.includes(fileExt) || file.type === 'image/svg+xml' || fileExt === 'svg';

      if (isInvalid) {
        toast.error(`Unsupported file type for "${file.name}". Only JPG, JPEG, PNG, WEBP, and PDF files are allowed.`);
      } else if (file.size > 5 * 1024 * 1024) {
        toast.error(`File "${file.name}" exceeds the 5MB limit and was not uploaded.`);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    setExtraData((prev) => ({
      ...prev,
      rawDentalFiles: [...(prev.rawDentalFiles || []), ...validFiles],
    }));

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const current = form.getValues("dentalFiles") ?? [];
        form.setValue("dentalFiles", [
          ...current,
          { name: file.name, type: file.type, data: reader.result },
        ]);
      };
      reader.readAsDataURL(file);
    });

    e.target.value = ""; // Clear input
  };

  return {
    formData,
    setFormData,
    loading,
    setLoading,
    validationErrors,
    isFamilyMember,
    matchedCorporateEmp,
    acceptCorporateEmployee,
    handleChange,
    handleNext,
    handlePrevious,
    applyCustomRelation,
    handleCustomRelation,
    handleImageUpload,
    handleConsentFormUpload,
    handleDentalFilesUpload,
  };
};
