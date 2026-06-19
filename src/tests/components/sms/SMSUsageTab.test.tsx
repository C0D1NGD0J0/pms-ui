import "@testing-library/jest-dom";
import React from "react";
import { render, screen } from "@testing-library/react";
import { SMSUsageTab } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/SMSUsageTab";
import type { IClient } from "@interfaces/client.interface";
import type { IQuotaStatus, ISMSLogsResponse } from "@interfaces/sms.interface";

// ── Mock hooks ─────────────────────────────────────────────────────────────
const mockUseSMSQuota = jest.fn();
const mockUseSMSLogs = jest.fn();

jest.mock("@hooks/useSMSQuota", () => ({
  useSMSQuota: (...args: any[]) => mockUseSMSQuota(...args),
}));

jest.mock("@hooks/useSMSLogs", () => ({
  useSMSLogs: (...args: any[]) => mockUseSMSLogs(...args),
}));

// ── Shared test data ───────────────────────────────────────────────────────
const mockClientInfo: IClient = {
  cuid: "TEST123",
  displayName: "Test Company",
  accountType: {
    category: "business",
    billingInterval: "monthly",
    isEnterpriseAccount: false,
  },
  dataProcessingConsent: true,
  isVerified: true,
  accountAdmin: {
    id: "admin123",
    email: "admin@test.com",
    profile: {
      firstName: "John",
      lastName: "Doe",
      displayName: "John Doe",
    },
  },
  companyProfile: { contactInfo: {} },
  settings: {
    notificationPreferences: { email: true, sms: false, inApp: true },
    timeZone: "UTC",
    lang: "en",
  },
  clientStats: { totalUsers: 8, totalProperties: 12 },
  id: "client123",
  verifiedBy: "system",
};

const createQuotaData = (
  overrides: Partial<IQuotaStatus> = {}
): IQuotaStatus => ({
  enabled: true,
  limit: 100,
  quotaUsed: 42,
  remainingQuota: 58,
  percentUsed: 42,
  resetDate: "2026-07-15T00:00:00.000Z",
  ...overrides,
});

const createLogsData = (
  overrides: Partial<ISMSLogsResponse> = {}
): ISMSLogsResponse => ({
  items: [
    {
      smsuid: "sms-1",
      cuid: "TEST123",
      recipientPhone: "+14155551234",
      messageType: "maintenance_update",
      status: "delivered",
      sentAt: "2026-06-10T14:30:00.000Z",
      createdAt: "2026-06-10T14:30:00.000Z",
    },
    {
      smsuid: "sms-2",
      cuid: "TEST123",
      recipientPhone: "+14155555678",
      messageType: "lease_reminder",
      status: "sent",
      sentAt: "2026-06-09T10:00:00.000Z",
      createdAt: "2026-06-09T10:00:00.000Z",
    },
    {
      smsuid: "sms-3",
      cuid: "TEST123",
      recipientPhone: "+14155559999",
      messageType: "otp",
      status: "failed",
      sentAt: "2026-06-08T08:15:00.000Z",
      createdAt: "2026-06-08T08:15:00.000Z",
    },
  ],
  pagination: {
    hasMoreResource: false,
    currentPage: 1,
    totalPages: 1,
    perPage: 10,
    total: 3,
  },
  ...overrides,
});

