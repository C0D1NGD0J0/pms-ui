import { fireEvent, render, screen } from "@testing-library/react";
import { TableActionButton } from "@components/Table/TableActionButton";

describe("TableActionButton", () => {
  it("is named by its title, which also shows as the tooltip", () => {
    render(<TableActionButton icon="bx-edit" title="Edit round" />);

    const button = screen.getByRole("button", { name: "Edit round" });
    expect(button).toHaveAttribute("title", "Edit round");
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("table-action-btn");
  });

  it("runs its action when clicked", () => {
    const onClick = jest.fn();
    render(
      <TableActionButton icon="bx-trash" title="Delete" onClick={onClick} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("can't be clicked while disabled", () => {
    const onClick = jest.fn();
    render(
      <TableActionButton
        icon="bx-bell"
        title="Remind"
        onClick={onClick}
        disabled
      />
    );

    const button = screen.getByRole("button", { name: "Remind" });
    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});
