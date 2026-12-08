import { useQueryClient } from "@tanstack/react-query";
import { useApiQuery } from "../useApiQuery";
import { useApiMutation } from "../useApiMutation";

// Query for fetching Allergies
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useAllergiesQuery = (options?: any) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["allergies"],
    endpoint: "/patientMedical/allergies",
    method: "get",
    options,
  });
};

// Mutation for creating Allergy
export const useCreateAllergyMutation = () => {
  const queryClient = useQueryClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, { allergy_name: string; is_custom: boolean }>({
    endpoint: "/patientMedical/allergies",
    method: "post",
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["allergies"] });
      },
    },
  });
};

// Mutation for deleting Allergy
export const useDeleteAllergyMutation = () => {
  const queryClient = useQueryClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, string>({
    getEndpoint: (id: string) => `/patientMedical/allergies/${id}`,
    method: "delete",
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["allergies"] });
      },
    },
  });
};
