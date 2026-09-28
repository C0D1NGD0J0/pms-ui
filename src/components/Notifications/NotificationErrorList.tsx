import React from "react";
import { RowErrorList } from "@components/RowErrorList";

interface NotificationErrorListProps {
  errors: any[];
  errorCount: number;
  isJobError: boolean;
}

const NotificationErrorList: React.FC<NotificationErrorListProps> = ({
  errors,
  errorCount,
  isJobError,
}) => {
  return (
    <RowErrorList
      errors={errors}
      errorCount={errorCount}
      isJobError={isJobError}
      className="notification-errors-list"
    />
  );
};

export default NotificationErrorList;
