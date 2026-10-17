import React from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { IClient } from "@interfaces/client.interface";
import { render, screen } from "@testing-library/react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { CompanyTab } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/CompanyTab";

jest.mock("@hooks/useCurrentUser");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const mockUseCurrentUser = useCurrentUser as jest.MockedFunction<
  typeof useCurrentUser
>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

const clientInfo = {
  cuid: "test-cuid",
  companyProfile: {
    legalEntityName: "Acme Holdings Inc",
    registrationNumber: "REG-123",
    tradingName: "Acme",
    companyEmail: "ops@acme.example.com",
    contactInfo: {},
  },
} as unknown as IClient;

const clientForm = {
  values: { companyProfile: clientInfo.companyProfile },
  setFieldValue: jest.fn(),
} as any;

const SUPER_ADMIN_ONLY_INPUTS = ["Legal Entity Name", "Registration Number"];
const ADMIN_INPUTS = [
  "Trading Name",
  "Company Email",
  "Company Phone",
  "Website",
  "Contact Person",
  "Contact Email",
  "Contact Phone",
];

const renderAs = ({
  canEditClient,
  hasPaymentProcessor = false,
}: {
  canEditClient: boolean;
  hasPaymentProcessor?: boolean;
}) => {
  mockUseUnifiedPermissions.mockReturnValue({
    canEditClient: () => canEditClient,
  } as any);
  mockUseCurrentUser.mockReturnValue({
    user: { paymentProcessor: { isSetup: hasPaymentProcessor } },
  } as any);
  render(
    <CompanyTab
      inEditMode={false}
      clientInfo={clientInfo}
      clientForm={clientForm}
    />
  );
};

describe("CompanyTab field access by role", () => {
  beforeEach(() => jest.clearAllMocks());

  it("disables super-admin-only fields for an admin with a hint", () => {
    renderAs({ canEditClient: false });

    SUPER_ADMIN_ONLY_INPUTS.forEach((label) =>
      expect(screen.getByLabelText(label)).toBeDisabled()
    );
    expect(screen.getAllByText("superAdminOnlyField")).toHaveLength(2);
  });

  it("keeps the admin fields editable for an admin", () => {
    renderAs({ canEditClient: false });

    ADMIN_INPUTS.forEach((label) =>
      expect(screen.getByLabelText(label)).toBeEnabled()
    );
  });

  it("enables every field for a super-admin", () => {
    renderAs({ canEditClient: true });

    [...SUPER_ADMIN_ONLY_INPUTS, ...ADMIN_INPUTS].forEach((label) =>
      expect(screen.getByLabelText(label)).toBeEnabled()
    );
    expect(screen.queryByText("superAdminOnlyField")).not.toBeInTheDocument();
  });

  it("shows the payment-processor hint over the role hint when both apply", () => {
    renderAs({ canEditClient: false, hasPaymentProcessor: true });

    SUPER_ADMIN_ONLY_INPUTS.forEach((label) =>
      expect(screen.getByLabelText(label)).toBeDisabled()
    );
    expect(screen.getAllByText("lockedByPaymentProcessor")).toHaveLength(2);
    expect(screen.queryByText("superAdminOnlyField")).not.toBeInTheDocument();
  });

  it("locks processor fields for a super-admin once payments are set up", () => {
    renderAs({ canEditClient: true, hasPaymentProcessor: true });

    SUPER_ADMIN_ONLY_INPUTS.forEach((label) =>
      expect(screen.getByLabelText(label)).toBeDisabled()
    );
  });
});
