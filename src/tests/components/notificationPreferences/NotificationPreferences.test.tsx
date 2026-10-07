import React from "react";
import { userService } from "@services/users";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import {
  NotificationPreferencesSummary,
  NotificationPreferences,
} from "@components/NotificationPreferences";

const mockPermissions = { isTenant: false, isSuperAdmin: false };

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ client: { cuid: "c1" }, user: { uid: "u1" } }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockPermissions,
}));
jest.mock("@hooks/usePushNotifications", () => ({
  usePushNotifications: () => ({
    isSupported: false,
    isSubscribed: false,
    subscribe: jest.fn(),
    unsubscribe: jest.fn(),
  }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@services/users", () => ({
  userService: {
    getNotificationSettings: jest.fn(),
    updateNotificationSettings: jest.fn().mockResolvedValue({}),
    updateSMSConsent: jest.fn().mockResolvedValue({}),
  },
}));

const settingsFor = (overrides: Record<string, unknown> = {}) => ({
  preferences: {
    emailNotifications: true,
    inAppNotifications: true,
    smsNotifications: false,
    payments: true,
    maintenance: true,
    leases: false,
    guestPasses: true,
    announcements: true,
  },
  categories: [
    "payments",
    "maintenance",
    "leases",
    "guestPasses",
    "announcements",
  ],
  sms: { phoneVerified: false, consented: false },
  ...overrides,
});

const renderWithQuery = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>
  );

const switchFor = (title: string) =>
  screen
    .getByText(title)
    .closest(".toggle-container")!
    .querySelector('[role="switch"]')!;

describe("NotificationPreferences", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockPermissions, { isTenant: true, isSuperAdmin: false });
    (userService.getNotificationSettings as jest.Mock).mockResolvedValue(
      settingsFor()
    );
  });

  it("shows only the categories the API offers for this user", async () => {
    renderWithQuery(<NotificationPreferences />);

    expect(await screen.findByText("Payments")).toBeInTheDocument();
    expect(screen.getByText("Guest passes")).toBeInTheDocument();
    expect(screen.queryByText("Property updates")).not.toBeInTheDocument();
    expect(screen.queryByText("Approvals")).not.toBeInTheDocument();
  });

  it("saves a category change straight away", async () => {
    renderWithQuery(<NotificationPreferences />);

    fireEvent.click(await waitFor(() => switchFor("Payments")));

    await waitFor(() =>
      expect(userService.updateNotificationSettings).toHaveBeenCalledWith(
        "c1",
        {
          payments: false,
        }
      )
    );
    expect(switchFor("Payments")).toHaveAttribute("aria-checked", "false");
  });

  it("puts the switch back if saving fails", async () => {
    (userService.updateNotificationSettings as jest.Mock).mockRejectedValueOnce(
      new Error("network")
    );
    renderWithQuery(<NotificationPreferences />);

    fireEvent.click(
      await waitFor(() => switchFor("Maintenance & inspections"))
    );

    await waitFor(() =>
      expect(switchFor("Maintenance & inspections")).toHaveAttribute(
        "aria-checked",
        "true"
      )
    );
  });

  it("won't let the last remaining channel be switched off", async () => {
    (userService.getNotificationSettings as jest.Mock).mockResolvedValue(
      settingsFor({
        preferences: {
          ...settingsFor().preferences,
          inAppNotifications: false,
        },
      })
    );
    renderWithQuery(<NotificationPreferences />);

    expect(await waitFor(() => switchFor("Email"))).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("needs a verified phone before text messages can be turned on", async () => {
    renderWithQuery(<NotificationPreferences />);

    expect(
      await screen.findByText(
        "Verify your phone number to turn on text messages"
      )
    ).toBeInTheDocument();
    expect(switchFor("Text messages (SMS)")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("turns text messages on through SMS consent once the phone is verified", async () => {
    (userService.getNotificationSettings as jest.Mock).mockResolvedValue(
      settingsFor({ sms: { phoneVerified: true, consented: false } })
    );
    renderWithQuery(<NotificationPreferences />);

    fireEvent.click(await waitFor(() => switchFor("Text messages (SMS)")));

    await waitFor(() =>
      expect(userService.updateSMSConsent).toHaveBeenCalledWith("c1", true)
    );
  });

  it("lists what tenants always receive", async () => {
    renderWithQuery(<NotificationPreferences />);

    expect(
      await screen.findByText("Payment requests, receipts and failed payments")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Inspection and vendor visit notices for your unit")
    ).toBeInTheDocument();
  });

  it("shows only account notices as always-sent for non-tenant, non-owner roles", async () => {
    Object.assign(mockPermissions, { isTenant: false, isSuperAdmin: false });
    renderWithQuery(<NotificationPreferences />);

    expect(
      await screen.findByText(/Account and security emails/)
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Payment requests, receipts and failed payments")
    ).not.toBeInTheDocument();
  });
});

describe("NotificationPreferencesSummary", () => {
  it("summarises channels and the user's categories", async () => {
    Object.assign(mockPermissions, { isTenant: true });
    (userService.getNotificationSettings as jest.Mock).mockResolvedValue(
      settingsFor()
    );
    renderWithQuery(<NotificationPreferencesSummary />);

    expect(await screen.findByText("Leases:")).toBeInTheDocument();
    const leasesRow = screen.getByText("Leases:").closest(".list-item");
    expect(leasesRow).toHaveTextContent("Disabled");
    expect(screen.queryByText("Approvals:")).not.toBeInTheDocument();
  });
});
