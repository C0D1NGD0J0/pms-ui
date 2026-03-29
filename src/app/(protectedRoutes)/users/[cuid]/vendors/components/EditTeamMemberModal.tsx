"use client";

import React, { useEffect, useState } from "react";
import { Button, Modal } from "@components/FormElements";

interface EditTeamMemberData {
  uid: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

interface EditTeamMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
  }) => void;
  member: EditTeamMemberData | null;
  isLoading?: boolean;
}

export const EditTeamMemberModal: React.FC<EditTeamMemberModalProps> = ({
  isOpen,
  onClose,
  onSave,
  member,
  isLoading = false,
}) => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (member) {
      setFirstName(member.firstName || "");
      setLastName(member.lastName || "");
      setPhoneNumber(member.phoneNumber || "");
      setErrors({});
    }
  }, [member]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!firstName.trim()) newErrors.firstName = "First name is required";
    if (!lastName.trim()) newErrors.lastName = "Last name is required";
    if (phoneNumber && phoneNumber.trim().length < 7) {
      newErrors.phoneNumber = "Phone number must be at least 7 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const update: { firstName?: string; lastName?: string; phoneNumber?: string } = {};
    if (firstName.trim() !== member?.firstName) update.firstName = firstName.trim();
    if (lastName.trim() !== member?.lastName) update.lastName = lastName.trim();
    if (phoneNumber.trim() !== (member?.phoneNumber || "")) {
      update.phoneNumber = phoneNumber.trim() || undefined;
    }
    if (Object.keys(update).length === 0) {
      handleClose();
      return;
    }
    if (Object.keys(update).length === 0) {
      handleClose();
      return;
    }
    onSave(update);
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title="Edit Team Member" onClose={handleClose} />
      <Modal.Content>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="edit-firstName">First Name</label>
            <input
              id="edit-firstName"
              type="text"
              className={`form-control${errors.firstName ? " is-invalid" : ""}`}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={isLoading}
              placeholder="First name"
            />
            {errors.firstName && (
              <small className="form-error">{errors.firstName}</small>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="edit-lastName">Last Name</label>
            <input
              id="edit-lastName"
              type="text"
              className={`form-control${errors.lastName ? " is-invalid" : ""}`}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={isLoading}
              placeholder="Last name"
            />
            {errors.lastName && (
              <small className="form-error">{errors.lastName}</small>
            )}
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="edit-phoneNumber">Phone Number</label>
          <input
            id="edit-phoneNumber"
            type="tel"
            className={`form-control${errors.phoneNumber ? " is-invalid" : ""}`}
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            disabled={isLoading}
            placeholder="Phone number (optional)"
          />
          {errors.phoneNumber && (
            <small className="form-error">{errors.phoneNumber}</small>
          )}
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label="Cancel"
          className="btn-default"
          onClick={handleClose}
          icon={<i className="bx bx-x"></i>}
          disabled={isLoading}
        />
        <Button
          type="button"
          className="btn-primary"
          label={isLoading ? "Saving..." : "Save Changes"}
          icon={
            <i
              className={isLoading ? "bx bx-loader-alt bx-spin" : "bx bx-check"}
            ></i>
          }
          onClick={handleSubmit}
          disabled={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
};

EditTeamMemberModal.displayName = "EditTeamMemberModal";
