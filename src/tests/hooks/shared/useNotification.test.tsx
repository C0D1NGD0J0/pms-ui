import { ReactElement } from "react";
import { renderHook, render, screen, act } from "@testing-library/react";
import { NotificationProvider, useNotification } from "@hooks/useNotification";

// Create mock API functions
const mockNotificationApi = {
  info: jest.fn(),
  warning: jest.fn(),
  error: jest.fn(),
  success: jest.fn(),
  open: jest.fn(),
  destroy: jest.fn(),
};

const mockMessageApi = {
  info: jest.fn(),
  warning: jest.fn(),
  error: jest.fn(),
  success: jest.fn(),
  loading: jest.fn(),
  open: jest.fn(),
};

jest.mock("antd", () => ({
  notification: {
    useNotification: () => [
      mockNotificationApi,
      <div key="notification-holder" data-testid="notification-holder" />,
    ],
  },
  message: {
    useMessage: () => [
      mockMessageApi,
      <div key="message-holder" data-testid="message-holder" />,
    ],
  },
}));

describe("useNotification", () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <NotificationProvider>{children}</NotificationProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should throw error when used outside NotificationProvider", () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation();

    expect(() => {
      renderHook(() => useNotification());
    }).toThrow("useNotification must be used within a NotificationProvider");

    consoleSpy.mockRestore();
  });

  describe("openNotification", () => {
    it("should open notification with custom duration", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.openNotification(
          "success",
          "Success",
          "Operation successful",
          { duration: 10 }
        );
      });

      expect(mockNotificationApi.success).toHaveBeenCalledWith(
        expect.objectContaining({
          duration: 10,
          placement: "topRight",
          className: "app-toast",
        })
      );
    });

    it("should open notification with custom button for 'open' type", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });
      const onClose = jest.fn();

      act(() => {
        result.current.openNotification("open", "Alert", "Custom alert", {
          btnText: "Got it",
          onClose,
        });
      });

      expect(mockNotificationApi.open).toHaveBeenCalledWith(
        expect.objectContaining({
          placement: "topRight",
          duration: 0,
          onClick: onClose,
          className: "app-toast",
        })
      );
    });
  });

  describe("toast queue", () => {
    const shownTitles = () =>
      mockNotificationApi.success.mock.calls.map(
        ([config]) => config.message.props.children
      );
    const closeToast = (index: number) =>
      act(() => mockNotificationApi.success.mock.calls[index][0].onClose());

    it("shows two toasts at a time and the next one when a slot frees up", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.openNotification("success", "First", "one");
        result.current.openNotification("success", "Second", "two");
        result.current.openNotification("success", "Third", "three");
      });
      expect(shownTitles()).toEqual(["First", "Second"]);

      closeToast(0);
      expect(shownTitles()).toEqual(["First", "Second", "Third"]);
    });

    it("skips a toast identical to one already showing or waiting", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.openNotification("success", "Saved", "done");
        result.current.openNotification("success", "Saved", "done");
        result.current.openNotification("success", "Other", "x");
        result.current.openNotification("success", "Later", "y");
        result.current.openNotification("success", "Later", "y");
      });
      closeToast(0);
      closeToast(1);

      expect(shownTitles()).toEqual(["Saved", "Other", "Later"]);
    });

    it("shows the same toast again once the first has closed", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.openNotification("success", "Saved", "done");
      });
      closeToast(0);
      act(() => {
        result.current.openNotification("success", "Saved", "done");
      });

      expect(shownTitles()).toEqual(["Saved", "Saved"]);
    });

    it("lets confirm prompts skip the queue", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.openNotification("success", "First", "one");
        result.current.openNotification("success", "Second", "two");
        result.current.confirm({
          title: "Sure?",
          message: "Really",
          onConfirm: jest.fn(),
        });
      });

      expect(mockNotificationApi.warning).toHaveBeenCalledTimes(1);
    });
  });

  describe("message", () => {
    it("should display success message with custom duration", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.message.success("Success!", { duration: 5 });
      });

      expect(mockMessageApi.success).toHaveBeenCalledWith({
        content: "Success!",
        duration: 5,
        key: undefined,
        onClose: undefined,
      });
    });
  });

  describe("confirm", () => {
    it("should display confirm modal with default type", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });
      const onConfirm = jest.fn();

      act(() => {
        result.current.confirm({
          title: "Confirm Action",
          message: "Are you sure?",
          onConfirm,
        });
      });

      expect(mockNotificationApi.warning).toHaveBeenCalledWith(
        expect.objectContaining({
          placement: "topRight",
          duration: 0,
          className: "app-toast",
        })
      );
    });

    it("should display error type confirm modal", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });
      const onConfirm = jest.fn();

      act(() => {
        result.current.confirm({
          title: "Delete Item",
          message: "This cannot be undone",
          onConfirm,
          type: "error",
        });
      });

      expect(mockNotificationApi.error).toHaveBeenCalled();
    });

    // Renders the actions the hook handed to the notification engine
    const renderActions = (api: jest.Mock) =>
      render(<>{(api.mock.calls[0][0].actions as ReactElement[]) ?? []}</>);

    it("uses the app's own buttons for confirm and cancel", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });
      const onConfirm = jest.fn();
      const onCancel = jest.fn();

      act(() => {
        result.current.confirm({
          title: "Reload?",
          message: "A new version is available",
          confirmText: "Reload",
          cancelText: "Later",
          type: "info",
          onConfirm,
          onCancel,
        });
      });
      renderActions(mockNotificationApi.info);

      const confirmButton = screen.getByRole("button", { name: "Reload" });
      const cancelButton = screen.getByRole("button", { name: "Later" });
      expect(confirmButton).toHaveClass("btn btn-sm btn-primary");
      expect(cancelButton).toHaveClass("btn btn-sm btn-default");

      confirmButton.click();
      cancelButton.click();
      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(mockNotificationApi.destroy).toHaveBeenCalledTimes(2);
    });

    it("marks the confirm button as dangerous for error prompts", () => {
      const { result } = renderHook(() => useNotification(), { wrapper });

      act(() => {
        result.current.confirm({
          title: "Delete Item",
          message: "This cannot be undone",
          confirmText: "Delete",
          onConfirm: jest.fn(),
          type: "error",
        });
      });
      renderActions(mockNotificationApi.error);

      expect(screen.getByRole("button", { name: "Delete" })).toHaveClass(
        "btn-danger"
      );
    });
  });
});
