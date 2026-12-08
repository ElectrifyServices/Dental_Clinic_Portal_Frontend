import { useApiQuery } from "../useApiQuery";

export interface PatientActiveResponse {
  count: number;
  [key: string]: unknown;
}

export function usePatientActiveQuery() {
  return useApiQuery<PatientActiveResponse>({
    queryKey: ["patients", "active"],
    endpoint: "/patient/stats/active",
    method: "get",
  });
}
