/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeSafe } from "@/utils/sanitizeHtml";
import React from "react";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { User, Phone, Heart, ClipboardCheck, CheckCircle, ShieldCheck } from "lucide-react";
import { calculateAge } from "./utils";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useMedicalHistoriesQuery } from "../../../hooks/patients/useMedicalHistoriesQuery";
import { useAllergiesQuery } from "../../../hooks/patients/useAllergiesQuery";
import { getFileUrl } from "../../../services/apiClient";
import { formatPhoneWithCountryCode } from "@/utils/phoneUtils";

const isMinorDob = (dob: string): boolean => {
  const age = calculateAge(dob);
  return age > 0 && age < 18;
};

interface Step4Props {
  formData: any;
  isCheckIn?: boolean;
  corporatePlans?: any[];
}

const DentalFileThumbnail: React.FC<{ file: any; index: number }> = ({ file, index }) => {
  const [failed, setFailed] = React.useState(false);
  const src = file.data || file.url || file;
  const isImage = typeof src === 'string' && (src.startsWith('data:image/') || src.match(/\.(jpeg|jpg|gif|png|webp)$/i));

  const handleOpen = () => {
    if (!src) return;
    if (typeof src === 'string' && src.startsWith('data:')) {
      const win = window.open();
      if (win) {
        writeSafe(win, `
          <!DOCTYPE html>
          <html>
            <head>
              <title>${file.name || "Clinical Image Preview"}</title>
              <style>
                body { margin: 0; background: #0b0f19; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui, sans-serif; }
                img { max-width: 95vw; max-height: 95vh; object-fit: contain; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border-radius: 8px; }
              </style>
            </head>
            <body>
              <img src="${src}" alt="${file.name || "Preview"}" />
            </body>
          </html>
        `);
        win.document.close();
      }
    } else if (typeof src === 'string') {
      window.open(src, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div
      onClick={handleOpen}
      className="relative border border-secondary rounded-lg overflow-hidden h-16 bg-background flex items-center justify-center group shadow-sm cursor-pointer hover:shadow-md transition-shadow"
      title={file.name || "Click to open image in new tab"}
    >
      {isImage && !failed ? (
        <img
          src={src}
          alt={file.name || `Dental File ${index + 1}`}
          className="w-full h-full object-cover animate-in fade-in duration-200"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-1 text-center animate-in fade-in duration-200">
          <ClipboardCheck className="w-5 h-5 text-primary/40 mb-0.5" />
          {failed && (
            <span className="text-[7px] text-destructive font-bold uppercase tracking-wider">
              Load Failed
            </span>
          )}
        </div>
      )}
      <span className="absolute bottom-0 inset-x-0 bg-black/70 text-white text-[8px] truncate px-1 text-center py-0.5 opacity-0 group-hover:opacity-100 transition-opacity font-semibold">
        {file.name || `File ${index + 1}`}
      </span>
    </div>
  );
};

export const Step4Review: React.FC<Step4Props> = ({ formData, isCheckIn, corporatePlans = [] }) => {
  const { data: rawMedicalHistories } = useMedicalHistoriesQuery({ staleTime: 0 });
  const { data: rawAllergies } = useAllergiesQuery({ staleTime: 0 });

  const matchedCorporatePlan = corporatePlans.find(
    (p: any) => p.id === formData.corporatePlanId,
  );
  const planCode =
    formData.corporatePlanCode ||
    matchedCorporatePlan?.plan_code ||
    matchedCorporatePlan?.code;

  const extractList = (data: any) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data && Array.isArray((data as any).all)) return (data as any).all;
    if (data && Array.isArray((data as any).data?.all)) return (data as any).data.all;
    if (data && Array.isArray((data as any).data)) return (data as any).data;
    if (data && Array.isArray((data as any).responseObject?.data?.all)) return (data as any).responseObject.data.all;
    if (data && Array.isArray((data as any).responseObject?.data)) return (data as any).responseObject.data;
    if (data?.allergies && Array.isArray(data.allergies)) return data.allergies;
    if (data?.history && Array.isArray(data.history)) return data.history;
    if (data?.medicalHistories && Array.isArray(data.medicalHistories)) return data.medicalHistories;
    return [];
  };

  const getAllergyName = (id: string) => {
    const list = extractList(rawAllergies);
    const found = list.find((a: any) => a.id === id);
    return found ? (found.allergy_name || found.name || id) : id;
  };

  const getMedicalHistoryName = (id: string) => {
    const list = extractList(rawMedicalHistories);
    const found = list.find((m: any) => m.id === id);
    return found ? (found.name || found.history_name || id) : id;
  };

  return (
    <div className="space-y-4">
      <div className="text-center mb-3">
        <div className="w-24 h-24 bg-gradient-to-r from-secondary to-ternary/20 rounded-full flex items-center justify-center mx-auto mb-2 overflow-hidden border-4 border-white shadow-lg">
          {formData.avatar ? (
            <img
              src={formData.avatar}
              alt="Patient Profile"
              className="w-full h-full object-cover rounded-full"
            />
          ) : (
            <User className="w-12 h-12 text-primary" />
          )}
        </div>
        <h3 className="text-xl font-bold text-foreground">
          {isCheckIn ? "Verify & Confirm Check-in" : "Review & Finalize"}
        </h3>
        <p className="text-sm text-muted-foreground">
          {isCheckIn
            ? "Review patient history and details before checking in"
            : "Please review all information before saving"}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <Card className="border-secondary bg-card shadow-sm overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-bold text-foreground flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Patient Personal Details
              </h4>
              {isCheckIn && formData.patientId && (
                <Badge
                  variant="secondary"
                  className="bg-primary/10 text-primary font-bold"
                >
                  {formData.patientId}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Full Name
                </span>
                <p className="font-semibold text-foreground truncate block" title={formData.name}>{formData.name}</p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Phone Number
                </span>
                <p className="font-semibold text-foreground flex items-center gap-2 truncate block" title={formData.phone}>
                  {formatPhoneWithCountryCode(formData.phone, formData.country_code)}
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Email Address
                </span>
                <p className="font-semibold text-foreground truncate block" title={formData.email || "N/A"}>
                  {formData.email || "N/A"}
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Gender / Age
                </span>
                <p className="font-semibold text-foreground capitalize truncate block" title={`${formData.gender || "N/A"} / ${calculateAge(formData.dateOfBirth)}Y`}>
                  {formData.gender || "N/A"} /{" "}
                  {calculateAge(formData.dateOfBirth)}Y
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Blood Group
                </span>
                <p className="font-semibold text-foreground truncate block" title={formData.bloodGroup || "Not provided"}>
                  {formData.bloodGroup || "Not provided"}
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Marital Status
                </span>
                <p className="font-semibold text-foreground capitalize truncate block" title={formData.maritalStatus || "N/A"}>
                  {formData.maritalStatus || "N/A"}
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Occupation
                </span>
                <p className="font-semibold text-foreground truncate block" title={formData.occupation || "N/A"}>
                  {formData.occupation || "N/A"}
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                  Referred By
                </span>
                <p className="font-semibold text-foreground truncate block" title={formData.referredBy || "N/A"}>
                  {formData.referredBy || "N/A"}
                </p>
              </div>

              <div className="col-span-2 space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
                  Residential Address
                </span>
                <p className="font-semibold text-foreground text-sm line-clamp-2" title={formData.address}>
                  {formData.address || "N/A"}
                </p>
              </div>
              <div className="col-span-2 p-3 bg-secondary/20 border border-secondary rounded-xl">
                <span className="text-[10px] font-bold text-primary/60 uppercase tracking-widest block mb-1">
                  Emergency Contact
                </span>
                <p className="font-bold text-foreground text-sm">
                  {formData.emergencyName ? (
                    <>
                      {formData.emergencyName}
                      {formData.emergencyRelation ? ` (${formData.emergencyRelation})` : ""}
                    </>
                  ) : (
                    formData.emergencyRelation || "Not provided"
                  )}
                </p>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <Phone className="w-3 h-3" />{" "}
                  {formData.emergencyContact || "Not provided"}
                </p>
              </div>

              {formData.category === 'membership' || formData.corporatePlanId ? (
                <div className="col-span-2 p-3 bg-primary/10 border border-primary/20 rounded-xl">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-widest block mb-1 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Enrolling in Corporate/Membership Plan
                  </span>
                  <p className="font-bold text-foreground text-sm">
                    {formData.corporatePlanName || matchedCorporatePlan?.name || "Corporate Plan"}
                  </p>
                  {planCode && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Plan Code: {planCode}
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Previous Dentist Card moved to Left Column */}
        <Card className="border-secondary bg-card shadow-sm overflow-hidden">
            <CardContent className="p-3 md:p-4">
              <h4 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Previous Dentist / Doctor Details
              </h4>
              {formData.previousDoctorName || formData.previousClinicName || formData.previousClinicAddress ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <div className="space-y-1 min-w-0">
                      <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                        Doctor Name
                      </span>
                      <p className="font-semibold text-foreground text-sm truncate block" title={formData.previousDoctorName ? `Dr. ${formData.previousDoctorName}` : "—"}>
                        {formData.previousDoctorName ? `Dr. ${formData.previousDoctorName}` : "—"}
                      </p>
                    </div>
                    <div className="space-y-1 min-w-0">
                      <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                        Clinic Name
                      </span>
                      <p className="font-semibold text-foreground text-sm truncate block" title={formData.previousClinicName || "—"}>
                        {formData.previousClinicName || "—"}
                      </p>
                    </div>
                    <div className="space-y-1 min-w-0">
                      <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                        Doctor Phone
                      </span>
                      <p className="font-semibold text-foreground text-sm truncate block" title={formData.previousDoctorPhone || "—"}>
                        {formData.previousDoctorPhone || "—"}
                      </p>
                    </div>
                    <div className="space-y-1 min-w-0">
                      <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block truncate">
                        Last Visit Date
                      </span>
                      <p className="font-semibold text-foreground text-sm truncate block" title={formData.previousLastVisitDate || "—"}>
                        {formData.previousLastVisitDate || "—"}
                      </p>
                    </div>
                    <div className="col-span-2 space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
                        Clinic Address
                      </span>
                      <p className="font-semibold text-foreground text-sm line-clamp-2" title={formData.previousClinicAddress}>
                        {formData.previousClinicAddress || "—"}
                      </p>
                    </div>


                    {formData.previousTreatments?.length > 0 && (
                      <div className="col-span-2 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest block mb-1">
                          Previous Treatments
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {formData.previousTreatments.map((t: string) => (
                            <Badge key={t} variant="secondary" className="text-[9px] px-2 py-0 bg-muted text-muted-foreground">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground/60 italic">
                  No previous dentist details provided
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="border-secondary bg-card shadow-sm overflow-hidden">
            <CardContent className="p-3 md:p-4">
              <h4 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
                <Heart className="w-4 h-4 text-destructive" />
                Medical Status
              </h4>
              <div className="space-y-3">
                <div className="p-3 bg-primary/5 border border-primary/10 rounded-xl">
                  <span className="text-[10px] font-bold text-primary/60 uppercase tracking-widest block mb-1">
                    Medical Conditions
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {formData.medicalHistory &&
                    formData.medicalHistory
                      .split("\n")
                      .filter((m: string) => m.trim()).length > 0 ? (
                      formData.medicalHistory
                        .split("\n")
                        .filter((m: string) => m.trim())
                        .map((m: string) => (
                          <Badge
                            key={m}
                            variant="default"
                            className="text-[10px] px-2 py-0 bg-primary/20 text-primary hover:bg-primary/30"
                          >
                            {getMedicalHistoryName(m)}
                          </Badge>
                        ))
                    ) : (
                      <span className="text-xs text-muted-foreground/60">
                        None reported
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-destructive/5 border border-destructive/10 rounded-xl">
                  <span className="text-[10px] font-bold text-destructive/60 uppercase tracking-widest block mb-1">
                    Allergies
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {formData.allergies &&
                    formData.allergies
                      .split("\n")
                      .filter((a: string) => a.trim()).length > 0 ? (
                      formData.allergies
                        .split("\n")
                        .filter((a: string) => a.trim())
                        .map((a: string) => (
                          <Badge
                            key={a}
                            variant="destructive"
                            className="text-[10px] px-2 py-0"
                          >
                            {getAllergyName(a)}
                          </Badge>
                        ))
                    ) : (
                      <span className="text-xs text-muted-foreground/60">
                        None reported
                      </span>
                    )}
                  </div>
                  {formData.allergyOther && (
                    <div className="mt-3 pt-2 border-t border-destructive/10">
                      <span className="text-[10px] font-bold text-destructive/60 uppercase tracking-widest block mb-1">
                        Other Allergies
                      </span>
                      <p className="text-sm font-medium text-foreground">{formData.allergyOther}</p>
                    </div>
                  )}
                  {formData.allergyNotes && (
                    <div className="mt-2">
                      <span className="text-[10px] font-bold text-destructive/60 uppercase tracking-widest block mb-1">
                        Notes
                      </span>
                      <p className="text-sm font-medium text-foreground">{formData.allergyNotes}</p>
                    </div>
                  )}
                </div>
                {formData.habit && (
                  <div className="p-3 bg-secondary/10 border border-secondary/20 rounded-xl mt-3">
                    <span className="text-[10px] font-bold text-secondary-foreground/60 uppercase tracking-widest block mb-1">
                      Habits
                    </span>
                    <p className="text-sm font-medium text-foreground whitespace-pre-wrap">{formData.habit}</p>
                  </div>
                )}
                {(formData.pastDentalHistory || (formData.dentalFiles && formData.dentalFiles.length > 0)) && (
                  <div className="p-4 bg-primary/5 border-2 border-primary/20 border-l-primary border-l-4 rounded-xl shadow-sm transition-all duration-300 hover:shadow-md hover:bg-primary/10">
                    {formData.pastDentalHistory && (
                      <>
                        <span className="text-[10px] font-bold text-primary uppercase tracking-widest block mb-1.5">
                          Past Dental History
                        </span>
                        <p className="text-sm text-foreground font-semibold leading-relaxed line-clamp-3" title={formData.pastDentalHistory}>
                          {formData.pastDentalHistory}
                        </p>
                      </>
                    )}
                    
                    {formData.dentalFiles && formData.dentalFiles.length > 0 && (
                      <div className={formData.pastDentalHistory ? "mt-3 pt-3 border-t border-primary/10" : ""}>
                        <span className="text-[10px] font-bold text-primary/60 uppercase tracking-widest block mb-2">
                          Uploaded Images / X-rays
                        </span>
                        <div className="grid grid-cols-4 gap-2">
                          {formData.dentalFiles.map((file: any, index: number) => (
                            <DentalFileThumbnail key={index} file={file} index={index} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>


          <Card className="border-secondary bg-card shadow-sm overflow-hidden">
            <CardContent className="p-3 md:p-4">
              <h4 className="text-base font-bold text-foreground mb-2 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-primary" />
                Declarations & Consents
              </h4>
              <div className="p-3 bg-secondary/20 border border-secondary rounded-xl mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-primary/60 uppercase tracking-widest">
                    Offline Patient Registration Form
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-[9px] font-bold border-primary/20 ${formData.consentFormUrl ? "text-primary" : "text-destructive border-destructive"}`}
                  >
                    {formData.consentFormUrl ? "ATTACHED" : "PENDING"}
                  </Badge>
                </div>
                <div className="bg-card rounded-lg p-2 border border-secondary shadow-inner min-h-[4.5rem] flex items-center justify-center">
                  {(() => {
                    const consentFormUrl = formData.consentFormUrl;
                    const isValidForm = consentFormUrl && consentFormUrl !== "null" && consentFormUrl !== "undefined" && consentFormUrl !== "";
                    
                    if (isValidForm) {
                      const finalUrl = consentFormUrl.startsWith("data:") ? consentFormUrl : getFileUrl(consentFormUrl);
                      const isPdf = typeof finalUrl === "string" && (finalUrl.toLowerCase().includes(".pdf") || finalUrl.startsWith("data:application/pdf"));
                      
                      if (isPdf) {
                         return (
                           <div className="relative w-full flex items-center justify-center py-2">
                             <div className="h-16 px-4 bg-muted/50 rounded-lg border border-border flex items-center justify-center gap-3">
                               <ClipboardCheck className="w-5 h-5 text-primary" />
                               <span className="text-sm font-semibold text-foreground">Consent Form (PDF)</span>
                             </div>
                           </div>
                         );
                      }
                      return (
                        <div className="relative w-full flex items-center justify-center">
                          <img
                            src={finalUrl}
                            alt="Consent Form"
                            className="h-16 object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                              const parent = (e.target as HTMLImageElement).parentElement;
                              if (parent) {
                                const fallback = document.createElement('p');
                                fallback.className = "text-xs text-destructive text-center py-4 font-semibold animate-in fade-in duration-200";
                                fallback.innerText = "Form image failed to load / Invalid format";
                                parent.appendChild(fallback);
                              }
                            }}
                          />
                        </div>
                      );
                    }
                    return (
                      <p className="text-xs text-destructive text-center py-4">
                        Form not attached
                      </p>
                    );
                  })()}
                </div>
              </div>

              <div className="p-3 bg-secondary/20 border border-secondary rounded-xl mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-primary/60 uppercase tracking-widest">
                    {formData.guardianSignature || isMinorDob(formData.dateOfBirth) ? "Guardian Signature" : "Patient Signature"}
                    {formData.guardianName && (formData.guardianSignature || isMinorDob(formData.dateOfBirth)) ? ` (${formData.guardianName})` : ""}
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-[9px] font-bold border-primary/20 ${formData.patientSignature || formData.guardianSignature ? "text-primary" : "text-destructive border-destructive"}`}
                  >
                    {formData.patientSignature || formData.guardianSignature ? "SIGNED" : "PENDING"}
                  </Badge>
                </div>
                <div className="bg-card rounded-lg p-2 border border-secondary shadow-inner min-h-[4.5rem] flex items-center justify-center">
                  {(() => {
                    // A signature drawn just now (data URL) wins over the saved one loaded on edit.
                    const signature = formData.guardianSignature?.startsWith("data:image")
                      ? formData.guardianSignature
                      : formData.patientSignature || formData.guardianSignature;
                    const isValidSig = signature && signature !== "null" && signature !== "undefined" && signature !== "";
                    if (isValidSig) {
                      return (
                        <div className="relative w-full flex items-center justify-center">
                          <img
                            src={signature}
                            alt="Signature"
                            className="h-16 object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                              const parent = (e.target as HTMLImageElement).parentElement;
                              if (parent) {
                                const fallback = document.createElement('p');
                                fallback.className = "text-xs text-destructive text-center py-4 font-semibold animate-in fade-in duration-200";
                                fallback.innerText = "Signature image failed to load / Invalid format";
                                parent.appendChild(fallback);
                              }
                            }}
                          />
                        </div>
                      );
                    }
                    return (
                      <p className="text-xs text-destructive text-center py-4">
                        Signature not captured
                      </p>
                    );
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
