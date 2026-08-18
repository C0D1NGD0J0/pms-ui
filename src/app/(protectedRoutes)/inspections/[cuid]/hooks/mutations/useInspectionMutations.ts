import { errorFormatter } from "@utils/helpers";
import { inspectionService } from "@services/inspection";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { ICreateInspection } from "@interfaces/inspection.interface";

export const useCreateInspection = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification, message } = useNotification();

  return useMutation({
    mutationFn: (data: ICreateInspection) =>
      inspectionService.createInspection(cuid, data),
    onSuccess: () => {
      message.success("Inspection scheduled successfully");
      queryClient.invalidateQueries({
        queryKey: ["inspections", cuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Scheduling Failed",
        errorFormatter(error) ||
          error?.response?.data?.message ||
          error?.message ||
          "Failed to schedule inspection. Please try again."
      );
    },
  });
};
