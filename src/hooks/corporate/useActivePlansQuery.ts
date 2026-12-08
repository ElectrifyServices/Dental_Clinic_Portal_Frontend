import { keepPreviousData } from "@tanstack/react-query";
import { useApiQuery } from "../useApiQuery";

export function useActivePlansQuery(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["activePlans"],
    endpoint: "/employee/plans/active",
    method: "get",
    options: {
      enabled,
      staleTime: 5 * 60 * 1000,
      placeholderData: keepPreviousData,
    },
  });
}
