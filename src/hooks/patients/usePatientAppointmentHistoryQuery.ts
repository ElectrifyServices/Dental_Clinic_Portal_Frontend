import { useApiQuery } from "../useApiQuery";

export const usePatientAppointmentHistoryQuery = (patientId: string) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["patientAppointmentHistory", patientId],
    endpoint: `/patient/appointment-history/${patientId}`,
    method: "post",
    // Assuming it accepts an empty body or simple pagination
    options: {
      enabled: !!patientId,
      refetchOnWindowFocus: false,
      refetchOnMount: 'always',
    },
  });
};
