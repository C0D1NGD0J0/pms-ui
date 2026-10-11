import React from "react";
import { render, screen } from "@tests/utils/test-utils";
import { GuestPassDetailView } from "@app/(protectedRoutes)/visitor_requests/[cuid]/[vrid]/view";
import {
  DeliveryStatusEnum,
  GuestPassStatus,
  DeliveryMethod,
  IGuestPass,
} from "@interfaces/guestPass.interface";
import {
  getGuestPassCreatorName,
  getGuestPassPropertyKey,
  getGuestPassHostName,
  getGuestPassProperty,
  getGuestPassUnit,
} from "@utils/guestPassHelpers";

// Shape returned by GET /api/v1/guest-passes/:cuid (refs populated by the API)
const apiListPass: IGuestPass = {
  _id: "6650a1b2c3d4e5f6a7b8c9d0",
  vpuid: "VP-ABC12345",
  cuid: "test-cuid",
  code: "424242",
  propertyId: {
    _id: "6650a1b2c3d4e5f6a7b8c9d1",
    pid: "PID-001",
    name: "Maple Court",
    address: { fullAddress: "123 Main St, Toronto, ON" },
  },
  propertyUnitId: {
    _id: "6650a1b2c3d4e5f6a7b8c9d2",
    puid: "PUID-001",
    unitNumber: "4B",
    floor: 4,
  },
  visitorInfo: {
    name: "Ada Visitor",
    phone: "+15550001111",
    email: "ada@example.com",
  },
  purpose: "Delivery",
  hostNotes: "Leave at the front desk",
  createdBy: {
    _id: "6650a1b2c3d4e5f6a7b8c9d3",
    uid: "UID-HOST",
    email: "host@example.com",
    fullname: "Grace Host",
  },
  validUntil: new Date(Date.now() + 30 * 60_000).toISOString(),
  expiryMinutes: 30,
  status: GuestPassStatus.ACTIVE,
  sentVia: [DeliveryMethod.EMAIL],
  deliveryStatus: { email: DeliveryStatusEnum.SENT },
  isAcknowledged: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const renderDetail = (pass: IGuestPass | null) =>
  render(
    <GuestPassDetailView
      cuid="test-cuid"
      pass={pass}
      isLoading={false}
      isRevoking={false}
      isRevokeOpen={false}
      handleRevoke={jest.fn()}
      handleCloseRevoke={jest.fn()}
      handleConfirmRevoke={jest.fn()}
      handleBack={jest.fn()}
    />
  );

describe("GuestPassDetailView with a nested API response", () => {
  it("shows the visitor, host, property and unit from the nested fields", () => {
    renderDetail(apiListPass);

    expect(screen.getAllByText("Ada Visitor").length).toBeGreaterThan(0);
    expect(screen.getByText("+15550001111")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText("Leave at the front desk")).toBeInTheDocument();
    expect(screen.getAllByText("Grace Host").length).toBeGreaterThan(0);
    expect(screen.getByText("Maple Court")).toBeInTheDocument();
    expect(screen.getByText("123 Main St, Toronto, ON")).toBeInTheDocument();
    expect(screen.getByText("4B")).toBeInTheDocument();
  });

  it("falls back to dashes when refs are not populated", () => {
    renderDetail({
      ...apiListPass,
      propertyId: "6650a1b2c3d4e5f6a7b8c9d1",
      propertyUnitId: undefined,
      createdBy: "6650a1b2c3d4e5f6a7b8c9d3",
    });

    expect(screen.getAllByText("Ada Visitor").length).toBeGreaterThan(0);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("4B")).not.toBeInTheDocument();
  });
});

describe("GuestPassDetailView host info and revoke reason", () => {
  it("shows the named host and phone separately from the creator", () => {
    renderDetail({
      ...apiListPass,
      hostInfo: { name: "Rita Resident", phone: "+15550100200" },
    });

    expect(screen.getByText("Rita Resident")).toBeInTheDocument();
    expect(screen.getByText("+15550100200")).toBeInTheDocument();
    // "Created by" in the audit trail still names the staff member who issued it
    expect(screen.getByText("Grace Host")).toBeInTheDocument();
  });

  it("shows the revoke reason", () => {
    renderDetail({
      ...apiListPass,
      status: GuestPassStatus.REVOKED,
      revokedAt: new Date().toISOString(),
      revokedReason: "Visitor cancelled",
    });

    expect(screen.getByText("Visitor cancelled")).toBeInTheDocument();
  });
});

describe("guestPassHelpers", () => {
  it("reads populated refs", () => {
    expect(getGuestPassHostName(apiListPass)).toBe("Grace Host");
    expect(getGuestPassProperty(apiListPass)?.name).toBe("Maple Court");
    expect(getGuestPassUnit(apiListPass)?.unitNumber).toBe("4B");
    expect(getGuestPassPropertyKey(apiListPass)).toBe(
      "6650a1b2c3d4e5f6a7b8c9d1"
    );
  });

  it("prefers the named host over the creator", () => {
    const pass = { ...apiListPass, hostInfo: { name: "Rita Resident" } };
    expect(getGuestPassHostName(pass)).toBe("Rita Resident");
    expect(getGuestPassCreatorName(pass)).toBe("Grace Host");
  });

  it("falls back to the host email when the profile name is missing", () => {
    const pass = {
      ...apiListPass,
      createdBy: {
        _id: "x",
        uid: "UID-HOST",
        email: "host@example.com",
        fullname: null,
      },
    };
    expect(getGuestPassHostName(pass)).toBe("host@example.com");
  });

  it("handles unpopulated ObjectId strings (create response)", () => {
    const pass = {
      ...apiListPass,
      propertyId: "6650a1b2c3d4e5f6a7b8c9d1",
      propertyUnitId: "6650a1b2c3d4e5f6a7b8c9d2",
      createdBy: "6650a1b2c3d4e5f6a7b8c9d3",
    };
    expect(getGuestPassHostName(pass)).toBe("");
    expect(getGuestPassProperty(pass)).toBeNull();
    expect(getGuestPassUnit(pass)).toBeNull();
    expect(getGuestPassPropertyKey(pass)).toBe("6650a1b2c3d4e5f6a7b8c9d1");
  });
});
