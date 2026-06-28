import React from "react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("leases");

  return (
    <>
      {/* Info Banner */}
      <div className="info-banner">
        <p>
          <strong>{t("signature.aboutMethods")}</strong>
        </p>
        <ul>
          <li>{t("signature.electronic")}</li>
          <li>{t("signature.manual")}</li>
          <li>{t("signature.decideLater")}</li>
        </ul>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors.signingMethod as string) || "",
            touched: leaseForm.isTouched("signingMethod"),
          }}
        >
          <FormLabel
            htmlFor="signingMethod"
            label={t("form.signingMethod")}
            required
          />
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
