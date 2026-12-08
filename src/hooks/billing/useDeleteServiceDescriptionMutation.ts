import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";

export interface DeleteServiceDescriptionVariables {
  id: string;
}

export function useDeleteServiceDescriptionMutation() {
  const queryClient = useQueryClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, DeleteServiceDescriptionVariables>({
    getEndpoint: (variables) => `/billingDescription/${variables.id}`,
    method: "delete",
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["billingDescriptions"] });
      },
    },
  });
}
