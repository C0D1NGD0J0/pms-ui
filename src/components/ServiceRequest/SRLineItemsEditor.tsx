import { Icon } from "@components/Icon";
import type { LineItemFormValue } from "@validations/maintenanceRequest.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
} from "@components/FormElements";

interface SRLineItemsEditorProps {
  lineItems: LineItemFormValue[];
  onAdd: () => void;
  onRemove: (idx: number) => void;
  onUpdate: (idx: number, field: string, value: string) => void;
  disabled?: boolean;
  /** Set false when the parent renders its own section header/toggle */
  showHeader?: boolean;
  label?: string;
  idPrefix?: string;
}

export function SRLineItemsEditor({
  lineItems,
  onAdd,
  onRemove,
  onUpdate,
  disabled = false,
  showHeader = true,
  label = "Line Items (optional)",
  idPrefix = "li",
}: SRLineItemsEditorProps) {
  return (
    <FormField>
      {showHeader && (
        <div className="mr-line-items-header">
          <FormLabel htmlFor={`${idPrefix}-lines`} label={label} />
          <Icon
            name="bx-plus"
            size="2rem"
            onClick={onAdd}
            className="btn-sm primary"
          />
        </div>
      )}
      {lineItems.map((item, idx) => (
        <div key={idx} className="mr-line-item-row">
          <FormInput
            id={`${idPrefix}-line-desc-${idx}`}
            name={`lineItems.${idx}.description`}
            type="text"
            value={item.description}
            onChange={(e) => onUpdate(idx, "description", e.target.value)}
            placeholder="e.g. Faucet cartridge"
            disabled={disabled}
          />
          <FormInput
            id={`${idPrefix}-line-qty-${idx}`}
            name={`lineItems.${idx}.quantity`}
            type="text"
            value={String(item.quantity)}
            onChange={(e) => onUpdate(idx, "quantity", e.target.value)}
            placeholder="1"
            disabled={disabled}
          />
          <FormInput
            id={`${idPrefix}-line-price-${idx}`}
            name={`lineItems.${idx}.unitPrice`}
            type="text"
            value={item.unitPrice}
            onChange={(e) => onUpdate(idx, "unitPrice", e.target.value)}
            placeholder="0.00"
            disabled={disabled}
          />
          <Icon
            name="bx-x"
            size="2rem"
            className="btn-sm danger"
            onClick={() => onRemove(idx)}
          />
        </div>
      ))}
      {!showHeader && (
        <Button
          variant="plain"
          type="button"
          className="wo-line-item-add"
          onClick={onAdd}
          disabled={disabled}
        >
          <Icon name="bx-plus" />
          Add item
        </Button>
      )}
    </FormField>
  );
}
