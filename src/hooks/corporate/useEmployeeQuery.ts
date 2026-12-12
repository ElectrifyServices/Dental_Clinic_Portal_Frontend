import { useApiQuery } from "../useApiQuery";

export function useEmployeeQuery(id?: string, options?: { enabled?: boolean; refetchOnMount?: boolean | "always" }) {
  const enabled = (options?.enabled ?? true) && !!id;
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["member", id],
    endpoint: `/member/${id}`,
    method: "get",
    options: {
      enabled,
      staleTime: 0,
      ...(options?.refetchOnMount !== undefined && { refetchOnMount: options.refetchOnMount }),
    },
  });
}
