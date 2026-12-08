import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";

export interface UpdateServiceDescriptionVariables {
  id: string;
  name?: string;
  rate?: number;
  [key: string]: unknown;
}

export function useUpdateServiceDescriptionMutation() {
  const queryClient = useQueryClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, UpdateServiceDescriptionVariables>({
    getEndpoint: (variables) => `/billingDescription/${variables.id}`,
    method: "patch",
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["billingDescriptions"] });
      },
    },
  });
}
