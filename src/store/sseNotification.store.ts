import { create } from "zustand";
import { notificationService } from "@services/notification";
import { createJSONStorage, persist } from "zustand/middleware";
import { EventTypes, events } from "@services/events/eventSystem";
import {
  NotificationFilters,
  INotification,
} from "@interfaces/notification.interface";

type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error";

interface SubscriptionInfo {
  showPaymentModal: boolean;
  paymentStatus: "success" | "canceled" | "failed" | null;
  paymentMessage: string;
  eventType: string | null;
  subscription?: {
    plan: string;
    status: string;
    endDate?: string;
  };
}

interface NotificationState {
  notifications: INotification[];
  announcements: INotification[];
  connectionStatus: ConnectionStatus;
  error?: string;
  personalSourceRef: EventSource | null;
  announcementsSourceRef: EventSource | null;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  lastPersonalEventId: string | null;
  lastAnnouncementEventId: string | null;
  subscriptionInfo: SubscriptionInfo;
  actions: {
    initializeConnection: (cuid: string, filters?: NotificationFilters) => void;
    disconnectStreams: () => void;
    markAsRead: (cuid: string, nuid: string) => Promise<void>;
    markAllAsRead: (cuid: string) => Promise<void>;
    archiveNotification: (cuid: string, nuid: string) => Promise<void>;
    archiveAllRead: (cuid: string) => Promise<void>;
    reconnect: (cuid: string, filters?: NotificationFilters) => void;
    setupPersonalStream: (cuid: string, filters?: NotificationFilters) => void;
    setupAnnouncementsStream: (
      cuid: string,
      filters?: NotificationFilters
    ) => void;
    attemptReconnection: (
      streamType: "personal" | "announcements",
      cuid: string,
      filters?: NotificationFilters
    ) => void;
    clearState: () => void;
    handleSubscriptionUpdate: (data: any) => void;
    closePaymentModal: () => void;
  };
}

