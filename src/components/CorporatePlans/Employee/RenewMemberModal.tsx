/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { RefreshCw, Loader2, CheckCircle2 } from "lucide-react";
import { Modal, Button, Label, Input } from "@/components/ui";
import { CorporateEmployee } from "@/types";
import { useEmployeeQuery } from "@/hooks/corporate/useEmployeeQuery";
import { useRenewMemberMutation } from "@/hooks/corporate/useRenewMemberMutation";
import { VALIDITY_TYPES } from "../Plan/constants";

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

const errorMessage = (err: any) =>
  err?.response?.data?.responseStatusList?.statusList?.[0]?.statusDesc ||
  err?.response?.data?.message ||
  err?.message ||
  "Failed to renew membership";

interface RenewMemberModalProps {
  employee: CorporateEmployee;
  onClose: () => void;
}

export function RenewMemberModal({ employee, onClose }: RenewMemberModalProps) {
  const { data, isLoading } = useEmployeeQuery(employee.id, { refetchOnMount: "always" });
  const renew = useRenewMemberMutation();

  const raw: any = data;
  const member: any = raw?.data?.data || raw?.data?.member || raw?.data || raw;
  const enrollments: any[] = member?.enrollments || [];
  const enrollment =
    enrollments.find((en) => en.status === "ACTIVE") ||
    enrollments.find((en) => en.status === "EXPIRED") ||
    enrollments[0];
  const plan = enrollment?.plan;

  // undefined = untouched: the server keeps the member's current setting.
  const [lifetimeChoice, setLifetimeChoice] = useState<boolean | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const isLifetime = lifetimeChoice ?? !!enrollment?.is_lifetime;
  const expired = enrollment ? new Date(enrollment.expiry_date).getTime() <= Date.now() : false;
  const validityLabel = VALIDITY_TYPES.find((v) => v.value === plan?.validity_type)?.hint;

  const handleConfirm = async () => {
    setError(null);
    try {
      await renew.mutateAsync({
        id: employee.id,
        ...(lifetimeChoice !== undefined && { is_lifetime: lifetimeChoice }),
        // Each member is renewed on its own; family members are never renewed along.
        include_family: false,
      });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (done) {
    return (
      <Modal
        title="Membership Renewed"
        subtitle={employee.name}
        onClose={onClose}
        icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
        size="lg"
        footer={
          <div className="flex justify-end w-full">
            <Button onClick={onClose}>Done</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {employee.name}'s membership has been renewed.
          </div>
          <p className="text-[11px] text-muted-foreground">
            The renewal fee is not invoiced automatically. It will show up as an unbilled membership item
            when you create this member's bill.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Renew Membership"
      subtitle={employee.name}
      onClose={onClose}
      icon={<RefreshCw className="w-4 h-4" />}
      size="lg"
      footer={
        <div className="flex gap-3 justify-end w-full">
          <Button variant="outline" onClick={onClose} disabled={renew.isPending}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isLoading || !enrollment || renew.isPending} className="gap-2">
            {renew.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Renewing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" /> Renew
              </>
            )}
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : !enrollment ? (
        <p className="text-sm text-destructive text-center py-6">No membership found for this member.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Plan</p>
              <p className="text-sm font-bold">{plan?.plan_name || "—"}</p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                {expired ? "Expired On" : "Valid Till"}
              </p>
              <p className={`text-sm font-bold ${expired ? "text-red-600" : ""}`}>{formatDate(enrollment.expiry_date)}</p>
            </div>
          </div>

          <div className="text-xs rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 space-y-1">
            {isLifetime ? (
              <p>The renewed membership runs till the plan's end date ({formatDate(plan?.valid_till)}).</p>
            ) : (
              <p>
                {expired ? "A new period starts from today" : "The new period is added after the current expiry"}
                {validityLabel ? ` (${validityLabel.toLowerCase()})` : ""}, and never goes beyond the plan end date (
                {formatDate(plan?.valid_till)}).
              </p>
            )}
            {expired && <p>Benefit usage is reset to zero for the new period.</p>}
          </div>

          <Label
            htmlFor="renew-lifetime"
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
              isLifetime ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/40"
            }`}
          >
            <Input
              id="renew-lifetime"
              type="checkbox"
              checked={isLifetime}
              onChange={(e) => setLifetimeChoice(e.target.checked)}
              className="mt-0.5 w-4 h-4 shrink-0 rounded border-border text-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-foreground">Lifetime membership</span>
              <span className="text-[11px] font-medium text-muted-foreground">
                Valid till the plan's end date, whether the plan is monthly, quarterly or yearly.
              </span>
            </span>
          </Label>

          <p className="text-[11px] text-muted-foreground">
            No invoice is created now. The renewal fee shows up as an unbilled membership item in Create Bill.
          </p>

          {error && (
            <p className="text-xs font-medium text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
