import React from "react";
import { useForm } from "@mantine/form";
import { propertyService } from "@services/property";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  ClientPropertyResponse,
  PropertyFormValues,
} from "@interfaces/property.interface";
import { usePropertyEditForm } from "@app/(protectedRoutes)/properties/[cuid]/hooks/forms/usePropertyEditForm";

const mockPush = jest.fn();
const mockOpenNotification = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("@store/index", () => ({
  useAuth: () => ({ client: { cuid: "client-123" } }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));
jest.mock("@services/property", () => ({
  propertyService: {
    getClientProperty: jest.fn(),
    updateClientProperty: jest.fn(),
    assignStaff: jest.fn(),
    unassignStaff: jest.fn(),
  },
}));

const mockGetProperty = propertyService.getClientProperty as jest.Mock;
const mockUpdateProperty = propertyService.updateClientProperty as jest.Mock;
const mockAssignStaff = propertyService.assignStaff as jest.Mock;
const mockUnassignStaff = propertyService.unassignStaff as jest.Mock;

const PID = "pid-1";
const DETAIL_KEY = [
  ...PROPERTY_QUERY_KEYS.getPropertyByPid("client-123", PID),
  "leases",
];

const detailResponse = {
  property: {
    pid: PID,
    name: "Kensington",
    images: [],
    documents: [],
    manager: { fullName: "Ada Lovelace" },
  },
  unitInfo: { currentUnits: 0 },
  hasLeaseHistory: false,
} as unknown as ClientPropertyResponse;

const savedImages = [
  {
    url: "https://s3.example.com/front.png",
    key: "properties/front.png",
    filename: "front.png",
    uploadedAt: "2026-10-18T10:00:00.000Z",
  },
];

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => "blob:front-preview");
  global.URL.revokeObjectURL = jest.fn();
});

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  // The detail page (with its "leases" include) was visited before editing
  queryClient.setQueryData(DETAIL_KEY, detailResponse);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    () => {
      const propertyForm = useForm<PropertyFormValues>({
        initialValues: {} as PropertyFormValues,
      });
      return {
        propertyForm,
        ...usePropertyEditForm({ propertyForm, pid: PID }),
      };
    },
    { wrapper }
  );
  return { queryClient, ...hook };
};

const pickPhoto = async (result: {
  current: ReturnType<typeof setup>["result"]["current"];
}) => {
  await waitFor(() => expect(result.current.propertyData).toBeDefined());
  const file = new File(["x"], "front.png", { type: "image/png" });
  act(() => {
    result.current.propertyForm.setFieldValue("images", [
      { file },
    ] as unknown as PropertyFormValues["images"]);
  });
  return file;
};