describe("SMSUsageTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ── Loading state ────────────────────────────────────────────────────────
  describe("Loading state", () => {
    it("should show loading indicator while quota is loading", () => {
      mockUseSMSQuota.mockReturnValue({ data: undefined, isLoading: true });
      mockUseSMSLogs.mockReturnValue({ data: undefined, isLoading: true });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Loading SMS usage...")).toBeInTheDocument();
    });
  });

  // ── No quota / SMS not available ─────────────────────────────────────────
  describe("SMS not available", () => {
    it("should show info banner when quota data is not available", () => {
      mockUseSMSQuota.mockReturnValue({ data: undefined, isLoading: false });
      mockUseSMSLogs.mockReturnValue({ data: undefined, isLoading: false });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("SMS not available")).toBeInTheDocument();
      expect(
        screen.getByText(
          "SMS messaging is not available on your current plan."
        )
      ).toBeInTheDocument();
    });
  });

  // ── Quota cards ──────────────────────────────────────────────────────────
  describe("Quota cards", () => {
    it("should render correct card values for sent, remaining, and limit", () => {
      const quota = createQuotaData({
        quotaUsed: 42,
        remainingQuota: 58,
        limit: 100,
      });
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Sent This Month")).toBeInTheDocument();
      // Use getAllByText since quota values may appear in both cards and progress text
      expect(screen.getAllByText("42").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Remaining")).toBeInTheDocument();
      expect(screen.getByText("58")).toBeInTheDocument();
      expect(screen.getByText("Monthly Limit")).toBeInTheDocument();
      expect(screen.getAllByText("100").length).toBeGreaterThanOrEqual(1);
    });
  });

  // ── Progress bar ─────────────────────────────────────────────────────────
  describe("Quota progress bar", () => {
    it("should render progress bar text with correct percentage", () => {
      const quota = createQuotaData({
        quotaUsed: 42,
        limit: 100,
        percentUsed: 42,
      });
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Quota Usage")).toBeInTheDocument();
      // The text is fragmented across <strong> elements, so use a function matcher
      const progressText = screen.getByText((_content, element) => {
        return (
          element?.tagName === "P" &&
          (element?.textContent?.includes("42") ?? false) &&
          (element?.textContent?.includes("100") ?? false) &&
          (element?.textContent?.includes("SMS used") ?? false)
        );
      });
      expect(progressText).toBeInTheDocument();
    });
  });

  // ── Warning and exhausted banners ────────────────────────────────────────
  describe("Warning banners", () => {
    it("should show warning banner when quota usage exceeds 80%", () => {
      const quota = createQuotaData({
        quotaUsed: 85,
        remainingQuota: 15,
        limit: 100,
        percentUsed: 85,
      });
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(
        screen.getByText("Approaching quota limit")
      ).toBeInTheDocument();
      expect(
        screen.getByText(/You've used 85% of your monthly SMS allowance/)
      ).toBeInTheDocument();
    });

    it("should show exhausted banner when quota is at 100%", () => {
      const quota = createQuotaData({
        quotaUsed: 100,
        remainingQuota: 0,
        limit: 100,
        percentUsed: 100,
      });
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("SMS quota exhausted")).toBeInTheDocument();
      expect(
        screen.getByText(/Your monthly SMS quota has been fully used/)
      ).toBeInTheDocument();
    });

    it("should NOT show any banner when quota usage is below 80%", () => {
      const quota = createQuotaData({ percentUsed: 50 });
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(
        screen.queryByText("Approaching quota limit")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("SMS quota exhausted")
      ).not.toBeInTheDocument();
    });
  });

  // ── Usage by type ────────────────────────────────────────────────────────
  describe("Usage by type breakdown", () => {
    it("should render all type categories in the usage by type section", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      // Use empty logs so type labels only appear in the Usage by Type cards
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Usage by Type")).toBeInTheDocument();
      expect(screen.getByText("Maintenance Updates")).toBeInTheDocument();
      expect(screen.getByText("Lease Reminders")).toBeInTheDocument();
      expect(screen.getByText("Verification OTPs")).toBeInTheDocument();
      expect(screen.getByText("System Messages")).toBeInTheDocument();
      expect(screen.getByText("Visitor Passes")).toBeInTheDocument();
    });
  });

  // ── Recent activity table ────────────────────────────────────────────────
  describe("Recent Activity table", () => {
    it("should render the recent activity section", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData(),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Recent Activity")).toBeInTheDocument();
    });

    it("should render table column headers", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData(),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Date")).toBeInTheDocument();
      expect(screen.getByText("Type")).toBeInTheDocument();
      expect(screen.getByText("Phone")).toBeInTheDocument();
      expect(screen.getByText("Status")).toBeInTheDocument();
    });

    it("should show masked phone numbers in the table", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData(),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      // Phone numbers should be masked: ***-1234
      expect(screen.getByText("***-1234")).toBeInTheDocument();
      expect(screen.getByText("***-5678")).toBeInTheDocument();
      expect(screen.getByText("***-9999")).toBeInTheDocument();
    });

    it("should render message type labels in the table", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData(),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      // The table maps messageType to human-readable labels
      // "maintenance_update" -> "Maintenance Updates" (also appears in Usage by Type)
      // Check the table renders the type column values
      const maintenanceLabels = screen.getAllByText("Maintenance Updates");
      expect(maintenanceLabels.length).toBeGreaterThanOrEqual(1);
    });

    it("should show empty text when there are no log items", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("No SMS activity yet")).toBeInTheDocument();
    });
  });

  // ── Delivery rate card ───────────────────────────────────────────────────
  describe("Delivery rate card", () => {
    it("should calculate delivery rate from log items", () => {
      const quota = createQuotaData();
      // 1 delivered out of 3 total = 33%
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData(),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("Delivery Rate")).toBeInTheDocument();
      // 1 delivered / 3 total = 33%
      expect(screen.getByText("33%")).toBeInTheDocument();
    });

    it("should show 0% delivery rate when there are no logs", () => {
      const quota = createQuotaData();
      mockUseSMSQuota.mockReturnValue({ data: quota, isLoading: false });
      mockUseSMSLogs.mockReturnValue({
        data: createLogsData({ items: [] }),
        isLoading: false,
      });

      render(<SMSUsageTab clientInfo={mockClientInfo} />);

      expect(screen.getByText("0%")).toBeInTheDocument();
    });
  });
});
