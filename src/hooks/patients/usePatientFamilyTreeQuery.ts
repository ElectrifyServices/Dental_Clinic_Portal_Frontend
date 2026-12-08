import { useApiQuery } from "../useApiQuery";

export const usePatientFamilyTreeQuery = (patientId: string) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["patientFamilyTree", patientId],
    endpoint: `/patient/patient-family-tree/${patientId}`,
    method: "get",
    options: {
      enabled: !!patientId,
      refetchOnWindowFocus: false,
      refetchOnMount: 'always',
    },
  });
};
