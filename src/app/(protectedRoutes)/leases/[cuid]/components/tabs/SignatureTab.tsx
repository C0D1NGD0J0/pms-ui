import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { SIGNING_METHOD_OPTIONS } from "@utils/constants";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { FormField, FormLabel, Select } from "@components/FormElements";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  isLimitedEdit?: boolean;
}

export const SignatureTab = ({
  leaseForm,
  handleOnChange,
  isLimitedEdit = false,
}: Props) => {
  return (
    <>
      {/* Info Banner */}
      <div className="info-banner">
        <p>
          <strong>About Signature Methods:</strong>
        </p>
        <ul>
          <li>
            <strong>Electronic Signature:</strong> Send lease via email for
            online signing (recommended)
          </li>
          <li>
            <strong>Manual Signature:</strong> Print and physically sign the
            lease document
          </li>
          <li>
            <strong>Decide Later:</strong> Choose the signing method after lease
            creation
          </li>
        </ul>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors.signingMethod as string) || "",
            touched: leaseForm.isTouched("signingMethod"),
          }}
        >
          <FormLabel htmlFor="signingMethod" label="Signing Method" required />
          <Select
            id="signingMethod"
            name="signingMethod"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "signingMethod")
            }
            options={SIGNING_METHOD_OPTIONS}
            placeholder="Select how this lease will be signed"
            value={leaseForm.values.signingMethod || ""}
            disabled={isLimitedEdit}
          />
        </FormField>
      </div>
    </>
  );
};
