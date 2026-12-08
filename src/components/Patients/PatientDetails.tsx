/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeSafe } from "@/utils/sanitizeHtml";
import { useState } from "react";
import {
  User,
  Calendar,
  Stethoscope,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  Download,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  QrCode,
  Pill,
  FileText,
  Heart,
  CreditCard,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { Modal, Button, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { OverviewTab } from "./PatientDetails/OverviewTab";
import {
  MedicalInfoTab,
  AppointmentsTab,
  TreatmentsTab,
  BillingTab,
  PrescriptionsTab,
  DocumentsTab,
  FamilyTab,
} from "./PatientDetails/TabComponents";
import { PrivacyConsentTab } from "./PatientDetails/PrivacyConsentTab";
import { PrescriptionPrintModal } from "./PatientDetails/PrescriptionPrintModal";
import { translations } from "./PatientDetails/translateUtils";
import {
  getPrescriptionHTML,
  getBarcodeHTML,
} from "./PatientDetails/PrintTemplates";
import { usePatientAppointmentHistoryQuery } from "../../hooks/patients/usePatientAppointmentHistoryQuery";
import { usePatientFamilyTreeQuery } from "../../hooks/patients/usePatientFamilyTreeQuery";
import { usePatientPrescriptionsQuery } from "../../hooks/patients/usePatientPrescriptionsQuery";
import { useTreatmentPlansQuery } from "../../hooks/treatment/useTreatmentPlansQuery";
import { toTitleCase } from "@/utils/stringUtils";
import { toUiTreatment } from "../../utils/treatmentPlanUtils";
import { useInvoicesQuery } from "../../hooks/billing/useInvoicesQuery";

interface PatientDetailsProps {
  patient: any;
  familyMembers: any[];
  appointments: any[];
  treatments: any[];
  invoices: any[];
  onClose: () => void;
  onSendReminder: (patientId: string, amount: number) => void;
  onExport?: (patientId: string) => void;
}

export function PatientDetails({
  patient,
  onClose,
  familyMembers = [],
  appointments = [],
  treatments = [],
  invoices = [],
  onSendReminder = () => { },
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onExport = () => { },
}: PatientDetailsProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [printLanguage, setPrintLanguage] = useState<"en" | "gu">("en");
  const [customSections, setCustomSections] = useState<any[]>([]);
  const [previewData, setPreviewData] = useState({
    bp: "",
    height: "",
    weight: "",
    bmi: "",
    complaints: "",
    diagnosis: "",
    advice: "",
    tests: "",
    nextVisit: "",
  });

  if (!patient) return null;

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: historyData } = usePatientAppointmentHistoryQuery(patient?.id || "");
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: familyTreeData } = usePatientFamilyTreeQuery(patient?.id || "");
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: prescriptionsData, isLoading: isPrescriptionsLoading } = usePatientPrescriptionsQuery(patient?.id || "");
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { data: treatmentsData } = useTreatmentPlansQuery(
    { all: true, filters: { patientId: [patient?.id || ""] } },
    { enabled: !!patient?.id, refetchOnMount: 'always' }
  );

  // eslint-disable-next-line react-hooks/rules-of-hooks, @typescript-eslint/no-unused-vars
  const { data: invoicesData, isLoading: isInvoicesLoading } = useInvoicesQuery(
    { filters: { patient_id: [patient?.id || ""] } },
    { enabled: !!patient?.id, refetchOnMount: 'always' }
  );

  const rawPrescriptions =
    prescriptionsData?.responseObject?.data?.prescriptions ||
    prescriptionsData?.data?.prescriptions ||
    (Array.isArray(prescriptionsData?.responseObject?.data) ? prescriptionsData.responseObject.data : null) ||
    (Array.isArray(prescriptionsData?.data) ? prescriptionsData.data : null) ||
    prescriptionsData?.prescriptions ||
    (Array.isArray(prescriptionsData) ? prescriptionsData : []);

  // Extract family members from API response
  const apiData = familyTreeData?.responseObject?.data || familyTreeData?.data;

  let allFamilyMembers: any[] = [];
  if (apiData) {
    if (apiData.primary) {
      allFamilyMembers.push(apiData.primary);
    }
    if (Array.isArray(apiData.dependents)) {
      allFamilyMembers = [...allFamilyMembers, ...apiData.dependents];
    }
  }

  // Filter out the current patient so they don't see themselves in their own family list
  const otherFamilyMembers = allFamilyMembers.filter((m: any) => m.id !== patient.id);

  const resolvedFamilyMembers = (otherFamilyMembers.length > 0 || apiData)
    ? otherFamilyMembers.map((m: any) => ({
      id: m.id,
      patientCode: m.patient_code || m.patientCode || m.id,
      name: m.name,
      // If it's the primary patient, we label them as PRIMARY, otherwise use their relation
      relation: m.id === apiData?.primary?.id
        ? "PRIMARY"
        : (m.relation_type || m.relation || m.relationship || "Family"),
      countryCode: m.country_code || m.countryCode || "",
      phone: m.phone,
      email: m.email,
      dateOfBirth: m.date_of_birth || m.dateOfBirth || m.dob,
      gender: m.gender,
      bloodGroup: m.blood_group || m.bloodGroup,
      status: m.is_active ? "active" : "inactive",
      lastVisit: m.last_visit_date || m.lastVisit || null,
      totalVisits: m.total_visits || 0,
      profilePicture: m.profile_picture_url || null,
      address: m.address || null,
      occupation: m.occupation || null,
      maritalStatus: m.marital_status || m.maritalStatus || null,
      referredBy: m.referred_by || m.referredBy || null,
      habits: m.habits || null,
    }))
    : familyMembers;

  const formatAppointmentDate = (dateVal?: string | number | Date) => {
    if (!dateVal) return "—";
    try {
      const d = new Date(dateVal);
      return !isNaN(d.getTime())
        ? d.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        : String(dateVal);
    } catch {
      return String(dateVal);
    }
  };

  const localPatientAppointments = appointments.filter(
    (a) => a.patientId === patient.id || a.patientPhone === patient.phone,
  );

  let patientAppointments = localPatientAppointments;
  if (historyData) {
    // Navigate the exact API structure: responseObject.data.history[]
    const rawAppointments: any[] =
      historyData?.responseObject?.data?.history ||
      historyData?.data?.history ||
      historyData?.history ||
      (Array.isArray(historyData) ? historyData : []);

    if (rawAppointments.length > 0) {
      patientAppointments = rawAppointments.map((a: any) => {
        const dateVal = a.date_ist || a.date;
        const formattedDate = formatAppointmentDate(dateVal);

        let timeStr = a.start_time_ist || a.time || a.start_time || "";
        if (timeStr) {
          if (timeStr.includes("T")) {
            try {
              timeStr = new Date(timeStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } catch { /* intentionally empty */ }
          } else if (timeStr.match(/^\d{2}:\d{2}$/) || timeStr.match(/^\d{2}:\d{2}:\d{2}$/)) {
            try {
              const [h, m] = timeStr.split(":");
              let hr = parseInt(h, 10);
              const ampm = hr >= 12 ? "PM" : "AM";
              hr = hr % 12 || 12;
              timeStr = `${String(hr).padStart(2, '0')}:${m} ${ampm}`;
            } catch { /* intentionally empty */ }
          }
        }

        const doctorName =
          a.personalProfile?.staff?.name ||
          a.doctorName ||
          a.doctor_name ||
          a.doctor ||
          "Assigned Doctor";

        return {
          id: a.id,
          treatmentType: a.specific_treatment || a.treatmentType || a.type || "General Checkup",
          type: a.type || a.treatmentType,
          date: formattedDate,
          time: timeStr,
          doctorName,
          doctor: doctorName,
          status: (a.status || "scheduled").toLowerCase().replace(/_/g, '-'),
          cost: a.treatment_cost || a.cost || 0,
          concern: a.concern || "",
          notes: a.notes || "",
          duration: a.duration || 15,
        };
      });
    } else if (historyData?.responseObject?.data) {
      // API returned a valid response with empty history
      patientAppointments = [];
    }
  }

  let patientTreatments = treatments.filter(
    (t) => t.patientId === patient.id,
  );

  if (treatmentsData?.data) {
    const rawData = Array.isArray(treatmentsData.data) ? treatmentsData.data : (treatmentsData.data as any).data || [];
    if (Array.isArray(rawData) && rawData.length > 0) {
      // This endpoint returns one row per patient with the actual treatment
      // plans nested under `treatment_plan` (procedure/tooth/cost/doctor all
      // live there, not on the outer patient-summary row) — flatten to one
      // UI treatment per nested plan, carrying the patient's name/code along
      // for display. Older/other API shapes that already return flat plan
      // rows (no `treatment_plan` array) are passed through unchanged.
      patientTreatments = rawData.flatMap((row, rowIndex) => {
        const nestedPlans = Array.isArray(row.treatment_plan)
          ? row.treatment_plan
          : null;
        if (!nestedPlans) return [toUiTreatment(row)];

        return nestedPlans.map((plan, planIndex: number) =>
          toUiTreatment({
            ...plan,
            id: plan.id || `${row.id || rowIndex}-${planIndex}`,
            patient_id: row.id,
            patient_code: row.patient_code,
            // `patient_name` (not `name`) — `name` doubles as the procedure
            // fallback in normalizeProcedure, and this nested plan object has
            // no procedure field of its own, so merging the patient's name in
            // as `name` would make it show up as the "procedure" instead.
            patient_name: row.name,
            phone: row.phone,
          }),
        );
      });
    }
  }

  const fetchedInvoices = invoicesData?.data?.invoices || invoicesData?.invoices || invoicesData?.data?.data || [];
  const patientInvoices = fetchedInvoices.length > 0
    ? fetchedInvoices
    : invoices.filter((inv) => inv.patientId === patient.id);

  const isIncompletePatient = (!patient.gender && !patient.dateOfBirth) || patient.is_direct || patient.status === "incomplete";

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
      case "paid":
        return "bg-green-100 text-green-800";
      case "pending":
      case "scheduled":
        return "bg-yellow-100 text-yellow-800";
      case "in-progress":
        return "bg-primary/10 text-primary";
      default:
        return "bg-muted text-foreground";
    }
  };

  const handleSendReminder = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    onSendReminder(patient.id, patient.outstandingBalance);
    setLoading(false);
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handlePrintBarcode = () => {
    const win = window.open("", "_blank");
    if (win) {
      writeSafe(win, getBarcodeHTML(patient));
      win.document.close();
      win.print();
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleOpenPrintModal = (record?: any) => {
    const latest = record || rawPrescriptions?.[0];
    if (latest) {
      setPreviewData({
        ...previewData,
        bp: latest.vitals?.bp || "",
        height: latest.vitals?.height || "",
        weight: latest.vitals?.weight || "",
        complaints: latest.observations || latest.treatment || latest.procedure || "",
        diagnosis: latest.diagnosis || "General Consultation",
        advice: latest.consultationNotes || latest.instructions || "",
      });
    }
    setShowPrintPreview(true);
  };

  const handleGeneratePrint = async () => {
    const t = translations[printLanguage];
    const win = window.open("", "_blank");
    if (win) {
      writeSafe(win, 
        getPrescriptionHTML({
          t,
          localizedClinicName: "Opal Smiles Dental Studio",
          localizedDoctorName: "",
          localizedDoctorDegrees: "",
          localizedPatientName: toTitleCase(patient.name),
          previewData,
          localizedGender: patient.gender,
          localizedData: previewData,
          historyContent: "",
          customContent: "",
          printLanguage,
          patientId: patient.id,
        }),
      );
      win.document.close();
      setTimeout(() => {
        win.print();
        win.close();
      }, 500);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: User },
    { id: "medical", label: "Medical Info", icon: Heart },
    { id: "appointments", label: "Appointments", icon: Calendar },
    { id: "treatments", label: "Treatments", icon: Stethoscope },
    { id: "prescriptions", label: "Prescriptions", icon: Pill },
    { id: "billing", label: "Billing", icon: CreditCard },
    { id: "documents", label: "Documents", icon: FileText },
    { id: "family", label: "Family", icon: User },
    { id: "privacy", label: "Privacy & Consent", icon: ShieldCheck },
  ];

  return (
    <Modal
      title={toTitleCase(patient.name)}
      subtitle={`Patient Code: ${patient.patient_code || patient.patientCode || patient.id} • Registered ${new Date(patient.created_at || patient.createdAt || Date.now()).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`}
      onClose={onClose}
      size="5xl"
      icon={
        patient.avatar ? (
          <img
            src={patient.avatar}
            className="w-full h-full object-cover rounded-xl"
          />
        ) : (
          <User className="w-5 h-5 text-primary" />
        )
      }
      footer={
        <div className="flex justify-between items-center w-full">
          <div className="flex gap-2">
            {/* <Button
              onClick={() => onExport?.(patient.id)}
              className="bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/10"
            >
              <Download className="w-4 h-4 mr-2" /> Export All Data
            </Button> */}
            {/* <Button
              onClick={handlePrintBarcode}
              className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/10"
            >
              <QrCode className="w-4 h-4 mr-2" /> Generate Barcode
            </Button> */}
          </div>
          <Button
            variant="outline"
            onClick={onClose}
            className="font-bold uppercase tracking-wider text-xs"
          >
            Close Profile
          </Button>
        </div>
      }
    >
      {isIncompletePatient && (
        <div className="bg-orange-500/10 border-2 border-orange-500/20 text-orange-600 rounded-xl p-3 mb-6 flex items-start gap-3 animate-pulse">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold uppercase tracking-wide">Incomplete Patient Profile</p>
            <p className="text-xs font-medium mt-1">This patient was created quickly during consultation. Please complete their registration form to unlock all features.</p>
          </div>
        </div>
      )}
      <div className="space-y-8">
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <Tabs value={activeTab} onValueChange={(val: any) => setActiveTab(val)}>
          <TabsList className="w-full h-auto justify-start flex-wrap gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="min-h-[60vh] mt-6">
            <TabsContent value="overview" className="m-0 focus-visible:outline-none">
              <OverviewTab
                patient={patient}
                patientAppointments={patientAppointments}
              />
            </TabsContent>
            <TabsContent value="medical" className="m-0 focus-visible:outline-none">
              <MedicalInfoTab patient={patient} />
            </TabsContent>
            <TabsContent value="appointments" className="m-0 focus-visible:outline-none">
              <AppointmentsTab
                patientAppointments={patientAppointments}
                getStatusColor={getStatusColor}
              />
            </TabsContent>
            <TabsContent value="treatments" className="m-0 focus-visible:outline-none">
              <TreatmentsTab patientTreatments={patientTreatments} />
            </TabsContent>
            <TabsContent value="billing" className="m-0 focus-visible:outline-none">
              <BillingTab
                patient={patient}
                patientInvoices={patientInvoices}
                getStatusColor={getStatusColor}
                handleSendReminder={handleSendReminder}
              />
            </TabsContent>
            <TabsContent value="prescriptions" className="m-0 focus-visible:outline-none">
              {isPrescriptionsLoading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border">
                  <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-3" />
                  <p className="text-sm text-muted-foreground font-semibold">Loading prescriptions...</p>
                </div>
              ) : (
                <PrescriptionsTab
                  patient={{ ...patient, prescriptionHistory: rawPrescriptions }}
                />
              )}
            </TabsContent>
            <TabsContent value="documents" className="m-0 focus-visible:outline-none">
              <DocumentsTab patient={patient} loading={loading} />
            </TabsContent>
            <TabsContent value="family" className="m-0 focus-visible:outline-none">
              <FamilyTab familyMembers={resolvedFamilyMembers} />
            </TabsContent>
            <TabsContent value="privacy" className="m-0 focus-visible:outline-none">
              <PrivacyConsentTab patient={patient} />
            </TabsContent>
          </div>
        </Tabs>
      </div>

      <PrescriptionPrintModal
        show={showPrintPreview}
        onClose={() => setShowPrintPreview(false)}
        printLanguage={printLanguage}
        setPrintLanguage={setPrintLanguage}
        previewData={previewData}
        setPreviewData={setPreviewData}
        customSections={customSections}
        setCustomSections={setCustomSections}
        onPrint={handleGeneratePrint}
      />
    </Modal>
  );
}
