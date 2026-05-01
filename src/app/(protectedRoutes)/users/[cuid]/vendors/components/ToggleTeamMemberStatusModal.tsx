"use client";

import React from "react";
import { Button, Modal } from "@components/FormElements";

interface ToggleTeamMemberStatusModalProps {
  isOpen: boolean;
  memberName: string;
  isActive: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export const ToggleTeamMemberStatusModal: React.FC<
  ToggleTeamMemberStatusModalProps
> = ({
  isOpen,
  memberName,
  isActive,
  onClose,
  onConfirm,
  isSubmitting = false,
}) => {
  const action = isActive ? "Deactivate" : "Activate";

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small">
      <Modal.Header title={`${action} Team Member`} onClose={onClose} />
      <Modal.Content>
        <div className="modal-body">
          <p className="modal-body-text">
            Are you sure you want to {action.toLowerCase()}{" "}
            <strong>{memberName}</strong>?
          </p>
          {isActive ? (
            <ul className="modal-body-list">
              <li>They will no longer be able to log in to this account</li>
              <li>Their data will be preserved for records</li>
              <li>You can reactivate them later if needed</li>
            </ul>
          ) : (
            <ul className="modal-body-list">
              <li>They will regain access to this account</li>
              <li>Their previous data and permissions will be restored</li>
            </ul>
          )}
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-default"
          onClick={onClose}
          disabled={isSubmitting}
        />
        <Button
          label={
            isSubmitting ? `${action.slice(0, -1)}ing...` : `${action} Member`
          }
          className={isActive ? "btn btn-danger" : "btn btn-success"}
          onClick={onConfirm}
          loading={isSubmitting}
          disabled={isSubmitting}
          icon={
            <i className={`bx ${isActive ? "bx-user-x" : "bx-user-check"}`} />
          }
        />
      </Modal.Footer>
    </Modal>
  );
};
