import { useApiQuery } from "../useApiQuery";

export function useUnbilledItemsQuery(patientId: string, memberId?: string, options?: Record<string, unknown>) {
  let endpoint = `/invoice/unbilled-items`;
  if (memberId) {
    endpoint += `?member_id=${memberId}`;
  } else {
    endpoint += `?patientId=${patientId}`;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["unbilledItems", patientId, memberId],
    endpoint,
    method: "get",
    options: {
      staleTime: 0,
      gcTime: 0,
      cacheTime: 0,
      refetchOnMount: "always",
      ...options,
    },
  });
}
