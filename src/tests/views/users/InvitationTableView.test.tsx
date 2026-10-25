import React from "react";
import "@testing-library/jest-dom";
import { IInvitationTableData } from "@interfaces/invitation.interface";
import { fireEvent, render, screen, within } from "@tests/utils/test-utils";
import { InvitationTableView } from "@app/(protectedRoutes)/users/[cuid]/add-users/view/InvitationTableView";

const invitation = (status: string, email: string): IInvitationTableData =>
  ({
    iuid: `iuid-${status}`,
    inviteeEmail: email,
    inviteeFullName: `${status} invitee`,
    role: "staff",
    status,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  }) as unknown as IInvitationTableData;

const renderTable = (
  invitations: IInvitationTableData[],
  onReinvite = jest.fn()
) =>
  render(
    <InvitationTableView
      cuid="client-1"
      invitations={invitations}
      onResend={jest.fn()}
      onRevoke={jest.fn()}
      onEdit={jest.fn()}
      onReinvite={onReinvite}
      filterOptions={[]}
      totalCount={invitations.length}
      pagination={{ page: 1, limit: 10 } as any}
      handleSortDirectionChange={jest.fn()}
      handlePageChange={jest.fn()}
      handleSortByChange={jest.fn()}
    />
  );

const rowFor = (email: string) =>
  screen.getByText(email).closest("tr") as HTMLElement;

describe("InvitationTableView — resend", () => {
  it("enables Send for drafts and Resend (reminder) for pending and sent invitations", () => {
    renderTable([
      invitation("draft", "draft@test.com"),
      invitation("pending", "pending@test.com"),
      invitation("sent", "sent@test.com"),
    ]);

    expect(
      within(rowFor("draft@test.com")).getByRole("button", { name: /send/i })
    ).toBeEnabled();
    expect(
      within(rowFor("pending@test.com")).getByRole("button", {
        name: /resend/i,
      })
    ).toBeEnabled();
    expect(
      within(rowFor("sent@test.com")).getByRole("button", { name: /resend/i })
    ).toBeEnabled();
  });

  it("hides Resend for revoked invitations", () => {
    renderTable([invitation("revoked", "revoked@test.com")]);

    expect(
      within(rowFor("revoked@test.com")).queryByRole("button", {
        name: /send/i,
      })
    ).not.toBeInTheDocument();
  });

  it("disables Resend for accepted invitations", () => {
    renderTable([invitation("accepted", "accepted@test.com")]);

    expect(
      within(rowFor("accepted@test.com")).getByRole("button", {
        name: /resend/i,
      })
    ).toBeDisabled();
  });
});

describe("InvitationTableView — re-invite", () => {
  it("offers only Re-invite on a revoked invitation and passes it the row", () => {
    const onReinvite = jest.fn();
    const revoked = invitation("revoked", "revoked@test.com");
    renderTable([revoked], onReinvite);

    const row = within(rowFor("revoked@test.com"));
    expect(row.queryByRole("button", { name: /revoke/i })).toBeNull();
    fireEvent.click(row.getByRole("button", { name: /re-invite/i }));

    expect(onReinvite).toHaveBeenCalledWith(revoked);
  });

  it("does not offer Re-invite on a live invitation", () => {
    renderTable([invitation("pending", "pending@test.com")]);

    expect(
      within(rowFor("pending@test.com")).queryByRole("button", {
        name: /re-invite/i,
      })
    ).toBeNull();
  });
});

describe("InvitationTableView — email delivery", () => {
  it("shows Email failed, with Resend, when a pending invitation's email never went out", () => {
    renderTable([
      {
        ...invitation("pending", "bounced@test.com"),
        metadata: { remindersSent: 0, emailFailedAt: new Date() },
      },
      invitation("pending", "waiting@test.com"),
    ]);

    const failedRow = rowFor("bounced@test.com");
    expect(within(failedRow).getByText("email failed")).toBeInTheDocument();
    expect(
      within(failedRow).getByRole("button", { name: /resend/i })
    ).toBeEnabled();
    expect(
      within(rowFor("waiting@test.com")).getByText("pending")
    ).toBeInTheDocument();
  });
});
