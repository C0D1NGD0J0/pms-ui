import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PaymentSuccessView } from "@app/(protectedRoutes)/client/[cuid]/account_settings/payment/success/view";
import { PaymentRefreshView } from "@app/(protectedRoutes)/client/[cuid]/account_settings/payment/refresh/view";

describe("Payment verification status views", () => {
  describe("PaymentSuccessView", () => {
    it("renders the success variant when verified", () => {
      const { container } = render(
        <PaymentSuccessView cuid="CUID" isVerified />
      );

      expect(screen.getByText("Verification Complete!")).toBeInTheDocument();
      expect(
        container.querySelector(".payment-status--success")
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /go to account settings/i })
      ).toHaveAttribute("href", "/client/CUID/account_settings");
    });

    it("renders the pending variant while verification is in progress", () => {
      const { container } = render(
        <PaymentSuccessView cuid="CUID" isVerified={false} />
      );

      expect(screen.getByText("Verification In Progress")).toBeInTheDocument();
      expect(
        container.querySelector(".payment-status--pending")
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /back to account settings/i })
      ).toHaveAttribute("href", "/client/CUID/account_settings");
    });

    it("uses classes instead of inline styles", () => {
      const { container } = render(
        <PaymentSuccessView cuid="CUID" isVerified />
      );

      expect(container.querySelector("[style]")).not.toBeInTheDocument();
    });
  });

  describe("PaymentRefreshView", () => {
    it("renders the warning variant and returns to settings on click", () => {
      const handleReturnToSettings = jest.fn();
      const { container } = render(
        <PaymentRefreshView handleReturnToSettings={handleReturnToSettings} />
      );

      expect(screen.getByText("Verification Incomplete")).toBeInTheDocument();
      expect(
        container.querySelector(".payment-status--warning")
      ).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", { name: /return to account settings/i })
      );
      expect(handleReturnToSettings).toHaveBeenCalledTimes(1);
    });
  });
});
