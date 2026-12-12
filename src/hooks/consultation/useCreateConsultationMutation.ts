/* eslint-disable @typescript-eslint/no-explicit-any */
import { useApiMutation } from "../useApiMutation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ConsultationResponse,
  CreateConsultationVariables,
} from "../../types/consultationTypes";

export function useCreateConsultationMutation() {
  const queryClient = useQueryClient();

  return useApiMutation<ConsultationResponse, CreateConsultationVariables>({
    endpoint: "/consultations",
    method: "post",
    transformRequest: (variables: any) => {
      const fileAttachments = (variables.attachments || []).filter(
        (f: any) => f instanceof File || f instanceof Blob,
      );
      if (fileAttachments.length > 0) {
        const formData = new FormData();
        Object.keys(variables).forEach((key) => {
          if (key === "attachments") {
            fileAttachments.forEach((file: File) => {
              formData.append("attachments", file);
            });
          } else if (variables[key] !== undefined && variables[key] !== null) {
            if (typeof variables[key] === "object") {
              formData.append(key, JSON.stringify(variables[key]));
            } else {
              formData.append(key, String(variables[key]));
            }
          }
        });
        return formData;
      }
      return variables;
    },
    headers: () => undefined,
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["consultations"] });
      },
    },
  });
}
