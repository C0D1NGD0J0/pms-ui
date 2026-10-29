import React from "react";
import "@testing-library/jest-dom";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { DiscardInvitationModal } from "@app/(protectedRoutes)/users/[cuid]/add-users/view";

describe("DiscardInvitationModal", () => {
  const renderModal = () => {
    const onKeepEditing = jest.fn();
    const onDiscard = jest.fn();
    render(
      <DiscardInvitationModal
        isOpen
        onKeepEditing={onKeepEditing}
        onDiscard={onDiscard}
      />
    );
    return { onKeepEditing, onDiscard };
  };

  it("warns that unsaved changes will be lost", () => {
    renderModal();

    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(
      screen.getByText("Any unsaved changes will be lost.")
    ).toBeInTheDocument();
  });

  it("discards or keeps editing", () => {
    const { onKeepEditing, onDiscard } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: "Keep Editing" }));
    expect(onKeepEditing).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Yes, Cancel" }));
    expect(onDiscard).toHaveBeenCalled();
  });
});
