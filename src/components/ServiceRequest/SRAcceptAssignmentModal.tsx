import { useState } from "react";
import { Icon } from "@components/Icon";
import type { AcceptAssignmentPayload } from "@interfaces/maintenanceRequest.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Modal,
} from "@components/FormElements";

interface AcceptAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: AcceptAssignmentPayload) => void;
  isSubmitting?: boolean;
}

export function SRAcceptAssignmentModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: AcceptAssignmentModalProps) {
  const [techName, setTechName] = useState("");
  const [techPhone, setTechPhone] = useState("");
  const [techEmail, setTechEmail] = useState("");

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium" destroyOnHidden>
      <Modal.Header title="Accept Assignment" onClose={handleClose} />
      <Modal.Content>
        <p className="mr-modal-info">
          Confirm you are accepting this assignment. Optionally name the
          technician who will perform the work on site.
        </p>
        <fieldset className="mr-fieldset">
          <legend className="mr-fieldset__legend">
            <Icon name="bx-hard-hat" /> Technician (optional)
          </legend>
          <FormField>
            <FormLabel htmlFor="tech-name" label="Full Name" />
            <FormInput
              id="tech-name"
              name="tech-name"
              type="text"
              value={techName}
              onChange={(e) => setTechName(e.target.value)}
              placeholder="e.g. Ray Hollis"
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="tech-phone" label="Phone" />
            <FormInput
              id="tech-phone"
              name="tech-phone"
              type="tel"
              value={techPhone}
              onChange={(e) => setTechPhone(e.target.value)}
              placeholder="e.g. 416-555-0182"
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="tech-email" label="Email" />
            <FormInput
              id="tech-email"
              name="tech-email"
              type="email"
              value={techEmail}
              onChange={(e) => setTechEmail(e.target.value)}
              placeholder="e.g. tech@vendor.com"
            />
          </FormField>
        </fieldset>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isSubmitting}
        />
        <Button
          label="Accept Assignment"
          className="btn btn-primary"
          loading={isSubmitting}
          onClick={() => {
            onSubmit({
              action: "accept",
              technician: techName.trim()
                ? {
                    name: techName.trim(),
                    phone: techPhone.trim() || undefined,
                    email: techEmail.trim() || undefined,
                  }
                : undefined,
            });
            setTechName("");
            setTechPhone("");
            setTechEmail("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}
