import { render } from "@tests/utils/test-utils";
import { fireEvent, waitFor, screen } from "@testing-library/react";
import { LogoutFeedbackModal } from "@components/LogoutFeedbackModal";

// Mock Next.js Image
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => <img {...props} />,
}));

// Mock theme context
jest.mock("@theme/theme.config", () => ({
  useTheme: () => ({
    brand: {
      identity: {
        appName: "PropertyDesk",
        logoUrl: null,
        logoIconUrl: null,
        faviconUrl: null,
        appleTouchIconUrl: null,
        primaryHex: null,
      },
    },
    theme: "light",
    toggleTheme: jest.fn(),
    setTheme: jest.fn(),
    applyBrand: jest.fn(),
  }),
}));

// Mock auth store
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    user: {
      client: {
        cuid: "TEST_CUID",
      },
      fullname: "Test User",
      email: "test@example.com",
    },
    isLoggedIn: true,
  }),
  useAuthActions: () => ({
    logout: jest.fn(),
  }),
}));

// Mock auth service
const mockSubmitFeedback = jest.fn().mockResolvedValue({});
jest.mock("@services/auth", () => ({
  authService: {
    submitFeedback: (...args: unknown[]) => mockSubmitFeedback(...args),
  },
}));

describe("LogoutFeedbackModal", () => {
  const mockOnLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not render when closed", () => {
    render(<LogoutFeedbackModal isOpen={false} onLogout={mockOnLogout} />);

    expect(screen.queryByText("Before you go...")).not.toBeInTheDocument();
  });

  it("calls onLogout when Skip & Logout is clicked", () => {
    render(<LogoutFeedbackModal isOpen={true} onLogout={mockOnLogout} />);

    fireEvent.click(screen.getByText("Skip & Logout"));
    expect(mockOnLogout).toHaveBeenCalledTimes(1);
  });

  it("has Submit & Logout disabled when message is empty", () => {
    render(<LogoutFeedbackModal isOpen={true} onLogout={mockOnLogout} />);

    const submitBtn = screen.getByText("Submit & Logout").closest("button");
    expect(submitBtn).toBeDisabled();
  });

  it("enables Submit & Logout when message is entered", () => {
    render(<LogoutFeedbackModal isOpen={true} onLogout={mockOnLogout} />);

    const textarea = screen.getByPlaceholderText("What's on your mind?");
    fireEvent.change(textarea, { target: { value: "Great app!" } });

    const submitBtn = screen.getByText("Submit & Logout").closest("button");
    expect(submitBtn).not.toBeDisabled();
  });

  it("submits feedback and calls onLogout", async () => {
    render(<LogoutFeedbackModal isOpen={true} onLogout={mockOnLogout} />);

    const textarea = screen.getByPlaceholderText("What's on your mind?");
    fireEvent.change(textarea, {
      target: { value: "Love the dashboard!" },
    });

    fireEvent.click(screen.getByText("Submit & Logout"));

    expect(mockSubmitFeedback).toHaveBeenCalledWith("TEST_CUID", {
      category: "general",
      message: "Love the dashboard!",
    });

    await waitFor(() => {
      expect(mockOnLogout).toHaveBeenCalledTimes(1);
    });
  });
});
