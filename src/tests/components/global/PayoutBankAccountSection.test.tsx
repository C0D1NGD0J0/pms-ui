import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { PayoutBankAccountSection } from "@components/PayoutBankAccountSection";

const mockSaveBankAccount = jest.fn();
let mockResolved: {
  accountName: string | null;
  isChecking: boolean;
  errorMessage: string | null;
} = { accountName: null, isChecking: false, errorMessage: null };

jest.mock("@hooks/usePayoutBankAccount", () => ({
  usePayoutBanks: () => ({
    bankOptions: [
      { value: "058", label: "Guaranty Trust Bank" },
      { value: "035A", label: "ALAT by WEMA" },
    ],
    isLoading: false,
  }),
  useResolvedAccountName: () => mockResolved,
  useSavePayoutBankAccount: () => ({
    saveBankAccount: mockSaveBankAccount,
    isSaving: false,
  }),
}));

const savedAccount = {
  provider: "paystack" as const,
  accountIdLast4: "1234",
  chargesEnabled: true,
  payoutsEnabled: true,
  onboardedAt: "2026-11-20T10:00:00.000Z",
  bank: {
    bankName: "Guaranty Trust Bank",
    accountName: "ADEBAYO TOLU",
    accountNumberLast4: "6789",
  },
};

const fillForm = (accountNumber = "0123456789") => {
  fireEvent.click(document.getElementById("bankCode")!);
  fireEvent.click(screen.getByRole("option", { name: "ALAT by WEMA" }));
  fireEvent.change(document.getElementById("accountNumber")!, {
    target: { value: accountNumber },
  });
};

describe("PayoutBankAccountSection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockResolved = { accountName: null, isChecking: false, errorMessage: null };
  });

  describe("adding the first bank account", () => {
    it("shows the form, with Save disabled until the account name is confirmed", () => {
      render(<PayoutBankAccountSection cuid="C1" account={null} />);

      expect(
        screen.getByText("Bank account for rent payouts")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Save bank account").closest("button")
      ).toBeDisabled();
    });

    it("keeps only digits in the account number, up to 10", () => {
      render(<PayoutBankAccountSection cuid="C1" account={null} />);

      fireEvent.change(document.getElementById("accountNumber")!, {
        target: { value: "01-2345 6789 99" },
      });

      expect(document.getElementById("accountNumber")).toHaveValue(
        "0123456789"
      );
    });

    it("shows the account holder's name to confirm, then saves it as a new account", () => {
      mockResolved = {
        accountName: "ADEBAYO TOLU",
        isChecking: false,
        errorMessage: null,
      };
      render(<PayoutBankAccountSection cuid="C1" account={null} />);
      fillForm();

      expect(screen.getByText("ADEBAYO TOLU")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Save bank account"));

      expect(mockSaveBankAccount).toHaveBeenCalledWith(
        expect.objectContaining({
          isChange: false,
          values: { bankCode: "035A", accountNumber: "0123456789" },
        })
      );
    });

    it("shows why the account could not be verified", () => {
      mockResolved = {
        accountName: null,
        isChecking: false,
        errorMessage: "We couldn't verify this bank account.",
      };
      render(<PayoutBankAccountSection cuid="C1" account={null} />);

      expect(
        screen.getByText("We couldn't verify this bank account.")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Save bank account").closest("button")
      ).toBeDisabled();
    });

    it("shows that the account is being checked", () => {
      mockResolved = {
        accountName: null,
        isChecking: true,
        errorMessage: null,
      };
      render(<PayoutBankAccountSection cuid="C1" account={null} />);

      expect(screen.getByText("Checking account...")).toBeInTheDocument();
    });
  });

  describe("an account that is already set up", () => {
    it("shows the bank masked, with a button to change it and no form", () => {
      render(<PayoutBankAccountSection cuid="C1" account={savedAccount} />);

      expect(screen.getByText("Guaranty Trust Bank")).toBeInTheDocument();
      expect(screen.getByText("ADEBAYO TOLU")).toBeInTheDocument();
      expect(screen.getByText("••••6789")).toBeInTheDocument();
      expect(screen.getByText("Active")).toBeInTheDocument();
      expect(document.getElementById("accountNumber")).toBeNull();
    });

    it("says when payouts to the account are paused", () => {
      render(
        <PayoutBankAccountSection
          cuid="C1"
          account={{
            ...savedAccount,
            payoutsEnabled: false,
            chargesEnabled: false,
          }}
        />
      );

      expect(screen.getByText("Inactive")).toBeInTheDocument();
      expect(
        screen.getByText(/Payouts to this bank account are paused/)
      ).toBeInTheDocument();
    });

    it("warns that managers will be notified and saves the change", () => {
      mockResolved = {
        accountName: "ADEBAYO TOLU",
        isChecking: false,
        errorMessage: null,
      };
      render(<PayoutBankAccountSection cuid="C1" account={savedAccount} />);

      fireEvent.click(screen.getByText("Change bank account"));
      expect(
        screen.getByText(
          "Your account managers will be notified of this change."
        )
      ).toBeInTheDocument();

      fillForm("9876543210");
      fireEvent.click(screen.getByText("Save new bank account"));

      expect(mockSaveBankAccount).toHaveBeenCalledWith(
        expect.objectContaining({
          isChange: true,
          values: { bankCode: "035A", accountNumber: "9876543210" },
        })
      );
    });

    it("goes back to the saved details when the change is cancelled", () => {
      render(<PayoutBankAccountSection cuid="C1" account={savedAccount} />);

      fireEvent.click(screen.getByText("Change bank account"));
      fireEvent.click(screen.getByText("Cancel"));

      expect(document.getElementById("accountNumber")).toBeNull();
      expect(screen.getByText("Change bank account")).toBeInTheDocument();
    });
  });

  describe("a vendor's own bank account", () => {
    it("uses vendor wording and says future payouts move to the new account", () => {
      render(
        <PayoutBankAccountSection cuid="C1" vuid="V1" account={savedAccount} />
      );

      expect(
        screen.getByText("Bank account for your payouts")
      ).toBeInTheDocument();
      fireEvent.click(screen.getByText("Change bank account"));
      expect(
        screen.getByText("Future payouts will go to the new account.")
      ).toBeInTheDocument();
      expect(
        screen.queryByText(
          "Your account managers will be notified of this change."
        )
      ).not.toBeInTheDocument();
    });
  });
});
