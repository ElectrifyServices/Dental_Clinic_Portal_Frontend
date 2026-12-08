import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";

export interface DeleteConsentFormVariables {
  id: string;
}

export function useDeleteConsentFormMutation() {
  const queryClient = useQueryClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, DeleteConsentFormVariables>({
    getEndpoint: (variables) => `/consent/${variables.id}`,
    method: "delete",
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["consent"] });
      },
    },
  });
}
