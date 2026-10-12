import React from "react";
import { authService } from "@services/auth";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import EmailChangeConfirmPage from "@app/(auth)/email_change/confirm/page";
import { fireEvent, waitFor, screen, render } from "@testing-library/react";

jest.mock("@services/auth");
let mockToken: string | null = null;
jest.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: () => mockToken }),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
  }),
  usePathname: () => "/email_change/confirm",
}));

const mockedAuthService = authService as jest.Mocked<typeof authService>;
const TOKEN = "ab".repeat(32);

const withToken = (token: string | null) => {
  mockToken = token;
};

const renderPage = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <EmailChangeConfirmPage />
    </QueryClientProvider>
  );

describe("Email change confirm page", () => {
  beforeEach(() => jest.clearAllMocks());

  it("waits for an explicit click before redeeming the token", async () => {
    withToken(TOKEN);
    mockedAuthService.confirmEmailChange.mockResolvedValue({ success: true });
    renderPage();

    expect(mockedAuthService.confirmEmailChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm new email" }));

    await waitFor(() =>
      expect(mockedAuthService.confirmEmailChange).toHaveBeenCalledWith(TOKEN)
    );
    expect(await screen.findAllByText("Email Updated!")).not.toHaveLength(0);
    expect(screen.getByRole("link", { name: /Sign in/ })).toHaveAttribute(
      "href",
      "/login"
    );
  });

  it("shows the API error when the link is invalid or expired", async () => {
    withToken(TOKEN);
    mockedAuthService.confirmEmailChange.mockRejectedValue({
      response: {
        data: {
          message: "This email confirmation link is invalid or has expired.",
        },
      },
    });
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Confirm new email" }));

    expect(await screen.findByText("Link not valid")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This email confirmation link is invalid or has expired."
      )
    ).toBeInTheDocument();
  });

  it("flags a link without a token", () => {
    withToken(null);
    renderPage();
    expect(
      screen.getByText("This confirmation link is incomplete.")
    ).toBeInTheDocument();
  });
});
