import "@testing-library/jest-dom";
import React from "react";
import { authService } from "@services/auth";
import userEvent from "@testing-library/user-event";
import { EventTypes, events } from "@services/events";
import { signOutAndRedirectToLogin } from "@configs/axios";
import type { ICurrentUser } from "@interfaces/auth.interface";
import { SessionExpiredModal } from "@components/SessionExpiredModal";
import { waitFor, render, screen, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ client: { cuid: "c1" } }),
}));

jest.mock("@services/auth", () => ({
  authService: { currentuser: jest.fn() },
}));

jest.mock("@configs/axios", () => ({
  signOutAndRedirectToLogin: jest.fn(),
}));

const renderModal = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionExpiredModal />
    </QueryClientProvider>
  );

const expireSession = () =>
  act(() => events.publish(EventTypes.SESSION_EXPIRED, null));

describe("SessionExpiredModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("registers as the SESSION_EXPIRED listener and stays hidden until the session expires", () => {
    renderModal();

    expect(events.getSubscriberCount(EventTypes.SESSION_EXPIRED)).toBe(1);
    expect(
      screen.queryByText("Your session has expired")
    ).not.toBeInTheDocument();
  });

  it("opens the sign-in page in a new tab so the current page is kept", async () => {
    const openSpy = jest.spyOn(window, "open").mockReturnValue(null);
    renderModal();
    expireSession();

    await userEvent.click(screen.getByText("Sign in in a new tab"));

    expect(openSpy).toHaveBeenCalledWith("/login", "_blank", "noopener");
    expect(signOutAndRedirectToLogin).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it("closes once the session is valid again", async () => {
    jest.mocked(authService.currentuser).mockResolvedValue({
      success: true,
      data: {} as ICurrentUser,
    });
    renderModal();
    expireSession();

    await userEvent.click(screen.getByText("Continue"));

    expect(authService.currentuser).toHaveBeenCalledWith("c1");
    await waitFor(() =>
      expect(
        screen.queryByText("Your session has expired")
      ).not.toBeInTheDocument()
    );
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "You're signed in again",
      expect.any(String)
    );
  });

  it("stays open when the user is still signed out", async () => {
    jest
      .mocked(authService.currentuser)
      .mockRejectedValue(new Error("Unauthorized"));
    renderModal();
    expireSession();

    await userEvent.click(screen.getByText("Continue"));

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Still signed out",
        expect.any(String)
      )
    );
    expect(screen.getByText("Your session has expired")).toBeInTheDocument();
  });

  it("falls back to the full sign-out when the user chooses to sign in here", async () => {
    renderModal();
    expireSession();

    await userEvent.click(screen.getByText("Sign in here instead"));

    expect(signOutAndRedirectToLogin).toHaveBeenCalled();
  });
});
