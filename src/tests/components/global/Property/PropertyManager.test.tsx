import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { PropertyManager, Manager } from "@components/Property/PropertyManager";

const mockManager: Manager = {
  name: "John Smith",
  title: "Senior Property Manager",
  avatar: "👤",
  contact: {
    phone: "+1 (555) 123-4567",
    email: "john.smith@property.com",
  },
  stats: [
    { label: "Properties", value: "15" },
    { label: "Tenants", value: "142" },
    { label: "Years Exp.", value: "8" },
  ],
};

describe("PropertyManager Component", () => {
  it("renders Email button even without callbacks when email exists", () => {
    render(<PropertyManager manager={mockManager} />);

    expect(screen.getByRole("button", { name: "Email" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Call" })
    ).not.toBeInTheDocument();
  });

  it("renders both Email and Call buttons when onCall provided", () => {
    const mockOnCall = jest.fn();
    render(<PropertyManager manager={mockManager} onCall={mockOnCall} />);

    expect(screen.getByRole("button", { name: "Email" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Call" })).toBeInTheDocument();
  });

  it("calls onMessage when Message button is clicked", () => {
    const mockOnMessage = jest.fn();
    render(<PropertyManager manager={mockManager} onMessage={mockOnMessage} />);

    const messageButton = screen.getByRole("button", { name: "Email" });
    fireEvent.click(messageButton);

    expect(mockOnMessage).toHaveBeenCalledTimes(1);
  });

  it("calls onCall when Call button is clicked", () => {
    const mockOnCall = jest.fn();
    render(<PropertyManager manager={mockManager} onCall={mockOnCall} />);

    const callButton = screen.getByRole("button", { name: "Call" });
    fireEvent.click(callButton);

    expect(mockOnCall).toHaveBeenCalledTimes(1);
  });

  it("handles empty stats array - does not render stats section", () => {
    const managerWithoutStats: Manager = {
      ...mockManager,
      stats: [],
    };

    const { container } = render(
      <PropertyManager manager={managerWithoutStats} />
    );

    // .manager-stats is only rendered when hasStats is true (stats.length > 0)
    const statsContainer = container.querySelector(".manager-stats");
    expect(statsContainer).not.toBeInTheDocument();
  });
});
