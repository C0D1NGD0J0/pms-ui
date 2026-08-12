import { errorFormatter } from "@utils/helpers";
import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export const useReviewInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: ({
      iuid,
      data,
    }: {
      iuid: string;
      data: {
        overallCondition?: string;
        overallNotes?: { text: string; html?: string };
        refundAmount?: number;
      };
    }) => inspectionService.reviewInspection(cuid, iuid, data),
    onSuccess: (_, variables) => {
      message.success("Review submitted — awaiting tenant response");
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
        "Review Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to submit review. Please try again."
      );
    },
  });
};

export const useApproveInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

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
      openNotification(
        "error",
        "Approval Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to approve inspection. Please try again."
      );
    },
  });
};

export const useRejectInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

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
      openNotification(
        "error",
        "Rejection Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to reject inspection. Please try again."
      );
    },
  });
};

export const useCancelInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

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
      openNotification(
        "error",
        "Cancellation Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to cancel inspection. Please try again."
      );
    },
  });
};

export const useAddInspectionNote = (cuid: string) => {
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

export const useTriggerAIAnalysis = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: ({ iuid }: { iuid: string }) =>
      inspectionService.triggerAIAnalysis(cuid, iuid),
    onSuccess: (_, variables) => {
      message.success("AI analysis complete");
      queryClient.invalidateQueries({
        queryKey: ["inspection", cuid, variables.iuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "AI Analysis Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to run AI analysis. Please try again."
      );
    },
  });
};

export const useGenerateInspectionReport = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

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
      openNotification(
        "error",
        "Report Generation Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to generate report. Please try again."
      );
    },
  });
};
