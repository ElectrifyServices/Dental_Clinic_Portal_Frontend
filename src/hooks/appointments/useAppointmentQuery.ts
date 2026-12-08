import { useApiQuery } from "../useApiQuery";

export function useAppointmentQuery(id?: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["appointments", id],
    endpoint: `/appointment/${id}`,
    method: "get",
    options: {
      enabled: !!id,
      staleTime: 0,
      refetchOnMount: "always",
    }
  });
}
