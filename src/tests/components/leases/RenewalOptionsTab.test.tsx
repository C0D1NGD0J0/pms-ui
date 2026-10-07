import React from "react";
import { useForm } from "@mantine/form";
import { render, screen } from "@testing-library/react";
import {
  defaultLeaseFormValues,
  LeaseFormValues,
} from "@interfaces/lease.interface";
import { RenewalOptionsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/RenewalOptionsTab";

const RenewalOptionsHarness = ({
  canAutoSendSignature,
}: {
  canAutoSendSignature?: boolean;
}) => {
  const leaseForm = useForm<LeaseFormValues>({
    initialValues: {
      ...defaultLeaseFormValues,
      renewalOptions: {
        ...defaultLeaseFormValues.renewalOptions,
        autoRenew: true,
      },
    },
  });

  return (
    <RenewalOptionsTab
      leaseForm={leaseForm}
      handleOnChange={jest.fn()}
      canAutoSendSignature={canAutoSendSignature}
    />
  );
};

describe("RenewalOptionsTab", () => {
  it("offers auto-send for signature when the plan includes e-signature", () => {
    render(<RenewalOptionsHarness canAutoSendSignature />);

    expect(
      screen.getByLabelText("Days Before Expiry to Auto-Send Signature")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/automatically send it for signature/)
    ).toBeInTheDocument();
  });

  it("hides auto-send for signature when the plan lacks e-signature", () => {
    render(<RenewalOptionsHarness canAutoSendSignature={false} />);

    expect(
      screen.queryByLabelText("Days Before Expiry to Auto-Send Signature")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/automatically send it for signature/)
    ).not.toBeInTheDocument();
    // Renewal generation itself is still configurable
    expect(
      screen.getByLabelText(/Days Before Expiry to Generate Renewal/)
    ).toBeInTheDocument();
  });
});