const useSSENotificationStore = create<NotificationState>()(
  persist<NotificationState>(
    (set, get) => ({
      notifications: [],
      announcements: [],
      connectionStatus: "disconnected",
      error: undefined,
      personalSourceRef: null,
      announcementsSourceRef: null,
      reconnectAttempts: 0,
      maxReconnectAttempts: 5,
      lastPersonalEventId: null,
      lastAnnouncementEventId: null,
      subscriptionInfo: {
        showPaymentModal: false,
        paymentStatus: null,
        paymentMessage: "",
        eventType: null,
        subscription: undefined,
      },
      actions: {
        initializeConnection: (cuid: string, filters?: NotificationFilters) => {
          const { personalSourceRef, announcementsSourceRef } = get();
          if (personalSourceRef || announcementsSourceRef) return;

          get().actions.setupPersonalStream(cuid, filters);
          get().actions.setupAnnouncementsStream(cuid, filters);
        },

        setupPersonalStream: (cuid: string, filters?: NotificationFilters) => {
          const { personalSourceRef, lastPersonalEventId } = get();
          if (!cuid || personalSourceRef) return;

          set({ connectionStatus: "connecting" });
          const streamFilters: NotificationFilters = {
            page: 1,
            limit: 40,
            ...filters,
            ...(lastPersonalEventId ? { since: lastPersonalEventId } : {}),
          };
          const newPersonalSource =
            notificationService.createPersonalNotificationsStream(
              cuid,
              streamFilters
            );
          set({ personalSourceRef: newPersonalSource });

          newPersonalSource.addEventListener("my-notifications", (event) => {
            const data = JSON.parse(event.data);

            if (event.lastEventId) {
              set({ lastPersonalEventId: event.lastEventId });
            }

            // `shouldDisplay` controls badge/list/toast — defaults true for
            // backwards compatibility with server responses that lack the field.
            const shouldDisplay = data.shouldDisplay !== false;

            if (shouldDisplay) {
              if (data.isInitial) {
                set({
                  notifications: data.notifications,
                  connectionStatus: "connected",
                  error: undefined,
                  reconnectAttempts: 0,
                });
              } else {
                set((state) => {
                  const existingNuids = new Set(
                    state.notifications.map((n) => n.nuid)
                  );
                  const fresh = data.notifications.filter(
                    (n: INotification) => !existingNuids.has(n.nuid)
                  );
                  return {
                    notifications: [...fresh, ...state.notifications],
                    connectionStatus: "connected",
                    error: undefined,
                    reconnectAttempts: 0,
                  };
                });
              }
            }

            // Always publish domain events so query hooks invalidate stale data,
            // even when the user has disabled in-app notification display.
            // dataRefreshType is set when shouldDisplay=false and no notification
            // document was created — it carries just the notification category.
            const incoming: INotification[] = data.notifications ?? [];
            const refreshType: string | undefined = data.dataRefreshType;

            if (
              incoming.some((n) => n.type === "payment") ||
              refreshType === "payment"
            ) {
              events.publish(EventTypes.PAYMENT_UPDATED, null);
            }
            if (
              incoming.some((n) => n.type === "maintenance") ||
              refreshType === "maintenance"
            ) {
              events.publish(EventTypes.MAINTENANCE_UPDATED, null);
            }
            if (
              incoming.some((n) => n.type === "inspection") ||
              refreshType === "inspection"
            ) {
              events.publish(EventTypes.INSPECTION_UPDATED, null);
            }
          });

          newPersonalSource.addEventListener("job-notification", (event) => {
            const jobUpdate = JSON.parse(event.data);
            const getJobTitle = () => {
              const jobTypeLabel =
                jobUpdate.jobType === "csv_validation"
                  ? "CSV validation"
                  : jobUpdate.jobType === "csv_invitation"
                    ? "CSV import"
                    : jobUpdate.jobType === "csv_property_validation"
                      ? "Property CSV validation"
                      : jobUpdate.jobType === "csv_property_import"
                        ? "Property CSV import"
                        : jobUpdate.jobType.replace(/_/g, " ");

              if (jobUpdate.stage === "started") {
                return `${jobTypeLabel} started`;
              } else if (jobUpdate.stage === "completed") {
                return `${jobTypeLabel} completed`;
              } else if (jobUpdate.stage === "failed") {
                return `${jobTypeLabel} failed`;
              }
              return jobTypeLabel;
            };

            // convert job notification to INotification format
            const notification: INotification = {
              id: jobUpdate.jobId,
              nuid: `job-${jobUpdate.jobId}`,
              title: getJobTitle(),
              message: jobUpdate.message || jobUpdate.metadata?.message || "",
              type: "system",
              priority: jobUpdate.stage === "failed" ? "high" : "medium",
              recipientType: "individual",
              isRead: false,
              createdAt: new Date().toISOString(),
              metadata: {
                jobId: jobUpdate.jobId,
                jobType: jobUpdate.jobType,
                stage: jobUpdate.stage,
                progress: jobUpdate.progress,
                isTransient: true,
                errors: jobUpdate.errors,
                errorCount: jobUpdate.errorCount,
                totalRows: jobUpdate.totalRows,
                validCount: jobUpdate.validCount,
                createdCount: jobUpdate.createdCount,
                totalItems: jobUpdate.totalItems,
                validData: jobUpdate.validData,
                ...jobUpdate.metadata,
              },
            };

            set((state) => ({
              notifications: [notification, ...state.notifications],
            }));
          });

          newPersonalSource.addEventListener("resource-event", (event) => {
            try {
              const data = JSON.parse(event.data);
              switch (data.resource) {
                case "maintenance":
                  events.publish(EventTypes.MAINTENANCE_UPDATED, data);
                  break;
                case "inspection":
                  events.publish(EventTypes.INSPECTION_UPDATED, data);
                  break;
                case "lease":
                  events.publish(EventTypes.LEASE_UPDATED, data);
                  break;
                case "invoice":
                  events.publish(EventTypes.PAYMENT_UPDATED, data);
                  break;
                case "payment":
                  events.publish(EventTypes.PAYMENT_METHOD_UPDATED, data);
                  break;
                case "report":
                  events.publish(EventTypes.REPORT_READY, data);
                  break;
                case "subscription":
                  if (data.action === "REFETCH_CURRENT_USER") {
                    get().actions.handleSubscriptionUpdate(data);
                    events.publish(EventTypes.GET_CURRENT_USER, null);
                    const paymentEventTypes = new Set([
                      "subscription_activated",
                      "subscription_renewed",
                      "payment_failed",
                    ]);
                    if (paymentEventTypes.has(data.eventType)) {
                      const isSuccess =
                        data.eventType === "subscription_activated" ||
                        data.eventType === "subscription_renewed";
                      set({
                        subscriptionInfo: {
                          showPaymentModal: true,
                          paymentStatus: isSuccess ? "success" : "failed",
                          paymentMessage: data.message || "",
                          eventType: data.eventType,
                          subscription: data.subscription,
                        },
                      });
                    }
                  }
                  break;
              }
            } catch {
              // Malformed payload — discard silently to keep the EventSource alive.
            }
          });

          newPersonalSource.onerror = () => {
            if (newPersonalSource.readyState === EventSource.CLOSED) {
              set({ connectionStatus: "error" });
              get().actions.attemptReconnection("personal", cuid, filters);
            }
          };

          newPersonalSource.onopen = () => {
            set({ connectionStatus: "connected" });
          };
        },

        setupAnnouncementsStream: (
          cuid: string,
          filters?: NotificationFilters
        ) => {
          const { announcementsSourceRef, lastAnnouncementEventId } = get();
          if (!cuid || announcementsSourceRef) return;

          const streamFilters: NotificationFilters = {
            ...filters,
            ...(lastAnnouncementEventId
              ? { since: lastAnnouncementEventId }
              : {}),
          };
          const newAnnouncementsSource =
            notificationService.createAnnouncementsStream(cuid, streamFilters);
          set({ announcementsSourceRef: newAnnouncementsSource });

          newAnnouncementsSource.addEventListener("announcements", (event) => {
            const data = JSON.parse(event.data);

            if (event.lastEventId) {
              set({ lastAnnouncementEventId: event.lastEventId });
            }

            if (data.isInitial) {
              set({ announcements: data.notifications || [] });
            } else {
              set((state) => {
                const existingNuids = new Set(
                  state.announcements.map((n) => n.nuid)
                );
                const fresh = (data.notifications || []).filter(
                  (n: INotification) => !existingNuids.has(n.nuid)
                );
                return { announcements: [...fresh, ...state.announcements] };
              });
            }

            // Publish domain events so query hooks can invalidate stale data.
            const incoming: INotification[] = data.notifications ?? [];
            if (incoming.some((n) => n.type === "payment")) {
              events.publish(EventTypes.PAYMENT_UPDATED, null);
            }
            if (incoming.some((n) => n.type === "maintenance")) {
              events.publish(EventTypes.MAINTENANCE_UPDATED, null);
            }
            if (incoming.some((n) => n.type === "inspection")) {
              events.publish(EventTypes.INSPECTION_UPDATED, null);
            }
          });

          // Handle resource-event broadcasts sent to PM roles (e.g. ai-analysis-ready).
          // These use the same event-type as individual streams but arrive on the
          // announcement channel, so we need a separate listener here.
          newAnnouncementsSource.addEventListener("resource-event", (event) => {
            try {
              const data = JSON.parse(event.data);
              if (data.resource === "maintenance") {
                events.publish(EventTypes.MAINTENANCE_UPDATED, data);
              }
              if (data.resource === "inspection") {
                events.publish(EventTypes.INSPECTION_UPDATED, data);
              }
            } catch {
              // malformed event — ignore
            }
          });

          // Dashboard metrics invalidation — triggered by payment success, refunds,
          // maintenance status changes, etc.
          newAnnouncementsSource.addEventListener("metrics:update", (event) => {
            try {
              const data = JSON.parse(event.data);
              events.publish(EventTypes.METRICS_UPDATED, data);
            } catch {
              // malformed event — ignore
            }
          });

          newAnnouncementsSource.onerror = () => {
            if (newAnnouncementsSource.readyState === EventSource.CLOSED) {
              get().actions.attemptReconnection("announcements", cuid, filters);
            }
          };
        },

        attemptReconnection: (
          streamType: "personal" | "announcements",
          cuid: string,
          filters?: NotificationFilters
        ) => {
          const { reconnectAttempts, maxReconnectAttempts } = get();

          if (reconnectAttempts >= maxReconnectAttempts) {
            set({
              connectionStatus: "error",
              error: "Max reconnection attempts reached",
            });
            return;
          }

          const newAttempts = reconnectAttempts + 1;
          const delay = Math.min(1000 * Math.pow(2, newAttempts), 30000);

          set({
            connectionStatus: "connecting",
            reconnectAttempts: newAttempts,
          });

          setTimeout(() => {
            if (streamType === "personal") {
              const { personalSourceRef } = get();
              personalSourceRef?.close();
              set({ personalSourceRef: null });
              get().actions.setupPersonalStream(cuid, filters);
            } else {
              const { announcementsSourceRef } = get();
              announcementsSourceRef?.close();
              set({ announcementsSourceRef: null });
              get().actions.setupAnnouncementsStream(cuid, filters);
            }
          }, delay);
        },

        markAsRead: async (cuid: string, nuid: string) => {
          if (!cuid) return;

          try {
            await notificationService.markAsRead(cuid, nuid);

            set((state) => ({
              notifications: state.notifications.map((notif) =>
                notif.nuid === nuid ? { ...notif, isRead: true } : notif
              ),
              announcements: state.announcements.map((notif) =>
                notif.nuid === nuid ? { ...notif, isRead: true } : notif
              ),
            }));
          } catch (error) {
            console.error("Failed to mark notification as read:", error);
          }
        },

        markAllAsRead: async (cuid: string) => {
          if (!cuid) return;

          try {
            await notificationService.markAllAsRead(cuid);

            set((state) => ({
              notifications: state.notifications.map((notif) => ({
                ...notif,
                isRead: true,
              })),
              announcements: state.announcements.map((notif) => ({
                ...notif,
                isRead: true,
              })),
            }));
          } catch (error) {
            console.error("Failed to mark all notifications as read:", error);
          }
        },

        archiveNotification: async (cuid: string, nuid: string) => {
          if (!cuid) return;

          try {
            await notificationService.archiveNotification(cuid, nuid);

            set((state) => ({
              notifications: state.notifications.filter(
                (notif) => notif.nuid !== nuid
              ),
              announcements: state.announcements.filter(
                (notif) => notif.nuid !== nuid
              ),
            }));
          } catch (error) {
            console.error("Failed to archive notification:", error);
          }
        },

        archiveAllRead: async (cuid: string) => {
          if (!cuid) return;

          try {
            await notificationService.archiveAllRead(cuid);

            set((state) => ({
              notifications: state.notifications.filter(
                (notif) => !notif.isRead
              ),
              announcements: state.announcements.filter(
                (notif) => !notif.isRead
              ),
            }));
          } catch (error) {
            console.error("Failed to archive read notifications:", error);
          }
        },

        reconnect: (cuid: string, filters?: NotificationFilters) => {
          const { personalSourceRef, announcementsSourceRef } = get();

          set({
            reconnectAttempts: 0,
            error: undefined,
          });

          personalSourceRef?.close();
          announcementsSourceRef?.close();

          set({
            personalSourceRef: null,
            announcementsSourceRef: null,
          });

          if (cuid) {
            get().actions.setupPersonalStream(cuid, filters);
            get().actions.setupAnnouncementsStream(cuid, filters);
          }
        },

        disconnectStreams: () => {
          const { personalSourceRef, announcementsSourceRef } = get();

          personalSourceRef?.close();
          announcementsSourceRef?.close();

          set({
            personalSourceRef: null,
            announcementsSourceRef: null,
            connectionStatus: "disconnected",
            notifications: [],
            announcements: [],
            reconnectAttempts: 0,
            lastPersonalEventId: null,
            lastAnnouncementEventId: null,
            error: undefined,
          });
        },

        clearState: () => {
          get().actions.disconnectStreams();
        },

        handleSubscriptionUpdate: (data: any) => {
          const notificationConfig: Record<
            string,
            { title: string; priority: "high" | "medium" | "low" }
          > = {
            subscription_activated: {
              title: "🎉 Subscription Activated",
              priority: "high",
            },
            subscription_renewed: {
              title: "✓ Subscription Renewed",
              priority: "medium",
            },
            payment_failed: {
              title: "⚠️ Payment Failed",
              priority: "high",
            },
            subscription_expired: {
              title: "Subscription Expired",
              priority: "high",
            },
            subscription_canceled: {
              title: "Subscription Canceled",
              priority: "medium",
            },
            subscription_updated: {
              title: "Subscription Updated",
              priority: "medium",
            },
          };

          // Silent SSE events (no message) only trigger refetch, no notification
          if (!data.message) return;

          const config = notificationConfig[data.eventType] || {
            title: "Subscription Update",
            priority: "medium" as const,
          };

          const notification: INotification = {
            id: `sub-${Date.now()}-${Math.random()}`,
            nuid: `sub-${Date.now()}-${Math.random()}`,
            title: config.title,
            message: data.message,
            type: "system",
            priority: config.priority,
            isRead: false,
            createdAt: data.timestamp || new Date().toISOString(),
            recipientType: "individual",
            metadata: {
              isTransient: true,
              eventType: data.eventType,
              subscription: data.subscription,
            },
          };

          set((state) => ({
            notifications: [notification, ...state.notifications],
          }));
        },

        closePaymentModal: () => {
          set({
            subscriptionInfo: {
              showPaymentModal: false,
              paymentStatus: null,
              paymentMessage: "",
              eventType: null,
              subscription: undefined,
            },
          });
        },
      },
    }),
    {
      name: "notification-storage",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => {
        return {
          connectionStatus: state.connectionStatus,
        } as unknown as NotificationState;
      },
    }
  )
);

export const useSSENotifications = () => {
  const {
    notifications,
    announcements,
    connectionStatus,
    error,
    reconnectAttempts,
    maxReconnectAttempts,
    subscriptionInfo,
  } = useSSENotificationStore();

  return {
    notifications,
    announcements,
    connectionStatus,
    error,
    reconnectAttempts,
    maxReconnectAttempts,
    subscriptionInfo,
    isConnected: connectionStatus === "connected",
    isConnecting: connectionStatus === "connecting",
    hasError: connectionStatus === "error",
  };
};

export const useSSENotificationActions = () => {
  const { actions } = useSSENotificationStore();
  return {
    initializeConnection: actions.initializeConnection,
    disconnectStreams: actions.disconnectStreams,
    markAsRead: actions.markAsRead,
    markAllAsRead: actions.markAllAsRead,
    archiveNotification: actions.archiveNotification,
    archiveAllRead: actions.archiveAllRead,
    reconnect: actions.reconnect,
    clearState: actions.clearState,
    closePaymentModal: actions.closePaymentModal,
  };
};
