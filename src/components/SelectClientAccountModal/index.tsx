import React from "react";
import { FormRadio, Button, Modal } from "@components/FormElements";

interface SelectClientAccountModalProps {
  isOpen: boolean;
  userAccounts: Array<{ cuid: string; clientDisplayName: string }>;
  selectedClient: string;
  onSelect: (cuid: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export const SelectClientAccountModal: React.FC<
  SelectClientAccountModalProps
> = ({
  isOpen,
  userAccounts,
  selectedClient,
  onSelect,
  onCancel,
  onConfirm,
  isSubmitting = false,
}) => {
  const handleCancel = () => {
    if (isSubmitting) return;
    onCancel();
  };

  const handleRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSelect(e.target.value);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleCancel} size="medium">
      <Modal.Header
        title="Please select the account you wish to access:"
        onClose={handleCancel}
      />

      <Modal.Content>
        <div className="account-selection">
          <div className="account-list space-y-3">
            {userAccounts.map((account) => (
              <FormRadio
                key={account.cuid}
                id={`account-${account.cuid}`}
                name="clientAccount"
                value={account.cuid}
                checked={selectedClient === account.cuid}
                onChange={handleRadioChange}
                label={account.clientDisplayName}
                className="account-radio-option"
              />
            ))}
          </div>
        </div>
      </Modal.Content>

      <Modal.Footer>
        <Button
          label="Cancel"
          onClick={handleCancel}
          className="btn-default mr-2"
          disabled={isSubmitting}
        />
        <Button
          label="Select Client"
          onClick={onConfirm}
          className="btn-primary"
          disabled={!selectedClient}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
