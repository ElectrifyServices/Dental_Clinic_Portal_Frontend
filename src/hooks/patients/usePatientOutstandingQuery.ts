/* eslint-disable @typescript-eslint/no-explicit-any */
import { useApiQuery } from "../useApiQuery";

export interface PatientOutstandingResponse {
  count: number;
  [key: string]: any;
}

export function usePatientOutstandingQuery() {
  return useApiQuery<PatientOutstandingResponse>({
    queryKey: ["patients", "outstanding"],
    endpoint: "/patient/stats/pending-billing",
    method: "get",
  });
}
