/* eslint-disable @typescript-eslint/no-explicit-any */
// Hooks for the privacy / DPDP features (audit items B3 consent ledger, B4 guardian
// consent, B5 patient rights requests, B6 retention). They only call the new
// /privacy/... endpoints and do not touch any existing query or cache key.
import { useQueryClient } from "@tanstack/react-query";
import { useApiQuery } from "../useApiQuery";
import { useApiMutation } from "../useApiMutation";

export const CONSENT_PURPOSES = ["TREATMENT", "COMMUNICATION", "MARKETING", "DATA_SHARING", "RESEARCH"] as const;
export const REQUEST_TYPES = ["ACCESS", "CORRECTION", "ERASURE", "GRIEVANCE"] as const;
export const REQUEST_STATUSES = ["OPEN", "IN_PROGRESS", "COMPLETED", "REJECTED"] as const;
export const RETENTION_RECORD_TYPES = ["CONSENT_FORM", "MEDICAL_RECORD", "INVOICE", "PATIENT_DOCUMENT", "CONSULTATION_ATTACHMENT"] as const;

/** The API wraps results as { data, pagination }; arrays/objects are returned under .data */
export function unwrap<T = any>(raw: any): T | undefined {
  if (raw == null) return undefined;
  return (raw.data !== undefined ? raw.data : raw) as T;
}

export function apiErrorMessage(error: any, fallback = "Something went wrong"): string {
  return (
    error?.response?.data?.responseStatusList?.statusList?.[0]?.statusDesc ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export function isForbidden(error: any): boolean {
  return error?.response?.status === 403;
}

const KEY = "privacy";

// ── B3 consent ledger ─────────────────────────────────────────────────────────
export function useConsentLedgerQuery(patientId?: string) {
  return useApiQuery<any>({
    queryKey: [KEY, "ledger", patientId],
    endpoint: `/privacy/consent-ledger/patient/${patientId}`,
    options: { enabled: !!patientId, retry: false },
  });
}

export function useRecordConsentMutation() {
  const qc = useQueryClient();
  return useApiMutation<any, Record<string, any>>({
    endpoint: "/privacy/consent-ledger",
    method: "post",
    options: { onSuccess: () => qc.invalidateQueries({ queryKey: [KEY, "ledger"] }) },
  });
}

// ── B4 guardians ──────────────────────────────────────────────────────────────
export function useGuardiansQuery(patientId?: string) {
  return useApiQuery<any>({
    queryKey: [KEY, "guardians", patientId],
    endpoint: `/privacy/guardian/patient/${patientId}`,
    options: { enabled: !!patientId, retry: false },
  });
}

export function useAddGuardianMutation(patientId: string) {
  const qc = useQueryClient();
  return useApiMutation<any, Record<string, any>>({
    endpoint: `/privacy/guardian/patient/${patientId}`,
    method: "post",
    options: { onSuccess: () => qc.invalidateQueries({ queryKey: [KEY, "guardians", patientId] }) },
  });
}

export function useVerifyGuardianMutation(patientId: string) {
  const qc = useQueryClient();
  return useApiMutation<any, { id: string; verification_method: string }>({
    getEndpoint: (v) => `/privacy/guardian/${v.id}/verify`,
    method: "patch",
    transformRequest: (v) => ({ verification_method: v.verification_method }),
    options: { onSuccess: () => qc.invalidateQueries({ queryKey: [KEY, "guardians", patientId] }) },
  });
}

// ── B5 rights requests ────────────────────────────────────────────────────────
export function useRightsRequestsQuery(params: Record<string, any> = {}) {
  return useApiQuery<any>({
    queryKey: [KEY, "requests", params],
    endpoint: "/privacy/rights-requests",
    params,
    options: { retry: false },
  });
}

export function useCreateRightsRequestMutation() {
  const qc = useQueryClient();
  return useApiMutation<any, Record<string, any>>({
    endpoint: "/privacy/rights-requests",
    method: "post",
    options: { onSuccess: () => qc.invalidateQueries({ queryKey: [KEY, "requests"] }) },
  });
}

export function useUpdateRightsRequestMutation() {
  const qc = useQueryClient();
  return useApiMutation<any, { id: string; status: string; resolution_note?: string }>({
    getEndpoint: (v) => `/privacy/rights-requests/${v.id}`,
    method: "patch",
    transformRequest: (v) => ({ status: v.status, resolution_note: v.resolution_note }),
    options: { onSuccess: () => qc.invalidateQueries({ queryKey: [KEY, "requests"] }) },
  });
}

// ── B6 retention ──────────────────────────────────────────────────────────────
export function useRetentionPoliciesQuery() {
  return useApiQuery<any>({
    queryKey: [KEY, "retention"],
    endpoint: "/privacy/retention/policies",
    options: { retry: false },
  });
}

export function useSaveRetentionPolicyMutation() {
  const qc = useQueryClient();
  return useApiMutation<any, { record_type: string; retention_days: number; is_active: boolean }>({
    endpoint: "/privacy/retention/policies",
    method: "put",
    options: { onSuccess: () => qc.invalidateQueries({ queryKey: [KEY, "retention"] }) },
  });
}

export function useRunRetentionMutation() {
  return useApiMutation<any, { dry_run: boolean }>({
    endpoint: "/privacy/retention/run",
    method: "post",
  });
}
