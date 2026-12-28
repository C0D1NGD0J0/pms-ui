import React from "react";
import { IClient } from "@interfaces/client.interface";
import { fireEvent, render, screen } from "@testing-library/react";
import { PreferencesTab } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/PreferencesTab";

const mockPromptUpgrade = jest.fn();
let mockSmsAccess = { included: true, locked: false, visible: true };
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: () => ({
    ...mockSmsAccess,
    promptUpgrade: mockPromptUpgrade,
  }),
}));

const clientInfo = {
  cuid: "test-cuid",
  settings: {
    notificationPreferences: { email: true, sms: true, inApp: true },
    timeZone: "UTC",
    lang: "en",
  },
} as unknown as IClient;

const clientForm = {
  values: { settings: clientInfo.settings },
  setFieldValue: jest.fn(),
} as any;

const UPGRADE_HINT = /unlockHint|upgrade to unlock/i;

const smsToggle = () =>
  document.querySelector(
    '[data-name="settings.notificationPreferences.sms"]'
  ) as HTMLElement | null;

describe("PreferencesTab — SMS plan gating", () => {
  afterEach(() => {
    mockSmsAccess = { included: true, locked: false, visible: true };
    jest.clearAllMocks();
  });

  it("shows the SMS toggle when the plan includes SMS", () => {
    render(
      <PreferencesTab
        clientInfo={clientInfo}
        inEditMode
        clientForm={clientForm}
      />
    );

    expect(smsToggle()).not.toHaveClass("disabled");
    expect(screen.queryByRole("button", { name: UPGRADE_HINT })).toBeNull();
  });

  it("hides the SMS toggle from non-admins without SMS", () => {
    mockSmsAccess = { included: false, locked: false, visible: false };
    render(
      <PreferencesTab
        clientInfo={clientInfo}
        inEditMode
        clientForm={clientForm}
      />
    );

    expect(screen.queryByText("SMS Notifications")).not.toBeInTheDocument();
    expect(smsToggle()).toBeNull();
  });

  it("locks the SMS toggle for admins without SMS and prompts an upgrade", () => {
    mockSmsAccess = { included: false, locked: true, visible: true };
    render(
      <PreferencesTab
        clientInfo={clientInfo}
        inEditMode
        clientForm={clientForm}
      />
    );

    expect(smsToggle()).toHaveClass("disabled");
    expect(smsToggle()).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("button", { name: UPGRADE_HINT }));
    expect(mockPromptUpgrade).toHaveBeenCalled();
  });
});
