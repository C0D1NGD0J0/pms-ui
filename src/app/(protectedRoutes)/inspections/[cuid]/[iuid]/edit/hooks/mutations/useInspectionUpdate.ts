import { errorFormatter } from "@utils/helpers";
import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { IUpdateInspection } from "@interfaces/inspection.interface";

export const useSaveInspectionDraft = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: ({
      iuid,
      data,
      mediaFiles,
    }: {
      iuid: string;
      data: IUpdateInspection;
      mediaFiles?: { roomIndex: number; file: File }[];
    }) => inspectionService.updateInspection(cuid, iuid, data, mediaFiles),
    onSuccess: (_, variables) => {
      message.success("Draft saved successfully");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed to Save Draft",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "An unexpected error occurred. Please try again."
      );
    },
  });
};

export const useSubmitInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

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
      openNotification(
        "error",
        "Submission Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to submit inspection. Please try again."
      );
    },
  });
};
