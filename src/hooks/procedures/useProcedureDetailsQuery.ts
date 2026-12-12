import { useApiQuery } from "../useApiQuery";
import { Procedure } from "./useProcedureQuery";

export function useProcedureDetailsQuery(id?: string, options?: Record<string, unknown>) {
  return useApiQuery<Procedure>({
    queryKey: ["procedure", id],
    endpoint: `/procedures/${id}`,
    method: "get",
    options: {
      enabled: !!id,
      ...options,
    },
  });
}
