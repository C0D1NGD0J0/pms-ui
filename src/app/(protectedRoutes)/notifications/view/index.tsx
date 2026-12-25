import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";
import DaySeparator from "@components/DaySeparator";
import { NotificationItem } from "@components/Notifications";
import { GroupedNotification } from "@utils/notificationUtils";

interface FilterOption {
  value: string;
  label: string;
  labelKey?: string;
}

export interface NotificationsViewProps {
  activeFilter: string;
  filterOptions: FilterOption[];
  unreadCount: number;
  readCount: number;
  groupedNotifications: [string, GroupedNotification[]][];
  hasMore: boolean;
  loadMore: () => void;
  setActiveFilter: (filter: string) => void;
  handleMarkAsRead: (nuids: string[], isTransient?: boolean) => Promise<void>;
  handleReconnect: () => void;
  handleMarkAllAsRead: () => Promise<void>;
  handleArchiveNotification: (nuids: string[]) => Promise<void>;
  handleArchiveAllRead: () => Promise<void>;
}

export function NotificationsView({
  activeFilter,
  filterOptions,
  unreadCount,
  readCount,
  groupedNotifications,
  hasMore,
  loadMore,
  setActiveFilter,
  handleMarkAsRead,
  handleReconnect,
  handleMarkAllAsRead,
  handleArchiveNotification,
  handleArchiveAllRead,
}: NotificationsViewProps) {
  const t = useTranslations();
  return (
    <div className="page notifications">
      <div className="page-header">
        <div className="page-header__title">
          <h2>
            Notifications{" "}
            {unreadCount > 0 && (
              <span className="notification-counter">{unreadCount}</span>
            )}
          </h2>
          <small>Stay updated with important alerts and information</small>
        </div>
      </div>

      <div className="notification-header-actions">
        <div className="notification-filter">
          {filterOptions.map((option) => (
            <Button
              variant="plain"
              key={option.value}
              type="button"
              className={`filter-chip ${
                activeFilter === option.value ? "active" : ""
              }`}
              onClick={() => setActiveFilter(option.value)}
            >
              {option.labelKey
                ? t(option.labelKey)
                : option.label || option.value}
            </Button>
          ))}
        </div>

        <div className="bulk-actions">
          <Button
            type="button"
            className="btn-outline"
            label="Mark All as Read"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
            icon={<Icon name="bx-check-double" className="success" />}
          />
          <Button
            type="button"
            className="btn-outline"
            label="Archive All Read"
            onClick={handleArchiveAllRead}
            disabled={readCount === 0}
            icon={<Icon name="bx-archive-in" />}
          />
        </div>
      </div>

      {groupedNotifications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Icon name="bx-bell-off" />
          </div>
          <div className="empty-state-text">No notifications to display</div>
          <Button
            className="btn-outline"
            label="Refresh"
            onClick={handleReconnect}
            icon={<Icon name="bx-refresh" />}
          />
        </div>
      ) : (
        <>
          {groupedNotifications.map(([dateKey, dayNotifications]) => (
            <React.Fragment key={dateKey}>
              <DaySeparator date={dateKey} />

              <div className="notifications-container">
                {dayNotifications.map((notification) => (
                  <NotificationItem
                    key={notification.nuid}
                    notification={notification}
                    onMarkAsRead={handleMarkAsRead}
                    onArchive={handleArchiveNotification}
                  />
                ))}
              </div>
            </React.Fragment>
          ))}

          {hasMore && (
            <div className="notifications-load-more">
              <Button
                className="btn-outline"
                label="Load More"
                onClick={loadMore}
                icon={<Icon name="bx-chevron-down" />}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
