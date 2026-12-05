import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { AddLinkedAccountModal } from "@components/Layouts/Navbar/AddLinkedAccountModal";

const renderModal = (onSubmit = jest.fn()) => {
  render(
    <AddLinkedAccountModal
      isOpen
      isSubmitting={false}
      onClose={jest.fn()}
      onSubmit={onSubmit}
    />
  );
  return onSubmit;
};

describe("AddLinkedAccountModal", () => {
  it("explains the account shares the plan and is for the other region", () => {
    renderModal();
    expect(
      document.body.textContent?.includes("It uses your current plan")
    ).toBe(true);
  });

  it("asks for a name and location before submitting", () => {
    const onSubmit = renderModal();

    fireEvent.click(screen.getByText("Create and switch"));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the account name and location", () => {
    const onSubmit = renderModal();

    fireEvent.change(document.getElementById("linkedAccountName")!, {
      target: { value: "Lagos Homes" },
    });
    fireEvent.change(document.querySelector('input[name="location"]')!, {
      target: { value: "Lekki, Lagos, Nigeria" },
    });
    fireEvent.click(screen.getByText("Create and switch"));

    expect(onSubmit).toHaveBeenCalledWith({
      displayName: "Lagos Homes",
      location: "Lekki, Lagos, Nigeria",
    });
  });

  it("shows the new account's country and currency once a country is named", () => {
    renderModal();

    fireEvent.change(document.querySelector('input[name="location"]')!, {
      target: { value: "Lekki, Lagos, Nigeria" },
    });

    expect(
      document.body.textContent?.includes("set up for Nigeria, in NGN")
    ).toBe(true);
  });

  it("asks for the country when only a city is typed", () => {
    const onSubmit = renderModal();

    fireEvent.change(document.getElementById("linkedAccountName")!, {
      target: { value: "Lagos Homes" },
    });
    fireEvent.change(document.querySelector('input[name="location"]')!, {
      target: { value: "Lagos" },
    });
    fireEvent.click(screen.getByText("Create and switch"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.body.textContent?.includes("Include your country")).toBe(
      true
    );
  });
});
