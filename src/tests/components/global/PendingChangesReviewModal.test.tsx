import "@testing-library/jest-dom";
import React from "react";
import userEvent from "@testing-library/user-event";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { waitFor, render, screen, within } from "@testing-library/react";
import {
  PendingChangesReviewModal,
  EntityType,
} from "@components/PendingChangesReviewModal";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

jest.mock("@hooks/useUnifiedPermissions");

const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

const TWO_HOURS_AGO = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

const baseLease = {
  leaseNumber: "L-1001",
  updatedAt: TWO_HOURS_AGO,
  fees: { rentAmount: 1200, currency: "USD" },
  duration: { endDate: "2026-12-31" },
  status: "active",
};

const basePendingChanges = {
  changes: {
    "fees.rentAmount": 1500,
    "duration.endDate": "2027-06-30",
    status: "pending",
    updatedBy: "user-1",
    updatedAt: TWO_HOURS_AGO,
    displayName: "Jane Manager",
  },
};

interface RenderOverrides {
  visible?: boolean;
  entityType?: EntityType;
  entity?: Record<string, unknown> | null;
  pendingChanges?: Record<string, unknown> | null;
  isLoading?: boolean;
  onApprove?: jest.Mock;
  onReject?: jest.Mock;
}

const renderModal = (overrides: RenderOverrides = {}) => {
  const props = {
    visible: true,
    entityType: "lease" as EntityType,
    entity: baseLease,
    pendingChanges: basePendingChanges,
    requesterName: "Jane Manager",
    onSuccess: jest.fn(),
    onCancel: jest.fn(),
    onApprove: jest.fn().mockResolvedValue(undefined),
    onReject: jest.fn().mockResolvedValue(undefined),
    isLoading: false,
    ...overrides,
  };

  const user = userEvent.setup();
  const utils = render(<PendingChangesReviewModal {...props} />);
  return { ...utils, props, user };
};

const getHeaderCloseButton = (container: HTMLElement) => {
  const closeButton = container.querySelector<HTMLButtonElement>(
    ".modal-header .modal-close"
  );
  if (!closeButton) throw new Error("Header close button not found");
  return closeButton;
};

const setManagerPermission = (isManagerOrAbove: boolean) => {
  mockUseUnifiedPermissions.mockReturnValue({
    isManagerOrAbove,
  } as ReturnType<typeof useUnifiedPermissions>);
};

