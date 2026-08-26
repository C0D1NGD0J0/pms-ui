import React from "react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { AccountDeletionModal } from "@app/(protectedRoutes)/profile/[uid]/components/AccountDeletionModal";

// Mock react-dom portals so modal renders inline
jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

jest.mock("@hooks/useLogout", () => ({
  useLogout: () => jest.fn(),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    openNotification: jest.fn(),
  }),
}));

const mockDsarPreflight = jest.fn();
const mockDsarExport = jest.fn();
const mockDsarAnonymise = jest.fn();

jest.mock("@services/users", () => ({
  userService: {
    dsarPreflight: (...args: unknown[]) => mockDsarPreflight(...args),
    dsarExport: (...args: unknown[]) => mockDsarExport(...args),
    dsarAnonymise: (...args: unknown[]) => mockDsarAnonymise(...args),
  },
}));

const defaultProps = {
  isOpen: true,
  onClose: jest.fn(),
  cuid: "test-cuid",
  uid: "test-uid",
};

let queryClient: QueryClient;

function renderModal(props = {}) {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AccountDeletionModal {...defaultProps} {...props} />
    </QueryClientProvider>
  );
}

describe("AccountDeletionModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDsarPreflight.mockResolvedValue({
      eligible: true,
      blockers: [],
      userEmail: "user@test.com",
    });
  });

  it("renders the modal content when open", () => {
    renderModal();
    expect(
      screen.getByText("This action is permanent and cannot be undone")
    ).toBeInTheDocument();
  });

  it("does not render when closed", () => {
    renderModal({ isOpen: false });
    expect(
      screen.queryByText("This action is permanent and cannot be undone")
    ).not.toBeInTheDocument();
  });

  it("shows loading state while preflight runs", () => {
    mockDsarPreflight.mockReturnValue(new Promise(() => {})); // never resolves
    renderModal();
    expect(
      screen.getByText("Running pre-deletion checks...")
    ).toBeInTheDocument();
  });

  it("shows consequences list", async () => {
    renderModal();
    await waitFor(() => {
      expect(
        screen.getByText("Properties you manage will be reassigned")
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("You will no longer be able to log in")
    ).toBeInTheDocument();
  });

  it("shows blockers and disables continue when not eligible", async () => {
    mockDsarPreflight.mockResolvedValue({
      eligible: false,
      blockers: [
        {
          type: "active_leases",
          message: "You have an active lease. Terminate it first.",
          count: 1,
        },
      ],
      userEmail: "user@test.com",
    });

    renderModal();

    await waitFor(() => {
      expect(
        screen.getByText("Account deletion is currently blocked:")
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("You have an active lease. Terminate it first.")
    ).toBeInTheDocument();

    const continueBtn = screen.getByRole("button", { name: /continue/i });
    expect(continueBtn).toBeDisabled();
  });

  it("enables continue when eligible and advances to step 2", async () => {
    renderModal();

    await waitFor(() => {
      const continueBtn = screen.getByRole("button", { name: /continue/i });
      expect(continueBtn).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    expect(screen.getByText("Confirm Deletion")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("user@test.com")).toBeInTheDocument();
  });

  it("disables delete button until email matches", async () => {
    renderModal();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /continue/i })
      ).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    const deleteBtn = screen.getByRole("button", {
      name: /delete my account/i,
    });
    expect(deleteBtn).toBeDisabled();

    const input = screen.getByPlaceholderText("user@test.com");
    fireEvent.change(input, { target: { value: "wrong@email.com" } });
    expect(deleteBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: "user@test.com" } });
    expect(deleteBtn).not.toBeDisabled();
  });

  it("calls dsarAnonymise when delete is confirmed", async () => {
    mockDsarAnonymise.mockResolvedValue({ success: true, message: "Done" });
    renderModal();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /continue/i })
      ).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    const input = screen.getByPlaceholderText("user@test.com");
    fireEvent.change(input, { target: { value: "user@test.com" } });
    fireEvent.click(screen.getByRole("button", { name: /delete my account/i }));

    await waitFor(() => {
      expect(mockDsarAnonymise).toHaveBeenCalledWith("test-cuid", "test-uid");
    });
  });

  it("calls onClose when cancel is clicked", async () => {
    renderModal();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /cancel/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it("shows download button and triggers export", async () => {
    mockDsarExport.mockResolvedValue({
      userId: "test-uid",
      exportedAt: "2026-01-01",
    });

    // Mock URL APIs
    const createObjectURL = jest.fn(() => "blob:test");
    const revokeObjectURL = jest.fn();
    global.URL.createObjectURL = createObjectURL;
    global.URL.revokeObjectURL = revokeObjectURL;

    renderModal();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /download my data/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /download my data/i }));

    await waitFor(() => {
      expect(mockDsarExport).toHaveBeenCalledWith("test-cuid", "test-uid");
    });
  });

  it("resets to step 1 when modal is reopened", async () => {
    const { rerender } = renderModal();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /continue/i })
      ).not.toBeDisabled();
    });

    // Advance to step 2
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByText("Confirm Deletion")).toBeInTheDocument();

    // Close and reopen
    rerender(
      <QueryClientProvider client={queryClient}>
        <AccountDeletionModal {...defaultProps} isOpen={false} />
      </QueryClientProvider>
    );
    rerender(
      <QueryClientProvider client={queryClient}>
        <AccountDeletionModal {...defaultProps} isOpen={true} />
      </QueryClientProvider>
    );

    // Should be back on step 1
    expect(
      screen.getByText("This action is permanent and cannot be undone")
    ).toBeInTheDocument();
  });
});
