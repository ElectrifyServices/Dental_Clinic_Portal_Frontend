/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { Eye, Loader2, Calendar, Clock, Users, Phone, Hash, ShieldCheck, RefreshCw } from "lucide-react";
import { Modal, Button } from "../../ui";
import { useEmployeeQuery } from "../../../hooks/corporate/useEmployeeQuery";
import { validityTypeLabel } from "../Plan/constants";
import { CorporateEmployee } from "../../../types";

interface MemberDetailsModalProps {
  employee: CorporateEmployee;
  onClose: () => void;
}

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

// Same rule the billing side uses before applying a benefit: the enrollment
// must be ACTIVE, its own expiry in the future and the plan not yet ended.
const getEnrollmentState = (enr: any) => {
  const now = Date.now();
  const expiry = enr?.expiry_date ? new Date(enr.expiry_date).getTime() : null;
  const planEnd = enr?.plan?.valid_till ? new Date(enr.plan.valid_till).getTime() : null;
  const effectiveEnd = [expiry, planEnd].filter((v): v is number => v !== null);
  const endsAt = effectiveEnd.length ? Math.min(...effectiveEnd) : null;

  if (enr?.status && enr.status !== "ACTIVE") {
    return { label: String(enr.status).replace(/_/g, " "), tone: "muted" as const, endsAt, daysLeft: null };
  }
  if (endsAt !== null && endsAt < now) {
    return { label: "Expired", tone: "danger" as const, endsAt, daysLeft: 0 };
  }
  const daysLeft = endsAt !== null ? Math.ceil((endsAt - now) / 86_400_000) : null;
  return { label: "Active", tone: "success" as const, endsAt, daysLeft };
};

const TONE_CLASS = {
  success: "bg-emerald-50 border-emerald-200 text-emerald-700",
  danger: "bg-red-50 border-red-200 text-red-700",
  muted: "bg-slate-50 border-slate-200 text-slate-600",
};

function InfoTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="p-3 rounded-xl border border-border bg-card">
      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 mb-1">
        {icon}
        {label}
      </p>
      <div className="text-sm font-bold text-foreground">{value}</div>
    </div>
  );
}

function EnrollmentCard({ enr }: { enr: any }) {
  const state = getEnrollmentState(enr);
  const validity = validityTypeLabel(enr?.plan?.validity_type);
  return (
    <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-foreground">{enr?.plan?.plan_name || "—"}</p>
          <p className="text-[11px] text-muted-foreground">
            {enr?.plan?.plan_code}
            {enr?.is_lifetime
              ? " · Lifetime (till plan end date)"
              : validity
                ? ` · ${validity} validity`
                : " · Original expiry rule"}
          </p>
        </div>
        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border ${TONE_CLASS[state.tone]}`}>
          {state.label}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <InfoTile icon={<Calendar className="w-3 h-3" />} label="Enrolled On" value={formatDate(enr?.enrollment_date)} />
        <InfoTile icon={<Calendar className="w-3 h-3" />} label="Valid Till" value={formatDate(state.endsAt ? new Date(state.endsAt).toISOString() : enr?.expiry_date)} />
        <InfoTile
          icon={<Clock className="w-3 h-3" />}
          label="Days Left"
          value={state.daysLeft === null ? "—" : state.daysLeft}
        />
        <InfoTile
          icon={<ShieldCheck className="w-3 h-3" />}
          label="Plan Period"
          value={
            <span className="text-xs">
              {formatDate(enr?.plan?.valid_from)} – {formatDate(enr?.plan?.valid_till)}
            </span>
          }
        />
      </div>

      {enr?.renewed_at && (
        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
          <RefreshCw className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">
              Last Renewed
            </span>
            <span className="text-sm font-bold text-emerald-800">{formatDate(enr.renewed_at)}</span>
          </div>
        </div>
      )}

      {enr?.status === "CANCELLED" && (
        <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          Cancelled on {formatDate(enr?.cancelled_at)}
          {enr?.cancellation_reason ? ` — ${enr.cancellation_reason}` : ""}
        </p>
      )}
    </div>
  );
}

export function MemberDetailsModal({ employee, onClose }: MemberDetailsModalProps) {
  const { data, isLoading, isError } = useEmployeeQuery(employee.id, { refetchOnMount: "always" });
  const raw: any = data;
  const member: any = raw?.data?.data || raw?.data?.member || raw?.data || raw;

  const enrollments: any[] = [...(member?.enrollments || [])].sort(
    (a, b) => new Date(b.enrollment_date || 0).getTime() - new Date(a.enrollment_date || 0).getTime(),
  );
  const familyMembers: any[] = member?.family_members || [];

  return (
    <Modal
      title="Member Details"
      subtitle={employee.name}
      onClose={onClose}
      size="3xl"
      icon={<Eye className="w-4 h-4" />}
      footer={
        <div className="flex justify-end w-full">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading member...</p>
        </div>
      ) : isError || !member ? (
        <p className="text-sm text-destructive py-8 text-center">Could not load member details.</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <InfoTile icon={<Hash className="w-3 h-3" />} label="Member ID" value={member.member_id || "—"} />
            <InfoTile
              icon={<Phone className="w-3 h-3" />}
              label="Phone"
              value={member.phone ? `${member.country_code || ""} ${member.phone}`.trim() : "—"}
            />
            <InfoTile
              icon={<Users className="w-3 h-3" />}
              label="Relationship"
              value={<span className="capitalize">{String(member.relationship_type || "—").toLowerCase()}</span>}
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-foreground">Enrollments</h4>
            {enrollments.length > 0 ? (
              enrollments.map((enr) => <EnrollmentCard key={enr.id} enr={enr} />)
            ) : (
              <p className="text-xs text-muted-foreground">No enrollment found for this member.</p>
            )}
          </div>

          {familyMembers.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-widest text-foreground">
                Family Members ({familyMembers.length})
              </h4>
              {familyMembers.map((fm) => {
                const enr = fm.enrollments?.find((x: any) => x.status === "ACTIVE") || fm.enrollments?.[0];
                const state = enr ? getEnrollmentState(enr) : null;
                return (
                  <div key={fm.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-border bg-card">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{fm.name}</p>
                      <p className="text-[10px] text-muted-foreground capitalize">
                        {String(fm.relationship_type || "").toLowerCase()}
                        {enr ? ` · Enrolled ${formatDate(enr.enrollment_date)} · Till ${formatDate(state?.endsAt ? new Date(state.endsAt).toISOString() : enr.expiry_date)}` : " · Not enrolled"}
                      </p>
                    </div>
                    {state && (
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border shrink-0 ${TONE_CLASS[state.tone]}`}>
                        {state.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