describe("PendingChangesReviewModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setManagerPermission(true);
  });

  describe("rendering", () => {
    it("renders nothing when entity is missing", () => {
      const { container } = renderModal({ entity: null });
      expect(container).toBeEmptyDOMElement();
    });

    it("renders nothing when pendingChanges is missing", () => {
      const { container } = renderModal({ pendingChanges: null });
      expect(container).toBeEmptyDOMElement();
    });

    it("renders nothing when not visible", () => {
      renderModal({ visible: false });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it.each<[EntityType, string]>([
      ["property", "Property Changes Review"],
      ["lease", "Lease Changes Review"],
      ["unit", "Unit Changes Review"],
    ])("shows the %s title", (entityType, title) => {
      renderModal({
        entityType,
        entity: { ...baseLease, name: "Maple Court", unitNumber: "4B" },
      });
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    });

    it.each<[EntityType, Record<string, unknown>, string]>([
      ["property", { name: "Maple Court" }, "Maple Court"],
      ["property", {}, "Property"],
      ["lease", { leaseNumber: "L-1001" }, "Lease #L-1001"],
      ["lease", {}, "Lease"],
      ["unit", { unitNumber: "4B" }, "4B"],
      ["unit", {}, "Unit"],
    ])("shows the %s entity name", (entityType, extraFields, expectedName) => {
      renderModal({
        entityType,
        entity: { updatedAt: TWO_HOURS_AGO, ...extraFields },
      });
      expect(
        screen.getByRole("heading", { level: 3, name: expectedName })
      ).toBeInTheDocument();
    });

    it("shows the requester name and relative request time", () => {
      renderModal();
      expect(screen.getByText("Jane Manager")).toBeInTheDocument();
      expect(screen.getByText(/about 2 hours ago/)).toBeInTheDocument();
    });

    it.each([
      ["missing", undefined],
      ["invalid", "not-a-date"],
    ])("omits the request time when updatedAt is %s", (_, updatedAt) => {
      renderModal({ entity: { leaseNumber: "L-1001", updatedAt } });
      expect(
        screen.getByRole("heading", { level: 3, name: "Lease #L-1001" })
      ).toBeInTheDocument();
      expect(screen.getByText("Jane Manager")).toBeInTheDocument();
      expect(screen.queryByText(/•/)).not.toBeInTheDocument();
    });

    it("excludes metadata keys from the change count and list", () => {
      const { container } = renderModal();
      expect(screen.getByText("3 fields changed")).toBeInTheDocument();
      expect(container.querySelectorAll(".field-change")).toHaveLength(3);
      expect(screen.queryByText("Updated By")).not.toBeInTheDocument();
      expect(screen.queryByText("Display Name")).not.toBeInTheDocument();
    });

    it("uses singular wording for a single change", () => {
      renderModal({ pendingChanges: { changes: { status: "pending" } } });
      expect(screen.getByText("1 field changed")).toBeInTheDocument();
    });

    it("shows zero changes when changes object is absent", () => {
      renderModal({ pendingChanges: {} });
      expect(screen.getByText("0 fields changed")).toBeInTheDocument();
    });
  });

  describe("field comparison", () => {
    const getFieldChange = (container: HTMLElement, label: string) => {
      const fieldChange = Array.from(
        container.querySelectorAll<HTMLElement>(".field-change")
      ).find((element) => within(element).queryByText(label));
      if (!fieldChange) throw new Error(`No field change labelled "${label}"`);
      return fieldChange;
    };

    it("shows current and proposed values for nested and top-level keys", () => {
      const { container } = renderModal();

      const rent = getFieldChange(container, "Monthly Rent");
      expect(rent.querySelector(".value-content.current")).toHaveTextContent(
        "1200"
      );
      expect(rent.querySelector(".value-content.proposed")).toHaveTextContent(
        "1500"
      );

      const endDate = getFieldChange(container, "Lease End Date");
      expect(endDate.querySelector(".value-content.current")).toHaveTextContent(
        "2026-12-31"
      );
      expect(
        endDate.querySelector(".value-content.proposed")
      ).toHaveTextContent("2027-06-30");

      const status = getFieldChange(container, "Status");
      expect(status.querySelector(".value-content.current")).toHaveTextContent(
        "active"
      );
      expect(status.querySelector(".value-content.proposed")).toHaveTextContent(
        "pending"
      );
    });

    it("formats missing, boolean and object values", () => {
      const { container } = renderModal({
        entityType: "property",
        entity: {
          name: "Maple Court",
          updatedAt: TWO_HOURS_AGO,
          amenities: { pool: false },
        },
        pendingChanges: {
          changes: {
            "amenities.pool": true,
            "specifications.bedrooms": 3,
            "address.coordinates": { lat: 1, lng: 2 },
          },
        },
      });

      const pool = getFieldChange(container, "Swimming Pool");
      expect(pool.querySelector(".value-content.current")).toHaveTextContent(
        "No"
      );
      expect(pool.querySelector(".value-content.proposed")).toHaveTextContent(
        "Yes"
      );

      const bedrooms = getFieldChange(container, "Bedrooms");
      expect(
        bedrooms.querySelector(".value-content.current")
      ).toHaveTextContent("Not set");

      const coordinates = getFieldChange(container, "Coordinates");
      expect(
        coordinates.querySelector(".value-content.proposed")
      ).toHaveTextContent('"lat": 1');
    });

    it.each<[string, EntityType, string]>([
      ["specifications.floors", "property", "Number of Floors"],
      ["financialDetails.securityDeposit", "lease", "Security Deposit"],
      ["address.zipCode", "property", "ZIP/Postal Code"],
      ["coTenants.email", "lease", "Tenant Email"],
      ["property.address", "lease", "Property Address"],
      ["yearBuilt", "property", "Year Built"],
      ["name", "property", "Property Name"],
      ["name", "unit", "Unit Name"],
      ["customSection.parkingSpotNumber", "property", "Parking Spot Number"],
      ["petPolicy", "lease", "Pet Policy"],
    ])("labels %s on a %s as %s", (key, entityType, expectedLabel) => {
      renderModal({
        entityType,
        entity: { ...baseLease, name: "Maple Court", unitNumber: "4B" },
        pendingChanges: { changes: { [key]: "new value" } },
      });
      expect(screen.getByText(expectedLabel)).toBeInTheDocument();
    });
  });

  describe("permissions", () => {
    it("shows approve, reject and approval notes for managers", () => {
      renderModal();
      expect(
        screen.getByRole("button", { name: "Approve Changes" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Reject Changes" })
      ).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Add any notes about this approval...")
      ).toBeInTheDocument();
    });

    it("hides review actions for users below manager", () => {
      setManagerPermission(false);
      renderModal();
      expect(
        screen.queryByRole("button", { name: "Approve Changes" })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Reject Changes" })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByPlaceholderText("Add any notes about this approval...")
      ).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    });
  });

  describe("approve flow", () => {
    it("approves without notes and calls onSuccess", async () => {
      const { props, user } = renderModal();

      await user.click(screen.getByRole("button", { name: "Approve Changes" }));

      expect(props.onApprove).toHaveBeenCalledWith(undefined);
      await waitFor(() => expect(props.onSuccess).toHaveBeenCalledTimes(1));
      expect(mockOpenNotification).not.toHaveBeenCalled();
    });

    it("passes trimmed approval notes", async () => {
      const { props, user } = renderModal();

      await user.type(
        screen.getByPlaceholderText("Add any notes about this approval..."),
        "  Looks good  "
      );
      await user.click(screen.getByRole("button", { name: "Approve Changes" }));

      expect(props.onApprove).toHaveBeenCalledWith("Looks good");
      await waitFor(() => expect(props.onSuccess).toHaveBeenCalled());
    });

    it("shows the API error message when approval fails", async () => {
      const onApprove = jest.fn().mockRejectedValue({
        response: { data: { message: "Changes already processed" } },
      });
      const { props, user } = renderModal({ onApprove });

      await user.click(screen.getByRole("button", { name: "Approve Changes" }));

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "error",
          "Approval Failed",
          "Changes already processed"
        )
      );
      expect(props.onSuccess).not.toHaveBeenCalled();
    });

    it("falls back to the default message when approval error has none", async () => {
      const onApprove = jest.fn().mockRejectedValue({});
      const { user } = renderModal({ onApprove });

      await user.click(screen.getByRole("button", { name: "Approve Changes" }));

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "error",
          "Approval Failed",
          "Failed to approve changes. Please try again."
        )
      );
    });
  });

  describe("reject flow", () => {
    const openRejectForm = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole("button", { name: "Reject Changes" }));
    };

    it("swaps to the rejection form", async () => {
      const { user } = renderModal();

      await openRejectForm(user);

      expect(
        screen.getByPlaceholderText(
          "Please provide a reason for rejecting these changes..."
        )
      ).toBeInTheDocument();
      expect(
        screen.queryByPlaceholderText("Add any notes about this approval...")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Approve Changes" })
      ).not.toBeInTheDocument();
    });

    it("disables confirmation until a non-blank reason is entered", async () => {
      const { user } = renderModal();
      await openRejectForm(user);

      const confirmButton = screen.getByRole("button", {
        name: "Confirm Rejection",
      });
      expect(confirmButton).toBeDisabled();

      const reasonInput = screen.getByPlaceholderText(
        "Please provide a reason for rejecting these changes..."
      );
      await user.type(reasonInput, "   ");
      expect(confirmButton).toBeDisabled();

      await user.type(reasonInput, "Rent too high");
      expect(confirmButton).toBeEnabled();
    });

    it("rejects with a trimmed reason and calls onSuccess", async () => {
      const { props, user } = renderModal();
      await openRejectForm(user);

      await user.type(
        screen.getByPlaceholderText(
          "Please provide a reason for rejecting these changes..."
        ),
        "  Rent too high  "
      );
      await user.click(
        screen.getByRole("button", { name: "Confirm Rejection" })
      );

      expect(props.onReject).toHaveBeenCalledWith("Rent too high");
      await waitFor(() => expect(props.onSuccess).toHaveBeenCalledTimes(1));
    });

    it("shows the error message when rejection fails", async () => {
      const onReject = jest
        .fn()
        .mockRejectedValue(new Error("Network unavailable"));
      const { props, user } = renderModal({ onReject });
      await openRejectForm(user);

      await user.type(
        screen.getByPlaceholderText(
          "Please provide a reason for rejecting these changes..."
        ),
        "Rent too high"
      );
      await user.click(
        screen.getByRole("button", { name: "Confirm Rejection" })
      );

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "error",
          "Rejection Failed",
          "Network unavailable"
        )
      );
      expect(props.onSuccess).not.toHaveBeenCalled();
      expect(
        screen.getByRole("button", { name: "Confirm Rejection" })
      ).toBeInTheDocument();
    });

    it("returns to the approval view when Back is clicked", async () => {
      const { props, user } = renderModal();
      await openRejectForm(user);

      await user.click(screen.getByRole("button", { name: "Back" }));

      expect(
        screen.getByRole("button", { name: "Approve Changes" })
      ).toBeInTheDocument();
      expect(props.onReject).not.toHaveBeenCalled();
    });
  });

  describe("close behaviour", () => {
    it("calls onCancel from the Cancel button", async () => {
      const { props, user } = renderModal();
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(props.onCancel).toHaveBeenCalledTimes(1);
    });

    it("calls onCancel from the header close button", async () => {
      const { props, user, container } = renderModal();
      await user.click(getHeaderCloseButton(container));
      expect(props.onCancel).toHaveBeenCalledTimes(1);
    });

    it("calls onCancel when Escape is pressed", async () => {
      const { props, user } = renderModal();
      await user.keyboard("{Escape}");
      expect(props.onCancel).toHaveBeenCalledTimes(1);
    });

    it("clears entered notes and the reject form after cancelling", async () => {
      const { props, user, rerender, container } = renderModal();

      await user.type(
        screen.getByPlaceholderText("Add any notes about this approval..."),
        "Draft note"
      );
      await openRejectFormAndType(user, "Draft reason");
      await user.click(getHeaderCloseButton(container));

      rerender(<PendingChangesReviewModal {...props} />);

      expect(
        screen.getByRole("button", { name: "Approve Changes" })
      ).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Add any notes about this approval...")
      ).toHaveValue("");

      await user.click(screen.getByRole("button", { name: "Reject Changes" }));
      expect(
        screen.getByPlaceholderText(
          "Please provide a reason for rejecting these changes..."
        )
      ).toHaveValue("");
    });
  });

  describe("loading state", () => {
    it("disables footer actions while loading", () => {
      renderModal({ isLoading: true });
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Reject Changes" })
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Approve Changes" })
      ).toBeDisabled();
    });
  });
});

async function openRejectFormAndType(
  user: ReturnType<typeof userEvent.setup>,
  reason: string
) {
  await user.click(screen.getByRole("button", { name: "Reject Changes" }));
  await user.type(
    screen.getByPlaceholderText(
      "Please provide a reason for rejecting these changes..."
    ),
    reason
  );
}
