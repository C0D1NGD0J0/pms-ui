import { useAuth } from "@src/store";
import { invitationService } from "@services/invite";
import { propertyService } from "@services/property";
import { useTableData } from "@components/Table/hook";
import { FilterOption } from "@interfaces/utils.interface";
import { propertyUnitService } from "@services/propertyUnit";
import { useNotification, useErrorHandler } from "@src/hooks";
import { IInvitationFormData } from "@interfaces/invitation.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  sanitizeInvitationFormData,
  InvitationFormValues,
} from "@src/validations";

const transformFormDataToAPIFormat = (
  formData: InvitationFormValues
): Partial<IInvitationFormData> => {
  const transformed: Partial<IInvitationFormData> = {
    personalInfo: formData.personalInfo,
    inviteeEmail: formData.inviteeEmail,
    role: formData.role,
    metadata: formData.metadata,
    status: formData.status,
    employeeInfo: formData.employeeInfo,
  };

  if (formData.vendorInfo) {
    transformed.vendorInfo = {
      ...formData.vendorInfo,
      serviceAreas: formData.vendorInfo.serviceAreas?.maxDistance
        ? { maxDistance: formData.vendorInfo.serviceAreas.maxDistance }
        : undefined,
    };
  }

  if (formData.tenantInfo) {
    transformed.tenantInfo = formData.tenantInfo;
  }

  if (formData.ownerInfo) {
    transformed.ownerInfo = formData.ownerInfo;
  }

  return transformed;
};

export const useGetInvitations = (cuid: string) => {
  const sortOptions: FilterOption[] = [
    { label: "All", value: "" },
    { label: "Status", value: "status" },
    { label: "Email", value: "inviteeEmail" },
    { label: "Date Invited", value: "createdAt" },
  ];

  const fetchInvitations = async (params: any) => {
    const queryParams = {
      pagination: {
        page: params.page || 1,
        limit: params.limit || 10,
        ...(params.sortBy && { sortBy: params.sortBy }),
        ...(params.order && { order: params.order }),
      },
      filter: {
        ...(params.status && { status: params.status }),
        ...(params.role && { role: params.role }),
      },
    };
    return await invitationService.getInvitations(cuid, queryParams);
  };

  const tableData = useTableData({
    queryKeys: [`/invitations/${cuid}`, cuid],
    fetchFn: fetchInvitations,
    paginationConfig: {
      initialLimit: 5,
    },
  });

  const invitations = (tableData.data?.data || []).filter(
    (inv: any) => inv.status?.toLowerCase() !== "accepted"
  );

  return {
    filterOptions: sortOptions,
    pagination: tableData?.pagination || {},
    invitations,
    handleSortDirectionChange: tableData.handleSortDirectionChange,
    handlePageChange: tableData.handlePageChange,
    totalCount: tableData.data?.pagination.total || 0,
    handleSortByChange: tableData.handleSortByChange,
    handleFilterChange: tableData.handleFilterChange,
  };
};

export function useInvitationEdit() {
  const { client } = useAuth();
  const { message } = useNotification();
  const { handleValidationError } = useErrorHandler();
  const queryClient = useQueryClient();

  const updateInvitationMutation = useMutation({
    mutationFn: ({
      iuid,
      data,
    }: {
      iuid: string;
      data: InvitationFormValues;
    }) =>
      invitationService.updateInvitation(
        client?.cuid || "",
        iuid,
        transformFormDataToAPIFormat(data)
      ),
    onSuccess: (response) => {
      message.success(response.message || "Invitation updated successfully");
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${client?.cuid}`, client?.cuid],
      });
    },
    onError: (error: any) => {
      handleValidationError(error);
    },
  });

  const handleUpdate = async (iuid: string, values: InvitationFormValues) => {
    try {
      const sanitizedData = sanitizeInvitationFormData(values);
      await updateInvitationMutation.mutateAsync({ iuid, data: sanitizedData });
    } catch {
      // Error already handled by updateInvitationMutation onError
    }
  };

  return {
    handleUpdate,
    isUpdating: updateInvitationMutation.isPending,
    updateError: updateInvitationMutation.error,
    isSuccess: updateInvitationMutation.isSuccess,
  };
}

export function useInvitationForm() {
  const { client } = useAuth();
  const { message } = useNotification();
  const { handleValidationError } = useErrorHandler();

  const sendInvitationMutation = useMutation({
    mutationFn: (data: InvitationFormValues) =>
      invitationService.sendInvite(
        client?.cuid || "",
        transformFormDataToAPIFormat(data)
      ),
    onSuccess: (response) => {
      message.success(response.message || "Invitation sent successfully");
    },
    onError: (error: any) => {
      handleValidationError(error);
    },
  });

  const handleSubmit = async (values: InvitationFormValues) => {
    try {
      const sanitizedData = sanitizeInvitationFormData(values);
      await sendInvitationMutation.mutateAsync(sanitizedData);
    } catch {
      // Error already handled by sendInvitationMutation onError
    }
  };

  return {
    handleSubmit,
    isSubmitting: sendInvitationMutation.isPending,
    submitError: sendInvitationMutation.error,
    isSuccess: sendInvitationMutation.isSuccess,
  };
}

/**
 * Property and unit choices for an owner invitation: the owner is invited for one unit
 * in a building this account manages.
 */
export const useOwnerUnitOptions = (
  cuid: string,
  pid: string,
  enabled: boolean
) => {
  const { data: properties = [], isLoading: isLoadingProperties } = useQuery({
    queryKey: ["owner-invite-properties", cuid],
    queryFn: async () =>
      (await propertyService.getClientProperties(cuid))?.items || [],
    enabled: !!cuid && enabled,
    staleTime: 5 * 60 * 1000,
  });

  const { data: units = [], isLoading: isLoadingUnits } = useQuery({
    queryKey: ["owner-invite-units", cuid, pid],
    queryFn: async () =>
      (await propertyUnitService.getPropertyUnits(cuid, pid))?.items || [],
    enabled: !!cuid && !!pid && enabled,
    staleTime: 5 * 60 * 1000,
  });

  return {
    // For the "add a missing unit" link
    cuid,
    propertyOptions: properties.map((p) => ({ value: p.pid, label: p.name })),
    unitOptions: units.map((u) => ({ value: u.puid, label: u.unitNumber })),
    isLoadingProperties,
    isLoadingUnits,
  };
};
