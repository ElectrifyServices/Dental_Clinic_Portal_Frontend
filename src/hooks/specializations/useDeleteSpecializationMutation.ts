import { useApiMutation } from "../useApiMutation";

export function useDeleteSpecializationMutation() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiMutation<any, string>({
    getEndpoint: (id) => `/specialization/delete/${id}`,
    method: "delete",
  });
}
