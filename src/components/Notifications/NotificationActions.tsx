import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import {
  getNotificationActionUrl,
  GroupedNotification,
} from "@utils/notificationUtils";

interface NotificationActionsProps {
  notification: GroupedNotification;
  isTransient: boolean;
  hasErrors: boolean;
  errorCount: number;
  isExpanded: boolean;
  onToggleErrors: () => void;
  onMarkAsRead: (nuids: string[], isTransient: boolean) => void;
  onDelete: (nuids: string[]) => void;
}

const NotificationActions: React.FC<NotificationActionsProps> = ({
  notification,
  isTransient,
  hasErrors,
  errorCount,
  isExpanded,
  onToggleErrors,
  onMarkAsRead,
  onDelete,
}) => {
  return (
    <div className="notification-actions">
      {/* Show View Errors button for notifications with errors */}
      {hasErrors && (
        <Button
          className="action-button primary"
          label={isExpanded ? "Hide Errors" : `View Errors (${errorCount})`}
          onClick={onToggleErrors}
          icon={
            <i
              className={`bx ${
                isExpanded ? "bx-chevron-up" : "bx-chevron-down"
              }`}
            ></i>
          }
        />
      )}

      {/* Show View Details for non-transient notifications with actionUrl */}
      {!isTransient && getNotificationActionUrl(notification) && (
        <Link
          href={getNotificationActionUrl(notification)!}
          className="action-button primary"
        >
          <Icon name="bx-glasses" /> View Details
        </Link>
      )}

      {/* Only show Mark as Read for non-transient unread notifications */}
      {!isTransient && !notification.isRead && (
        <Button
          className="action-button secondary"
          label="Mark as Read"
          onClick={() => onMarkAsRead(notification.allNuids, isTransient)}
          icon={<Icon name="bx-check" />}
        />
      )}

      {/* Show Delete for read notifications */}
      {!isTransient && notification.isRead && (
        <Button
          className="btn btn-outline"
          label="Delete"
          onClick={() => onDelete(notification.allNuids)}
          icon={<Icon name="bx-trash" className="danger" />}
        />
      )}
    </div>
  );
};

export default NotificationActions;