describe("usePropertyEditForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePendingMediaStore.setState({ itemsByScope: {} });
    mockGetProperty.mockResolvedValue(detailResponse);
  });

  it("seeds the detail cache with the saved images and navigates to the detail page", async () => {
    mockUpdateProperty.mockResolvedValue({
      success: true,
      data: { pid: PID, images: savedImages, documents: [] },
    });
    const { result, queryClient } = setup();
    await pickPhoto(result);

    await act(async () => {
      result.current.handleUpdate();
    });

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(`/properties/client-123/${PID}`)
    );
    const detail = queryClient.getQueryData<ClientPropertyResponse>(DETAIL_KEY);
    expect(detail?.property.images).toEqual(savedImages);
    // Populated fields are kept until the refetch replaces them
    expect(detail?.property.manager).toEqual({ fullName: "Ada Lovelace" });
    expect(queryClient.getQueryState(DETAIL_KEY)?.isInvalidated).toBe(true);
    expect(mockUpdateProperty).toHaveBeenCalledWith(
      "client-123",
      PID,
      expect.objectContaining({ images: [{ file: expect.any(File) }] })
    );
    expect(result.current.propertyMedia.pendingMedia).toHaveLength(0);
  });

  it("keeps the picked photo as failed and stays on the page when the save fails", async () => {
    mockUpdateProperty.mockRejectedValue({
      response: { data: { message: "Upload rejected" } },
    });
    const { result } = setup();
    const file = await pickPhoto(result);

    await act(async () => {
      result.current.handleUpdate();
    });

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Update Failed",
        "Upload rejected"
      )
    );
    expect(mockPush).not.toHaveBeenCalled();
    expect(result.current.propertyMedia.findByFile(file)?.status).toBe(
      "failed"
    );
  });

  it("prefills the manager and staff by uid and assigns/unassigns staff by uid", async () => {
    mockGetProperty.mockResolvedValue({
      ...detailResponse,
      property: {
        ...detailResponse.property,
        managedBy: "507f1f77bcf86cd799439011",
        managedByUid: "MANAGER00001",
        assignedStaff: [
          { uid: "STAFFUID0001", fullName: "Kept" },
          { uid: "STAFFUID0002", fullName: "Removed" },
        ],
      },
    });
    mockAssignStaff.mockResolvedValue({});
    mockUnassignStaff.mockResolvedValue({});
    const { result, queryClient } = setup();
    queryClient.removeQueries({ queryKey: DETAIL_KEY });

    await waitFor(() =>
      expect(result.current.propertyForm.values.managedBy).toBe("MANAGER00001")
    );
    expect(result.current.propertyForm.values.assignedStaff).toEqual([
      "STAFFUID0001",
      "STAFFUID0002",
    ]);

    act(() => {
      result.current.propertyForm.setFieldValue("assignedStaff", [
        "STAFFUID0001",
        "STAFFUID0003",
      ]);
    });
    await act(async () => {
      result.current.handleUpdate();
    });

    await waitFor(() =>
      expect(mockAssignStaff).toHaveBeenCalledWith(
        "client-123",
        PID,
        "STAFFUID0003"
      )
    );
    expect(mockUnassignStaff).toHaveBeenCalledWith(
      "client-123",
      PID,
      "STAFFUID0002"
    );
    expect(mockAssignStaff).toHaveBeenCalledTimes(1);
    // An unchanged manager is not resent
    expect(mockUpdateProperty).not.toHaveBeenCalled();
  });

  it("shows an API field error on the field, e.g. a duplicate address", async () => {
    mockUpdateProperty.mockRejectedValue({
      response: {
        data: {
          message:
            "A property with this address already exists for this client",
          errorInfo: {
            "address.fullAddress": [
              "A property with this address already exists for this client",
            ],
          },
        },
      },
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.propertyData).toBeDefined());
    act(() => {
      result.current.propertyForm.setFieldValue("name", "Kensington North");
    });

    await act(async () => {
      result.current.handleUpdate();
    });

    await waitFor(() =>
      expect(result.current.propertyForm.errors["address.fullAddress"]).toBe(
        "A property with this address already exists for this client"
      )
    );
    expect(result.current.propertyForm.isTouched("address.fullAddress")).toBe(
      true
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  describe("staff edits held for approval", () => {
    const editName = async (result: ReturnType<typeof setup>["result"]) => {
      await waitFor(() => expect(result.current.propertyData).toBeDefined());
      act(() => {
        result.current.propertyForm.setFieldValue("name", "Kensington North");
        result.current.propertyForm.setFieldValue("description", {
          text: "Freshly painted",
        } as PropertyFormValues["description"]);
      });
      await act(async () => {
        result.current.handleUpdate();
      });
    };

    it("says some changes are saved when the rest wait for a manager", async () => {
      mockUpdateProperty.mockResolvedValue({
        success: true,
        data: {
          pid: PID,
          images: [],
          documents: [],
          heldForApproval: ["name"],
        },
      });
      const { result } = setup();
      await editName(result);

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "success",
          "Property Updated",
          "Some changes are saved. The rest will appear on the property once a manager approves them."
        )
      );
    });

    it("says the changes were submitted when all of them wait", async () => {
      mockUpdateProperty.mockResolvedValue({
        success: true,
        data: {
          pid: PID,
          images: [],
          documents: [],
          heldForApproval: ["name", "description"],
        },
      });
      const { result } = setup();
      await editName(result);

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "success",
          "Changes Submitted for Approval",
          expect.stringContaining("submitted for approval")
        )
      );
    });

    it("sends the whole address when any part of it changes", async () => {
      mockGetProperty.mockResolvedValue({
        ...detailResponse,
        property: {
          ...detailResponse.property,
          address: {
            fullAddress: "12 Maple St",
            streetNumber: "12",
            unitNumber: "",
          },
        },
      });
      mockUpdateProperty.mockResolvedValue({
        success: true,
        data: { pid: PID },
      });
      const { result, queryClient } = setup();
      queryClient.removeQueries({ queryKey: DETAIL_KEY });
      await waitFor(() =>
        expect(result.current.propertyForm.values.address?.fullAddress).toBe(
          "12 Maple St"
        )
      );

      act(() => {
        result.current.propertyForm.setFieldValue("address.unitNumber", "4");
      });
      await act(async () => {
        result.current.handleUpdate();
      });

      await waitFor(() =>
        expect(mockUpdateProperty).toHaveBeenCalledWith("client-123", PID, {
          address: {
            fullAddress: "12 Maple St",
            streetNumber: "12",
            unitNumber: "4",
          },
        })
      );
    });
  });
});
