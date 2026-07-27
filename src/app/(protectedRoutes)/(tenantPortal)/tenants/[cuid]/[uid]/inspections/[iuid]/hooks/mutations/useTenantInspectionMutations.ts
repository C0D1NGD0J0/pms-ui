import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  IDisputeInspection,
  IUpdateInspection,
} from "@interfaces/inspection.interface";

export const useTenantSaveDraft = (cuid: string) => {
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

export const useTenantSubmitInspection = (cuid: string) => {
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
        queryKey: ["tenant-inspections", cuid],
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

export const useTenantAcknowledgeInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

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
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to acknowledge inspection"
      );
    },
  });
};

export const useTenantDisputeInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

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
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to submit dispute"
      );
    },
  });
};
