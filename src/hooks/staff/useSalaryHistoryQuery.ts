import { useApiQuery } from "../useApiQuery";

export function useSalaryHistoryQuery(staffId: string | undefined) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["salaryHistory", staffId],
    endpoint: `/staffPaymentHistory/${staffId}`,
    method: "post",
    options: {
      enabled: !!staffId,
    },
  });
}
