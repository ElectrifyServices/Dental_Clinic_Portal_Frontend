import {
  MessageSquareText,
  Stethoscope,
  User,
  Calendar,
  FileText,
  Pill,
  IndianRupee,
  Clock,
  Activity,
  CheckCircle2,
  Clock as ClockIcon,
  CalendarDays,
  Edit2,
  ExternalLink,
  Paperclip,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { Modal, Button, ContentCard, Badge, Loading, Textarea, Input, toast } from "@/components/ui";
import { useTreatmentPlanQuery } from "@/hooks/treatment/useTreatmentPlanQuery";
import { useUpdateMembershipDiscountMutation } from "@/hooks/treatment/useUpdateMembershipDiscountMutation";
import { ConsultationFeedback } from "./ConsultationFeedback";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface TreatmentViewerProps {
  treatmentId: string; // Changed from treatment: Any to treatmentId
  onClose: () => void;
  onEditTreatment: (id: string) => void;
  onMarkCompleted: (id: string) => void;
  onStartTreatment: (id: string) => void;
  onManageSessions?: (id: string, sessionId?: string) => void;
}

export function TreatmentViewer({
  treatmentId,
  onClose,
  onManageSessions,
}: TreatmentViewerProps) {
  const [showConsultationFeedback, setShowConsultationFeedback] = useState(false);
  const [showWaiveForm, setShowWaiveForm] = useState(false);
  const [waiveReason, setWaiveReason] = useState("");
  const [customPercent, setCustomPercent] = useState("");
  const updateMembershipDiscount = useUpdateMembershipDiscountMutation();

  // Fetch treatment data using the ID
  const { data: treatmentData, isLoading, error } = useTreatmentPlanQuery(treatmentId, {
    enabled: !!treatmentId
  });

  const treatment = treatmentData?.data ?? treatmentData; // Adjust based on your API response structure

  // Loading state
  if (isLoading) {
    return (
      <Modal
        title="Loading..."
        onClose={onClose}
        size="5xl"
        icon={<Stethoscope className="w-5 h-5 animate-pulse" />}
      >
        <div className="flex items-center justify-center py-12">
          <Loading type="spinner" text="Loading treatment details..." />
        </div>
      </Modal>
    );
  }

  // Error state
  if (error) {
    return (
      <Modal
        title="Error Loading Treatment"
        onClose={onClose}
        size="5xl"
        icon={<Stethoscope className="w-5 h-5 text-red-500" />}
      >
        <div className="text-center py-12">
          <p className="text-red-500 mb-4">Failed to load treatment details</p>
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        </div>
      </Modal>
    );
  }

  if (!treatment) return null;

  const getSessionStatusBadge = (status: string) => {
    const variants: Record<string, Any> = {
      SCHEDULED: "amber",
      IN_PROGRESS: "blue",
      COMPLETED: "green",
      CANCELLED: "red",
    };
    return variants[status?.toUpperCase()] || "default";
  };

  const getSessionStatusIcon = (status: string) => {
    switch (status?.toUpperCase()) {
      case "COMPLETED":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "IN_PROGRESS":
        return <Activity className="w-4 h-4 text-blue-500" />;
      case "SCHEDULED":
        return <CalendarDays className="w-4 h-4 text-amber-500" />;
      default:
        return <ClockIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const statusVariant = (
    treatment.status === "COMPLETED"
      ? "green"
      : treatment.status === "IN_PROGRESS"
        ? "blue"
        : "amber"
  ) as Any;

  // Calculate session progress
  const totalSessions = treatment.sessions?.length || 0;
  const completedSessions =
    treatment.sessions?.filter((s: Any) => s.status === "COMPLETED").length || 0;
  const sessionProgress =
    totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

  return (
    <Modal
      title={treatment.procedure}
      subtitle={`${treatment.patient?.name || treatment.patientName} • ${(() => {
        if (!treatment.tooth_number) return "Tooth -";
        const parts = String(treatment.tooth_number).split(",").map(p => p.trim());
        let hasFm = false;
        const formatted = Array.from(new Set(parts.map(p => {
          if (p === "-1" || p.toUpperCase() === "FM" || p.toUpperCase() === "FULL MOUTH") {
            hasFm = true;
            return "FM";
          }
          return p;
        })));
        return `Tooth ${formatted.join(", ")}${hasFm ? " (Full Mouth)" : ""}`;
      })()}`}
      onClose={onClose}
      size="5xl"
      icon={<Stethoscope className="w-5 h-5" />}
      footer={
        <div className="flex justify-between items-center w-full">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="h-10 rounded-xl"
            >
              Close
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowConsultationFeedback(true)}
              className="gap-2 h-10 rounded-xl"
            >
              <MessageSquareText className="w-4 h-4" /> Consultation Feedback
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <ContentCard
            title="Patient Overview"
            icon={<User className="w-5 h-5" />}
            className="bg-primary/5 border-primary/10"
          >
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-primary/5 pb-2">
                <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest">
                  Name
                </span>
                <span className="text-sm font-black text-foreground">
                  {treatment.patient?.name}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-primary/5 pb-2">
                <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest">
                  Phone
                </span>
                <span className="text-sm font-black text-foreground">
                  {treatment.patient?.phone || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-primary/5 pb-2">
                <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest">
                  Tooth
                </span>
                <span className="text-sm font-black text-foreground">
                  {Array.from(new Set(
                    String(treatment.tooth_number ?? "")
                      .split(",")
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((p) => (p === "-1" || p.toUpperCase() === "FM" || p.toUpperCase() === "FULL MOUTH" ? "Full Mouth" : `#${p}`)),
                  )).join(", ") || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest">
                  Doctor
                </span>
                <span className="text-sm font-black text-foreground">
                  {treatment.doctor?.name || treatment.doctor?.staff?.name || treatment.doctorName || (treatment.doctor as Any)?.personal_profile?.staff?.name || "—"}
                </span>
              </div>
            </div>
          </ContentCard>

          <ContentCard
            title="Timeline & Status"
            icon={<Calendar className="w-5 h-5" />}
            className="bg-emerald-50/50 border-emerald-100"
          >
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-emerald-100/50 pb-2">
                <span className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest">
                  Treatment Date
                </span>
                <span className="text-sm font-black text-foreground">
                  {new Date(treatment.treatment_date).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-emerald-100/50 pb-2">
                <span className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest">
                  Next Visit
                </span>
                <span className="text-sm font-black text-foreground">
                  {treatment.next_appointment
                    ? new Date(treatment.next_appointment).toLocaleDateString(
                      "en-IN",
                      { day: "2-digit", month: "short", year: "numeric" }
                    )
                    : "N/A"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest">
                  Status
                </span>
                <Badge
                  variant={statusVariant}
                  className="font-black text-[9px] uppercase tracking-widest px-2.5 h-5"
                >
                  {treatment.status?.replace("_", " ")}
                </Badge>
              </div>
            </div>
          </ContentCard>

          {(() => {
            const estCost = Number(treatment.est_cost) || 0;
            const discountVal = Number(treatment.discount_value) || 0;
            const discountAmt = Number(treatment.discount_amount) || 0;
            
            const membershipBenefits = treatment.membership_benefits;
            const membershipDiscount = Number(membershipBenefits?.benefit_discount) || 0;
            
            const finalCost = Number(membershipBenefits?.final_cost) 
              || Number(treatment.final_cost) 
              || (estCost - discountAmt);

            const rawPaidAmt = treatment.total_paid_amount ?? treatment.totalPaidAmount ?? treatment.paid_amount ?? treatment.paidAmount ?? 0;
            const paidAmt = isNaN(Number(rawPaidAmt)) ? 0 : Number(rawPaidAmt);

            const rawPendingAmt = treatment.pending_amount ?? treatment.pendingAmount;
            const pendingAmt = rawPendingAmt !== null && rawPendingAmt !== undefined && !isNaN(Number(rawPendingAmt))
              ? Number(rawPendingAmt)
              : Math.max(0, finalCost - paidAmt);

            return (
              <ContentCard
                title="Financial Summary"
                icon={<IndianRupee className="w-5 h-5" />}
                className="bg-indigo-50/50 border-indigo-100"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-indigo-100/50 pb-2">
                    <span className="text-[10px] font-black text-indigo-600/60 uppercase tracking-widest">
                      Estimated Cost
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      ₹{estCost.toLocaleString()}
                    </span>
                  </div>
                  {discountVal > 0 && (
                    <div className="flex justify-between items-center border-b border-indigo-100/50 pb-2">
                      <span className="text-[10px] font-black text-indigo-600/60 uppercase tracking-widest">
                        Discount ({discountVal}%)
                      </span>
                      <span className="text-sm font-bold text-red-500">
                        − ₹{discountAmt.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {membershipBenefits && (
                    <>
                      <div className="flex justify-between items-center border-b border-indigo-100/50 pb-2">
                        <span className="text-[10px] font-black text-indigo-600/60 uppercase tracking-widest">
                          Membership
                        </span>
                        <Badge variant="indigo" className="text-[9px] font-black uppercase tracking-widest px-1.5 h-5 truncate max-w-[120px]">
                          {membershipBenefits.plan_name}
                        </Badge>
                      </div>
                      {membershipDiscount > 0 && (
                        <div className="flex justify-between items-center border-b border-indigo-100/50 pb-2">
                          <span className="text-[10px] font-black text-indigo-600/60 uppercase tracking-widest">
                            Member Savings
                          </span>
                          <span className="text-sm font-bold text-purple-600">
                            − ₹{membershipDiscount.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex justify-between items-center border-b border-indigo-100/50 pb-2">
                    <span className="text-[10px] font-black text-indigo-600/60 uppercase tracking-widest">
                      Final Cost
                    </span>
                    <span className="text-sm font-black text-indigo-900">
                      ₹{finalCost.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-indigo-100/50 pb-2">
                    <span className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest">
                      Total Paid Amount
                    </span>
                    <span className="text-sm font-black text-emerald-600">
                      ₹{paidAmt.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-red-500/80 uppercase tracking-widest">
                      Pending Amount
                    </span>
                    <span className="text-sm font-black text-red-600">
                      ₹{pendingAmt.toLocaleString()}
                    </span>
                  </div>
                </div>
              </ContentCard>
            );
          })()}
        </div>

        {treatment.membership_benefits && (
          <ContentCard
            title="Membership Plan Benefits Applied"
            icon={<ShieldCheck className="w-5 h-5 text-indigo-600" />}
            className="bg-indigo-50/20 border-indigo-100"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Plan Details</p>
                <div className="bg-card p-3 rounded-xl border border-indigo-100/50 flex justify-between items-center">
                  <div>
                    <h4 className="text-sm font-bold text-indigo-900">{treatment.membership_benefits.plan_name}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">Enrolled Member: {treatment.membership_benefits.member_name}</p>
                  </div>
                  <Badge variant="indigo" className="px-2 py-0.5 text-[9px] font-black uppercase tracking-widest">
                    {treatment.membership_discount_waived
                      ? "Discount Waived"
                      : treatment.membership_discount_custom_percent != null
                        ? `${Number(treatment.membership_discount_custom_percent)}% Discount`
                        : "Active"}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Benefit Summary</p>
                <div className="space-y-2">
                  {(treatment.membership_benefits.benefits || []).map((benefit: Any, idx: number) => {
                    const isFlatDiscount = benefit.type === "FLAT_DISCOUNT";
                    return (
                      <div key={idx} className="flex items-start justify-between p-2.5 bg-card rounded-xl border border-indigo-50/80 text-xs">
                        <div className="flex-1 pr-4">
                          <span className="font-bold text-foreground">{benefit.benifit_label}</span>
                          {!isFlatDiscount && benefit.allocationCount != null && (
                            <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                              Used: {benefit.used} / Total: {benefit.allocationCount} (Remaining: {benefit.remaining})
                            </p>
                          )}
                        </div>
                        {isFlatDiscount && benefit.benefit_discount > 0 && (
                          <span className="font-bold text-emerald-600 shrink-0">
                            Saved ₹{Number(benefit.benefit_discount).toLocaleString()}
                          </span>
                        )}
                        {!isFlatDiscount && benefit.used > 0 && (
                          <span className="font-bold text-indigo-600 shrink-0 uppercase text-[9px] bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                            Availed
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            {(() => {
              const hasCustomPct = treatment.membership_discount_custom_percent != null;
              const isOverridden = treatment.membership_discount_waived || hasCustomPct;
              const defaultPct = Number(
                (treatment.membership_benefits?.benefits || []).find(
                  (b: Any) => b.type === "FLAT_DISCOUNT"
                )?.discount_percentage ?? 0
              );
              const pctNum = Number(customPercent);
              const pctValid = customPercent.trim() !== "" && !isNaN(pctNum) && pctNum >= 0 && pctNum <= 100;
              return (
            <div
              className={`mt-4 rounded-xl border p-4 ${
                isOverridden
                  ? "bg-amber-50/60 border-amber-200"
                  : "bg-card border-indigo-100/60"
              }`}
            >
              {showWaiveForm ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-bold text-foreground">Change membership discount</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Enter the membership discount % to give on this plan (0% = no membership discount). Plan discount, if any, still applies. A reason is optional.
                    </p>
                  </div>
                  <div className="max-w-[200px]">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={customPercent}
                      onChange={(e) => setCustomPercent(e.target.value)}
                      placeholder={`Discount % (default ${defaultPct}%)`}
                    />
                  </div>
                  <Textarea
                    rows={3}
                    value={waiveReason}
                    onChange={(e) => setWaiveReason(e.target.value)}
                    placeholder="Reason for changing the membership discount (optional)"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowWaiveForm(false);
                        setWaiveReason("");
                        setCustomPercent("");
                      }}
                      className="h-9 px-4 text-xs font-bold"
                    >
                      Cancel
                    </Button>
                    <Button
                      disabled={!pctValid}
                      loading={updateMembershipDiscount.isPending}
                      onClick={() =>
                        updateMembershipDiscount.mutate(
                          {
                            id: treatment.id,
                            waived: true,
                            ...(waiveReason.trim() ? { reason: waiveReason.trim() } : {}),
                            ...(pctNum > 0 ? { custom_percent: pctNum } : {}),
                          },
                          {
                            onSuccess: () => {
                              toast.success(
                                pctNum > 0
                                  ? `Membership discount set to ${pctNum}%`
                                  : "Membership discount waived"
                              );
                              setShowWaiveForm(false);
                              setWaiveReason("");
                              setCustomPercent("");
                            },
                            onError: (err: { message?: string }) =>
                              toast.error(err?.message || "Failed to change membership discount"),
                          }
                        )
                      }
                      className="h-9 px-4 text-xs font-bold"
                    >
                      Confirm
                    </Button>
                  </div>
                </div>
              ) : isOverridden ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5 text-xs">
                    <p className="text-sm font-bold text-amber-800">
                      {hasCustomPct
                        ? `Membership discount set to ${Number(treatment.membership_discount_custom_percent)}% for this plan`
                        : "Membership discount waived for this plan (0%)"}
                    </p>
                    <p className="text-foreground">
                      <span className="font-semibold text-muted-foreground">Reason: </span>
                      {treatment.membership_discount_waived_reason || "—"}
                    </p>
                    <p className="text-muted-foreground">
                      Changed by {treatment.membership_discount_waived_by || "—"}
                      {treatment.membership_discount_waived_at
                        ? ` · ${new Date(treatment.membership_discount_waived_at).toLocaleString()}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setCustomPercent(
                          hasCustomPct
                            ? String(Number(treatment.membership_discount_custom_percent))
                            : "0"
                        );
                        setShowWaiveForm(true);
                      }}
                      className="h-9 px-4 text-xs font-bold"
                    >
                      Change discount %
                    </Button>
                    <Button
                      variant="outline"
                      loading={updateMembershipDiscount.isPending}
                      onClick={() =>
                        updateMembershipDiscount.mutate(
                          { id: treatment.id, waived: false },
                          {
                            onSuccess: () => toast.success("Membership discount restored"),
                            onError: (err: { message?: string }) =>
                              toast.error(err?.message || "Failed to restore membership discount"),
                          }
                        )
                      }
                      className="h-9 px-4 text-xs font-bold"
                    >
                      Restore ({defaultPct}%)
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-foreground">Membership discount</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {defaultPct}% member discount is applied to this plan. You can change it for this plan.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setShowWaiveForm(true)}
                    className="h-9 shrink-0 px-4 text-xs font-bold"
                  >
                    Change membership discount %
                  </Button>
                </div>
              )}
            </div>
              );
            })()}
            {treatment.reason && (
              <div className="mt-4 p-3 bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 leading-relaxed">
                <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-1">Reason for Complimentary Treatment</p>
                {treatment.reason}
              </div>
            )}
          </ContentCard>
        )}

        {/* Sessions Section */}
        {treatment.sessions?.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" /> 
              </h3>
              {totalSessions > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {completedSessions}/{totalSessions} completed
                  </span>
                  <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${sessionProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {treatment.sessions
                .sort(
                  (a: Any, b: Any) =>
                    (a.visit_number || 0) - (b.visit_number || 0)
                )
                .map((session: Any) => (
                  <ContentCard
                    key={session.id}
                    className={`border-l-4 hover:shadow-md transition-all ${session.status === "COMPLETED"
                        ? "border-l-emerald-500"
                        : session.status === "IN_PROGRESS"
                          ? "border-l-blue-500"
                          : "border-l-amber-500"
                      }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-black text-primary">
                            {session.visit_number}
                          </div>
                          <div className="flex-1">
                            <p className="font-bold text-foreground">
                              Session {session.visit_number}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {session.clinical_objectives || "No objectives set"}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 ml-11">
                          <div className="flex items-center gap-2">
                            <CalendarDays className="w-3.5 h-3.5 text-muted-foreground" />
                            <div>
                              <p className="text-[9px] font-black uppercase text-muted-foreground">
                                Date
                              </p>
                              <p className="text-xs font-semibold">
                                {session.visit_date ? new Date(session.visit_date).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                  }
                                ) : "Not Scheduled"}
                              </p>
                            </div>
                          </div>

                           <div className="flex items-center gap-2">
                             <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                             <div>
                               <p className="text-[9px] font-black uppercase text-muted-foreground">
                                 Duration
                               </p>
                               <p className="text-xs font-semibold">
                                 {/* {session.start_time} */}
                                 {session.duration_min} min
                               </p>
                             </div>
                           </div>

                        

                          <div className="flex items-center gap-2">
                            {getSessionStatusIcon(session.status)}
                            <div>
                              <p className="text-[9px] font-black uppercase text-muted-foreground">
                                Status
                              </p>
                              <Badge
                                variant={getSessionStatusBadge(session.status)}
                                className="text-[9px] px-2 h-5 whitespace-nowrap"
                              >
                                {session.status?.replace("_", " ") || "SCHEDULED"}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        {/* Additional session details */}
                        {(session.work_done ||
                          session.session_findings ||
                          session.next_session_plan ||
                          session.paid_amount ||
                          session.payment_method ||
                          session.attachments?.length > 0) && (
                          <div className="mt-4 ml-11 p-3 bg-muted/30 rounded-lg border border-border/50">
                            {session.work_done && (
                              <div className="mb-2">
                                <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">
                                  Work Done
                                </p>
                                <p className="text-sm">{session.work_done}</p>
                              </div>
                            )}
                            {session.session_findings && (
                              <div className="mb-2">
                                <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">
                                  Clinical Findings
                                </p>
                                <p className="text-sm">{session.session_findings}</p>
                              </div>
                            )}
                            {session.next_session_plan && (
                              <div className="mb-2">
                                <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">
                                  Next Session Plan
                                </p>
                                <p className="text-sm">{session.next_session_plan}</p>
                              </div>
                            )}
                            {(session.paid_amount != null || session.payment_method) && (
                              <div className="mb-2 flex gap-4 border-t border-border/50 pt-2 mt-2">
                                {session.paid_amount != null && Number(session.paid_amount) > 0 && (
                                  <div>
                                    <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">
                                      Paid Amount
                                    </p>
                                    <p className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                                      ₹{Number(session.paid_amount).toLocaleString("en-IN")}
                                    </p>
                                  </div>
                                )}
                                {session.payment_method && (
                                  <div>
                                    <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">
                                      Payment Method
                                    </p>
                                    <p className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 inline-block uppercase">
                                      {session.payment_method}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                            {session.attachments?.length > 0 && (
                              <div className={session.work_done || session.session_findings || session.next_session_plan ? "mt-3 pt-3 border-t border-border/50" : ""}>
                                <p className="text-[9px] font-black uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
                                  <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                                  Attachments
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {session.attachments.map((attachment: Any) => {
                                    const fileSize = formatFileSize(Number(attachment.file_size));
                                    const fileMeta = [fileSize, attachment.file_type || attachment.file_extension]
                                      .filter(Boolean)
                                      .join(" | ");

                                    return (
                                      <a
                                        key={attachment.id || attachment.file_url}
                                        href={attachment.file_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-3 rounded-lg border border-border/70 bg-background px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5"
                                      >
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                                          <FileText className="w-4 h-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                          <span className="block truncate">
                                            {attachment.file_name || "Attachment"}
                                          </span>
                                          {fileMeta && (
                                            <span className="block text-[10px] font-bold text-muted-foreground">
                                              {fileMeta}
                                            </span>
                                          )}
                                        </span>
                                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                                      </a>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {onManageSessions && session.status === "COMPLETED" && (
                        <Button
                          variant="outline"
                          className="h-9 w-9 rounded-xl border-blue-200 bg-blue-50 p-0 text-blue-700 hover:bg-blue-100 shrink-0"
                          onClick={() => onManageSessions(treatment.id, session.id)}
                          title="Edit Session details"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </ContentCard>
                ))}
            </div>
          </div>
        )}

        <ContentCard
          title="Clinical Notes & Progression"
          icon={<FileText className="w-5 h-5 text-primary" />}
          className="border-border/50"
        >
          <div className="bg-muted/30 rounded-2xl p-6 border border-border/50 text-foreground font-medium text-sm leading-relaxed whitespace-pre-wrap">
            {treatment.clinical_notes ||
              "No detailed clinical notes provided for this treatment plan."}
          </div>
        </ContentCard>

        {treatment.prescriptions?.length > 0 && (
          <div className="space-y-4">
            <h3 className="px-2 text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
              <Pill className="w-4 h-4 text-emerald-500" /> Prescribed Medications
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {treatment.prescriptions.map((p: Any) => {
                const medName = p.medicine?.name || p.medicine_name || p.medicineName || "Medicine";
                const dosageText = p.dosage ? `Dosage: ${p.dosage}` : undefined;
                return (
                  <ContentCard
                    key={p.id}
                    title={medName}
                    subtitle={dosageText}
                    className="bg-emerald-50/20 border-emerald-100/50 hover:border-emerald-200 transition-colors"
                  >
                    {p.medicine?.description && (
                      <p className="text-xs text-muted-foreground -mt-1 mb-3 italic">
                        {p.medicine.description}
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-4 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3 text-emerald-400" /> {p.timing}
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3 h-3 text-emerald-400" /> {p.duration}{" "}
                        {p.duration_type}
                      </div>
                      <div className="flex items-center gap-2">
                        <Activity className="w-3 h-3 text-emerald-400" /> {p.frequency}/day
                      </div>
                      <div className="flex items-center gap-2">
                        <Pill className="w-3 h-3 text-emerald-400" /> {p.qty} Units
                      </div>
                    </div>
                    {p.instructions && (
                      <div className="mt-3 pt-3 border-t border-emerald-100/50">
                        <p className="text-xs text-muted-foreground">
                          <span className="font-bold">Instructions:</span> {p.instructions}
                        </p>
                      </div>
                    )}
                  </ContentCard>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {showConsultationFeedback && (
        <ConsultationFeedback
          treatmentId={treatmentId}
          patientName={treatment.patient?.name || treatment.patientName}
          onClose={() => setShowConsultationFeedback(false)}
        />
      )}
    </Modal>
  );
}
