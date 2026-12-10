/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { ShieldCheck, History, FilePlus2 } from "lucide-react";
import { Button, Modal, StatusBadge, toast } from "@/components/ui";
import {
  CONSENT_PURPOSES,
  REQUEST_TYPES,
  apiErrorMessage,
  isForbidden,
  unwrap,
  useConsentLedgerQuery,
  useCreateRightsRequestMutation,
  useRecordConsentMutation,
} from "@/hooks/privacy/usePrivacy";

const NOTICE_VERSION = import.meta.env.VITE_PRIVACY_NOTICE_VERSION || "v1";

const PURPOSE_LABEL: Record<string, string> = {
  TREATMENT: "Treatment & clinical records",
  COMMUNICATION: "Reminders & communication",
  MARKETING: "Marketing & offers",
  DATA_SHARING: "Sharing with third parties",
  RESEARCH: "Research / case studies",
};

const fmt = (v?: string) =>
  v
    ? new Date(v).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

const inputCls =
  "w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20";

export const PrivacyConsentTab = ({ patient }: { patient: any }) => {
  const patientId: string | undefined = patient?.id;
  const ledgerQ = useConsentLedgerQuery(patientId);
  const ledger = unwrap<any>(ledgerQ.data);

  const isMinor: boolean | null = ledger?.is_minor ?? null;
  const reconfirmPurposes: string[] = ledger?.reconfirmation_required_purposes ?? [];

  const [consentModal, setConsentModal] = useState<{ purpose: string; status: "GRANTED" | "WITHDRAWN" } | null>(null);
  const [requestModal, setRequestModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  if (ledgerQ.isLoading) {
    return <div className="py-10 text-center text-sm text-muted-foreground">Loading privacy & consent…</div>;
  }
  if (ledgerQ.isError) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-6 text-sm text-muted-foreground">
        {isForbidden(ledgerQ.error)
          ? "You do not have permission to view this patient's privacy & consent records."
          : apiErrorMessage(ledgerQ.error, "Could not load privacy & consent records.")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" /> Privacy &amp; Consent
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Record what this patient has agreed to for their personal data. This is separate from the signed treatment
            consent forms.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setRequestModal(true)}>
          <FilePlus2 className="w-4 h-4" /> Log privacy request
        </Button>
      </div>

      {isMinor === true && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This patient is under 18. Consent is recorded as given by the guardian (details are captured at registration), and marketing
          consent is not allowed. Withdrawing consent never needs a guardian.
        </div>
      )}
      {reconfirmPurposes.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This patient is now 18 or older. {reconfirmPurposes.map((p) => PURPOSE_LABEL[p] ?? p).join(", ")}{" "}
          {reconfirmPurposes.length === 1 ? "was" : "were"} agreed by a guardian, so the patient needs to confirm{" "}
          {reconfirmPurposes.length === 1 ? "it" : "them"} again. Use Reconfirm below.
        </div>
      )}
      {isMinor === null && (
        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          Date of birth is not recorded, so the system cannot tell whether guardian consent is needed.
        </div>
      )}

      {/* Current consent per purpose */}
      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-2.5">Purpose</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-left px-4 py-2.5 hidden md:table-cell">Last change</th>
              <th className="text-right px-4 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody>
            {CONSENT_PURPOSES.map((purpose) => {
              const row = ledger?.current?.[purpose];
              const granted = row?.status === "GRANTED";
              const blocked = isMinor === true && purpose === "MARKETING";
              return (
                <tr key={purpose} className="border-t border-border">
                  <td className="px-4 py-3 font-medium text-foreground">{PURPOSE_LABEL[purpose]}</td>
                  <td className="px-4 py-3">
                    {!row ? (
                      <StatusBadge variant="gray">Not recorded</StatusBadge>
                    ) : granted ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge variant="green">Granted</StatusBadge>
                        {row.needs_reconfirmation && (
                          <StatusBadge variant="amber">Reconfirm needed</StatusBadge>
                        )}
                      </div>
                    ) : (
                      <StatusBadge variant="red">Withdrawn</StatusBadge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                    {row ? (
                      <>
                        {fmt(row.created_at)}
                        <span className="block text-xs">
                          Notice {row.notice_version} · {row.given_by === "GUARDIAN" ? "by guardian" : "by patient"}
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {granted ? (
                      <>
                        {row.needs_reconfirmation && (
                          <Button size="sm" className="mr-2" onClick={() => setConsentModal({ purpose, status: "GRANTED" })}>
                            Reconfirm
                          </Button>
                        )}
                        <Button variant="destructive" size="sm" onClick={() => setConsentModal({ purpose, status: "WITHDRAWN" })}>
                          Withdraw
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        disabled={blocked}
                        title={blocked ? "Not allowed for patients under 18" : undefined}
                        onClick={() => setConsentModal({ purpose, status: "GRANTED" })}
                      >
                        Record consent
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* History */}
      <div>
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          className="flex items-center gap-2 text-sm font-semibold text-primary"
        >
          <History className="w-4 h-4" /> {showHistory ? "Hide" : "Show"} full history ({ledger?.history?.length ?? 0})
        </button>
        {showHistory && (
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border text-sm">
            {(ledger?.history ?? []).map((h: any) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span>
                  <strong>{PURPOSE_LABEL[h.purpose] ?? h.purpose}</strong> —{" "}
                  {h.status === "GRANTED" ? "granted" : "withdrawn"} ({h.given_by === "GUARDIAN" ? "guardian" : "patient"}, {h.channel.replace("_", " ").toLowerCase()})
                  {h.note ? <span className="text-muted-foreground"> · {h.note}</span> : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {fmt(h.created_at)} · notice {h.notice_version}
                </span>
              </li>
            ))}
            {(ledger?.history ?? []).length === 0 && <li className="px-4 py-3 text-muted-foreground">Nothing recorded yet.</li>}
          </ul>
        )}
      </div>

      {consentModal && (
        <ConsentModal
          patientId={patientId!}
          purpose={consentModal.purpose}
          status={consentModal.status}
          onClose={() => setConsentModal(null)}
        />
      )}
      {requestModal && <RequestModal patientId={patientId!} onClose={() => setRequestModal(false)} />}
    </div>
  );
};

// ── Modals ──────────────────────────────────────────────────────────────────────
function ConsentModal({
  patientId,
  purpose,
  status,
  onClose,
}: {
  patientId: string;
  purpose: string;
  status: "GRANTED" | "WITHDRAWN";
  onClose: () => void;
}) {
  const record = useRecordConsentMutation();
  const [notice, setNotice] = useState(NOTICE_VERSION);
  const [channel, setChannel] = useState("IN_PERSON");
  const [note, setNote] = useState("");

  const submit = async () => {
    try {
      await record.mutateAsync({
        patient_id: patientId,
        purpose,
        status,
        notice_version: notice.trim(),
        channel,
        note: note.trim() || undefined,
      });
      toast.success(status === "GRANTED" ? "Consent recorded" : "Consent withdrawn");
      onClose();
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not save consent"));
    }
  };

  return (
    <Modal
      title={status === "GRANTED" ? "Record consent" : "Withdraw consent"}
      subtitle={PURPOSE_LABEL[purpose]}
      onClose={onClose}
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            variant={status === "GRANTED" ? "default" : "destructive"}
            onClick={submit}
            disabled={record.isPending || !notice.trim()}
          >
            {status === "GRANTED" ? "Save consent" : "Withdraw"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <label className="block text-sm font-medium">
          Privacy notice version shown to the patient
          <input className={inputCls + " mt-1"} value={notice} onChange={(e) => setNotice(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          How was it given?
          <select className={inputCls + " mt-1"} value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="IN_PERSON">In person</option>
            <option value="PAPER">Paper form</option>
            <option value="PORTAL">Portal</option>
            <option value="APP">Patient app</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Note (optional)
          <input className={inputCls + " mt-1"} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
      </div>
    </Modal>
  );
}

function RequestModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const create = useCreateRightsRequestMutation();
  const [type, setType] = useState<string>("ACCESS");
  const [details, setDetails] = useState("");

  const submit = async () => {
    try {
      await create.mutateAsync({ patient_id: patientId, type, details: details.trim() || undefined });
      toast.success("Request logged. It is due within 30 days.");
      onClose();
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not log request"));
    }
  };

  return (
    <Modal
      title="Log privacy request"
      subtitle="Access, correction, erasure or a privacy complaint from the patient"
      onClose={onClose}
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={create.isPending}>Log request</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <label className="block text-sm font-medium">
          Request type
          <select className={inputCls + " mt-1"} value={type} onChange={(e) => setType(e.target.value)}>
            {REQUEST_TYPES.map((t) => (
              <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Details
          <textarea className={inputCls + " mt-1 h-24 py-2"} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={2000} />
        </label>
      </div>
    </Modal>
  );
}
