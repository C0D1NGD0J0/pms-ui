import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export const useApproveInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({
      iuid,
      refundAmount,
    }: {
      iuid: string;
      refundAmount?: number;
    }) => inspectionService.approveInspection(cuid, iuid, refundAmount),
    onSuccess: (_, variables) => {
      message.success("Inspection approved successfully");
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
          "Failed to approve inspection"
      );
    },
  });
};

export const useRejectInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({
      iuid,
      disputeNotes,
    }: {
      iuid: string;
      disputeNotes: string;
    }) =>
      inspectionService.disputeInspection(cuid, iuid, {
        disputeNotes: { text: disputeNotes, html: disputeNotes },
      }),
    onSuccess: (_, variables) => {
      message.success("Inspection rejected");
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
          "Failed to reject inspection"
      );
    },
  });
};

export const useCancelInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid }: { iuid: string }) =>
      inspectionService.cancelInspection(cuid, iuid),
    onSuccess: (_, variables) => {
      message.success("Inspection cancelled");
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
          "Failed to cancel inspection"
      );
    },
  });
};

export const useAddInspectionNote = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({
      iuid,
      note,
      html,
    }: {
      iuid: string;
      note: string;
      html?: string;
    }) => inspectionService.addNote(cuid, iuid, { note, html }),
    onSuccess: (_, variables) => {
      message.success("Note added");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message || error?.message || "Failed to add note"
      );
    },
  });
};

export const useGenerateInspectionReport = (cuid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  return useMutation({
    mutationFn: ({
      iuid,
      includePhotos = true,
    }: {
      iuid: string;
      includePhotos?: boolean;
    }) => inspectionService.generateReport(cuid, iuid, includePhotos),
    onSuccess: (response, variables) => {
      const url = response.data?.data?.url;
      if (!url) {
        message.success(
          "Report is being generated. Refresh in a few moments to download."
        );
      }
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to generate report"
      );
    },
  });
};
