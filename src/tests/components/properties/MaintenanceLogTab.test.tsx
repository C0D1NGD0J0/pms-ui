import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MaintenanceLogTab } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/MaintenanceLogTab";

const mockPush = jest.fn();
const mockUsePropertyData = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@app/(protectedRoutes)/properties/[cuid]/hooks", () => ({
  usePropertyData: (...args: unknown[]) => mockUsePropertyData(...args),
}));

jest.mock("@components/Property", () => ({
  MaintenanceTable: ({
    data,
    onViewDetails,
  }: {
    data: { id: string; issue: string }[];
    onViewDetails: (id: string) => void;
  }) => (
    <ul>
      {data.map((record) => (
        <li key={record.id}>
          <button type="button" onClick={() => onViewDetails(record.id)}>
            {record.issue}
          </button>
        </li>
      ))}
    </ul>
  ),
}));

const renderTab = (maintenanceHistory: Record<string, unknown>[]) => {
  mockUsePropertyData.mockReturnValue({
    data: { maintenanceHistory },
    isFetching: false,
  });
  render(<MaintenanceLogTab cuid="CUID00000001" pid="PID000000001" />);
};

describe("MaintenanceLogTab", () => {
  beforeEach(() => jest.clearAllMocks());

  it("links each request by its mruid", () => {
    renderTab([{ mruid: "MRUID0000001", title: "Leaky tap" }]);

    fireEvent.click(screen.getByRole("button", { name: "Leaky tap" }));

    expect(mockPush).toHaveBeenCalledWith(
      "/service_requests/CUID00000001/MRUID0000001"
    );
  });

  it("drops requests without an mruid instead of linking by _id", () => {
    renderTab([
      { mruid: "MRUID0000001", title: "Leaky tap" },
      { _id: "665f1c2b9a1e4b0012345678", title: "Legacy request" },
    ]);

    expect(screen.getByText("Leaky tap")).toBeInTheDocument();
    expect(screen.queryByText("Legacy request")).not.toBeInTheDocument();
  });

  it("shows the empty state when no request has an mruid", () => {
    renderTab([{ _id: "665f1c2b9a1e4b0012345678", title: "Legacy request" }]);

    expect(screen.getByText("No Maintenance Records")).toBeInTheDocument();
  });
});
