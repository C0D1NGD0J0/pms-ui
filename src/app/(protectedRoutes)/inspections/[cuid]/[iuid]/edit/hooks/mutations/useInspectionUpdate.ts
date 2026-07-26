import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { IUpdateInspection } from "@interfaces/inspection.interface";

export const useSaveInspectionDraft = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid, data }: { iuid: string; data: IUpdateInspection }) =>
      inspectionService.updateInspection(cuid, iuid, data),
    onSuccess: (_, variables) => {
      message.success("Draft saved successfully");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to save draft"
      );
    },
  });
};

export const useSubmitInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid }: { iuid: string }) =>
      inspectionService.submitInspection(cuid, iuid),
    onSuccess: (_, variables) => {
      message.success("Inspection submitted successfully");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
      queryClient.invalidateQueries({
        queryKey: ["inspections", cuid],
      });
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to submit inspection"
      );
    },
  });
};
