"use client";
import { notification, message } from "antd";
import { EventTypes, events } from "@services/events";
import { Button } from "@components/FormElements/Button";
import { setNotificationBridge } from "@utils/errorHandler";
import React, { createContext, useContext, useEffect, useRef } from "react";

const MAX_VISIBLE_TOASTS = 2;

type NotificationInstance = "info" | "warning" | "error" | "success" | "open";
type QueuedToast = {
  type: NotificationInstance;
  title: string;
  description: string;
  duration: number;
  signature: string;
};
type MessageInstance =
  | "info"
  | "warning"
  | "error"
  | "success"
  | "loading"
  | "open";

type NotificationContextMetaType = {
  btnText?: string;
  onClose?: () => void;
  duration?: number | null;
};

type MessageContextMetaType = {
  duration?: number;
  onClose?: () => void;
  key?: string;
};

type ConfirmOptions = {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: "warning" | "error" | "info";
};

type NotificationContextType = {
  openNotification: (
    type: NotificationInstance,
    title: string,
    description: string,
    opts?: NotificationContextMetaType
  ) => void;

  message: Record<
    MessageInstance,
    (content: string, opts?: MessageContextMetaType) => void
  >;

  confirm: (options: ConfirmOptions) => void;
};

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotification must be used within a NotificationProvider"
    );
  }
  return context;
};

const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const [api, contextHolder] = notification.useNotification();
  const [messageApi, messageContextHolder] = message.useMessage({
    maxCount: 3,
  });
  // Toasts on screen (key → signature) and toasts waiting for a free slot
  const visibleToasts = useRef(new Map<string, string>());
  const waitingToasts = useRef<QueuedToast[]>([]);
  const toastCounter = useRef(0);

  const toastTitle = (title: string) => (
    <span className="app-toast__title">{title}</span>
  );
  const toastDescription = (description: string) => (
    <span className="app-toast__description">{description}</span>
  );

  const openNotification = (
    type: NotificationInstance,
    title: string,
    description: string,
    opts?: NotificationContextMetaType
  ) => {
    if (type === "open" && opts) {
      // Same title and text reuse one key, so a double-click updates the toast, not stacks it
      const key = `open|${title}|${description}`;
      const actions = [
        <Button
          key="close"
          label={opts?.btnText ?? ""}
          className="btn-sm btn-primary"
          onClick={() => api.destroy(key)}
        />,
      ];

      api[type]({
        message: toastTitle(title),
        placement: "topRight",
        actions,
        key,
        duration: 0,
        className: "app-toast",
        onClick: opts.onClose,
        description: toastDescription(description),
      });
      return;
    }

    const signature = `${type}|${title}|${description}`;
    const isDuplicate =
      [...visibleToasts.current.values()].includes(signature) ||
      waitingToasts.current.some((toast) => toast.signature === signature);
    if (isDuplicate) return;

    waitingToasts.current.push({
      type,
      title,
      description,
      duration: opts?.duration || 4,
      signature,
    });
    showWaitingToasts();
  };

  const showWaitingToasts = () => {
    while (
      visibleToasts.current.size < MAX_VISIBLE_TOASTS &&
      waitingToasts.current.length > 0
    ) {
      const toast = waitingToasts.current.shift() as QueuedToast;
      const key = `toast${++toastCounter.current}`;
      visibleToasts.current.set(key, toast.signature);

      api[toast.type]({
        key,
        duration: toast.duration,
        message: toastTitle(toast.title),
        placement: "topRight",
        description: toastDescription(toast.description),
        className: "app-toast",
        onClose: () => {
          visibleToasts.current.delete(key);
          showWaitingToasts();
        },
      });
    }
  };

  const createMessageMethod = (type: MessageInstance) => {
    return (content: string, opts?: MessageContextMetaType) => {
      messageApi[type]({
        content,
        duration: opts?.duration ?? 3,
        key: opts?.key,
        onClose: opts?.onClose,
      });
    };
  };

  const messageHandler = {
    open: createMessageMethod("open"),
    info: createMessageMethod("info"),
    success: createMessageMethod("success"),
    warning: createMessageMethod("warning"),
    error: createMessageMethod("error"),
    loading: createMessageMethod("loading"),
  };

  const confirm = (options: ConfirmOptions) => {
    const {
      title,
      message: content,
      onConfirm,
      onCancel,
      confirmText = "Yes",
      cancelText = "Cancel",
      type = "warning",
    } = options;

    const key = `confirm${Date.now()}`;

    const handleConfirm = () => {
      api.destroy(key);
      onConfirm();
    };

    const handleCancel = () => {
      api.destroy(key);
      onCancel?.();
    };

    const actions = [
      <Button
        key="cancel"
        label={cancelText}
        className="btn-sm btn-default"
        onClick={handleCancel}
      />,
      <Button
        key="confirm"
        label={confirmText}
        className={`btn-sm ${type === "error" ? "btn-danger" : "btn-primary"}`}
        onClick={handleConfirm}
      />,
    ];

    api[type]({
      message: toastTitle(title),
      description: toastDescription(content),
      placement: "topRight",
      actions,
      key,
      duration: 0,
      className: "app-toast",
    });
  };

  // notification bridge for error handler
  useEffect(() => {
    const notificationAdapter = (
      type: "success" | "error" | "info" | "warning",
      message: string,
      description?: string
    ) => {
      openNotification(type, message, description || "", undefined);
    };

    setNotificationBridge(notificationAdapter);

    return () => {
      setNotificationBridge(null);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = events.subscribe<{
      url: string;
      retryAfter: number;
      message: string;
    }>(EventTypes.RATE_LIMIT_EXCEEDED, (data) => {
      openNotification(
        "warning",
        "Rate Limit Exceeded",
        data.message,
        { duration: 10 } // Show for 10 seconds
      );
    });

    return unsubscribe;
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        openNotification,
        message: messageHandler,
        confirm,
      }}
    >
      {contextHolder}
      {messageContextHolder}
      {children}
    </NotificationContext.Provider>
  );
};

export { NotificationProvider, useNotification };
