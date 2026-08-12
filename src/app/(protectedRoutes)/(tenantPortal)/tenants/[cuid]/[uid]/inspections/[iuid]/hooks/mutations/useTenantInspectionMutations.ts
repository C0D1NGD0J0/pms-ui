import { errorFormatter } from "@utils/helpers";
import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  IDisputeInspection,
  IUpdateInspection,
} from "@interfaces/inspection.interface";

export const useTenantSaveDraft = (cuid: string) => {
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

export const useTenantSubmitInspection = (cuid: string) => {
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
        queryKey: ["tenant-inspections", cuid],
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

export const useTenantAcknowledgeInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid }: { iuid: string }) =>
      inspectionService.acknowledgeInspection(cuid, iuid),
    onSuccess: (_, variables) => {
      message.success("Inspection acknowledged");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
      queryClient.invalidateQueries({
        queryKey: ["tenant-inspections", cuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Acknowledgment Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to acknowledge inspection. Please try again."
      );
    },
  });
};

export const useTenantAddNote = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid, note }: { iuid: string; note: string }) =>
      inspectionService.addNote(cuid, iuid, { note }),
    onSuccess: (_, variables) => {
      message.success("Note added");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed to Add Note",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "An unexpected error occurred. Please try again."
      );
    },
  });
};

export const useTenantDisputeInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid, data }: { iuid: string; data: IDisputeInspection }) =>
      inspectionService.disputeInspection(cuid, iuid, data),
    onSuccess: (_, variables) => {
      message.success("Dispute submitted successfully");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
      queryClient.invalidateQueries({
        queryKey: ["tenant-inspections", cuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Dispute Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to submit dispute. Please try again."
      );
    },
  });
};
