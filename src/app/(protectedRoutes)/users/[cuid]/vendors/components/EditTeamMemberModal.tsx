"use client";

import { useForm } from "@mantine/form";
import React, { ChangeEvent, useEffect } from "react";
import { zod4Resolver } from "mantine-form-zod-resolver";
import {
  EditTeamMemberFormValues,
  editTeamMemberSchema,
} from "@validations/vendor.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Modal,
  Form,
} from "@components/FormElements";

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
  const form = useForm<EditTeamMemberFormValues>({
    validate: zod4Resolver(editTeamMemberSchema),
    initialValues: {
      firstName: "",
      lastName: "",
      phoneNumber: "",
    },
    validateInputOnBlur: true,
  });

  useEffect(() => {
    if (member) {
      form.setValues({
        firstName: member.firstName || "",
        lastName: member.lastName || "",
        phoneNumber: member.phoneNumber || "",
      });
      form.resetTouched();
      form.clearErrors();
    }
  }, [member]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = form.validate();
    if (validation.hasErrors) return;

    const values = form.values;
    const update: {
      firstName?: string;
      lastName?: string;
      phoneNumber?: string;
    } = {};

    if (values.firstName.trim() !== member?.firstName)
      update.firstName = values.firstName.trim();
    if (values.lastName.trim() !== member?.lastName)
      update.lastName = values.lastName.trim();
    if (values.phoneNumber?.trim() !== (member?.phoneNumber || ""))
      update.phoneNumber = values.phoneNumber?.trim() || undefined;

    if (Object.keys(update).length === 0) {
      handleClose();
      return;
    }

    onSave(update);
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium" destroyOnHidden>
      <Modal.Header title="Edit Team Member" onClose={handleClose} />
      <Modal.Content className="resource-form">
        <Form
          id="edit-team-member-form"
          disabled={form.submitting}
          onSubmit={handleSubmit}
        >
          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors.firstName as string) ?? "",
                touched: form.isTouched("firstName"),
              }}
            >
              <FormLabel htmlFor="edit-firstName" label="First Name" required />
              <FormInput
                id="edit-firstName"
                name="edit-firstName"
                type="text"
                value={form.values.firstName}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("firstName", e.target.value)
                }
                onBlur={() => form.validateField("firstName")}
                placeholder="First name"
                disabled={isLoading}
                hasError={
                  !!form.errors.firstName && form.isTouched("firstName")
                }
              />
            </FormField>

            <FormField
              error={{
                msg: (form.errors.lastName as string) ?? "",
                touched: form.isTouched("lastName"),
              }}
            >
              <FormLabel htmlFor="edit-lastName" label="Last Name" required />
              <FormInput
                id="edit-lastName"
                name="edit-lastName"
                type="text"
                value={form.values.lastName}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("lastName", e.target.value)
                }
                onBlur={() => form.validateField("lastName")}
                placeholder="Last name"
                disabled={isLoading}
                hasError={!!form.errors.lastName && form.isTouched("lastName")}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors.phoneNumber as string) ?? "",
                touched: form.isTouched("phoneNumber"),
              }}
            >
              <FormLabel htmlFor="edit-phoneNumber" label="Phone Number" />
              <FormInput
                id="edit-phoneNumber"
                name="edit-phoneNumber"
                type="tel"
                value={form.values.phoneNumber ?? ""}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("phoneNumber", e.target.value)
                }
                onBlur={() => form.validateField("phoneNumber")}
                placeholder="Phone number (optional)"
                disabled={isLoading}
                hasError={
                  !!form.errors.phoneNumber && form.isTouched("phoneNumber")
                }
              />
            </FormField>
          </div>
        </Form>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label="Cancel"
          className="btn btn-default"
          onClick={handleClose}
          disabled={isLoading}
        />
        <Button
          type="submit"
          form="edit-team-member-form"
          className="btn btn-primary"
          label={isLoading ? "Saving..." : "Save Changes"}
          icon={
            <i
              className={isLoading ? "bx bx-loader-alt bx-spin" : "bx bx-check"}
            />
          }
          loading={isLoading}
          disabled={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
};

EditTeamMemberModal.displayName = "EditTeamMemberModal";
