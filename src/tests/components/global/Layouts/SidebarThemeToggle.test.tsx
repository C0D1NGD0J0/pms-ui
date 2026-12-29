import React from "react";
import "@testing-library/jest-dom";
import { userService } from "@services/users";
import { Sidebar } from "@components/Layouts/Sidebar";
import { fireEvent, waitFor, render, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

// Stateful stand-in for the theme context, so toggling flips the value like the real one
jest.mock("@theme/index", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useState } = require("react");
  return {
    useTheme: () => {
      const [theme, setTheme] = useState("light");
      return {
        theme,
        toggleTheme: () =>
          setTheme((t: string) => (t === "light" ? "dark" : "light")),
      };
    },
  };
});
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    isLoggedIn: true,
    user: { uid: "USERUID001" },
    client: { cuid: "CUID001" },
  }),
}));
jest.mock("@services/users", () => ({
  userService: { updateUserProfile: jest.fn() },
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useLogout", () => ({ useLogout: () => jest.fn() }));
jest.mock("@hooks/event", () => ({ useEvent: jest.fn() }));
jest.mock("@hooks/useMenuItems", () => ({
  useMenuItems: () => ({
    menuSections: [],
    getResolvedPath: (path: string) => path,
    labelsWithUnread: new Map(),
  }),
}));
jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));

const mockedUpdateProfile = userService.updateUserProfile as jest.Mock;

const renderSidebar = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <Sidebar />
    </QueryClientProvider>
  );

const toggle = () => fireEvent.click(document.getElementById("theme-toggle")!);

describe("Sidebar theme toggle", () => {
  beforeEach(() => jest.clearAllMocks());

  it("switches the theme and saves it to the profile so a refresh keeps it", async () => {
    mockedUpdateProfile.mockResolvedValue({ success: true });
    renderSidebar();

    toggle();

    expect(document.getElementById("theme-toggle")).toBeChecked();
    await waitFor(() =>
      expect(mockedUpdateProfile).toHaveBeenCalledWith(
        "CUID001",
        "USERUID001",
        { settings: { theme: "dark" } }
      )
    );
  });

  it("saves the latest choice when toggled again while a save is running", async () => {
    let finishFirstSave: (value: unknown) => void = () => {};
    mockedUpdateProfile
      .mockImplementationOnce(
        () => new Promise((resolve) => (finishFirstSave = resolve))
      )
      .mockResolvedValue({ success: true });
    renderSidebar();

    toggle(); // dark — save starts
    await waitFor(() => expect(mockedUpdateProfile).toHaveBeenCalledTimes(1));
    toggle(); // back to light while the first save is still running

    await act(async () => finishFirstSave({ success: true }));

    await waitFor(() => expect(mockedUpdateProfile).toHaveBeenCalledTimes(2));
    expect(mockedUpdateProfile).toHaveBeenLastCalledWith(
      "CUID001",
      "USERUID001",
      { settings: { theme: "light" } }
    );
  });
});
