import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { LeaseFormValues, CoTenant } from "@interfaces/lease.interface";
import {
  FormField,
  FormLabel,
  FormInput,
  Button,
} from "@components/FormElements";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleCoTenantChange: (
    index: number,
    field: keyof CoTenant,
    value: string
  ) => void;
  addCoTenant: () => void;
  removeCoTenant: (index: number) => void;
  isLimitedEdit?: boolean;
}

export const CoTenantsTab = ({
  leaseForm,
  handleCoTenantChange,
  addCoTenant,
  removeCoTenant,
  isLimitedEdit = false,
}: Props) => {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");
  const coTenants = leaseForm.values.coTenants || [];

  return (
    <>
      <div className="section-header-with-action mb-2">
        <h4 className="mb-0">{t("coTenants.title")}</h4>
        <Button
          className="btn btn-outline btn-sm"
          label={t("coTenants.addCoTenant")}
          icon={<Icon name="bx-plus" />}
          onClick={addCoTenant}
          disabled={isLimitedEdit}
        />
      </div>

      {coTenants.map((coTenant, index) => (
        <div key={index} className="cotenant-card mb-2">
          <div className="cotenant-card__header">
            <h5 className="mb-0">
              {t("coTenants.coTenantLabel")} {index + 1}
            </h5>
            {coTenants.length > 0 && (
              <Button
                className="btn btn-outline btn-sm"
                label={tc("remove")}
                icon={<Icon name="bx-trash" />}
                onClick={() => removeCoTenant(index)}
                disabled={isLimitedEdit}
              />
            )}
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg:
                  (leaseForm.errors[`coTenants.${index}.name`] as string) || "",
                touched: leaseForm.isTouched(`coTenants.${index}.name`),
              }}
            >
              <FormLabel
                htmlFor={`coTenant-name-${index}`}
                label={t("coTenants.name")}
                required
              />
              <FormInput
                id={`coTenant-name-${index}`}
                name={`coTenants.${index}.name`}
                type="text"
                onChange={(e) =>
                  handleCoTenantChange(index, "name", e.target.value)
                }
                placeholder="Enter co-tenant name"
                value={coTenant.name}
                hasError={!!leaseForm.errors[`coTenants.${index}.name`]}
                disabled={isLimitedEdit}
              />
            </FormField>
            <FormField
              error={{
                msg:
                  (leaseForm.errors[`coTenants.${index}.email`] as string) ||
                  "",
                touched: leaseForm.isTouched(`coTenants.${index}.email`),
              }}
            >
              <FormLabel
                htmlFor={`coTenant-email-${index}`}
                label={t("coTenants.email")}
                required
              />
              <FormInput
                id={`coTenant-email-${index}`}
                name={`coTenants.${index}.email`}
                type="email"
                onChange={(e) =>
                  handleCoTenantChange(index, "email", e.target.value)
                }
                placeholder="Enter co-tenant email"
                value={coTenant.email}
                hasError={!!leaseForm.errors[`coTenants.${index}.email`]}
                disabled={isLimitedEdit}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg:
                  (leaseForm.errors[`coTenants.${index}.phone`] as string) ||
                  "",
                touched: leaseForm.isTouched(`coTenants.${index}.phone`),
              }}
            >
              <FormLabel
                htmlFor={`coTenant-phone-${index}`}
                label={t("coTenants.phone")}
                required
              />
              <FormInput
                id={`coTenant-phone-${index}`}
                name={`coTenants.${index}.phone`}
                type="tel"
                onChange={(e) =>
                  handleCoTenantChange(index, "phone", e.target.value)
                }
                placeholder="Enter co-tenant phone"
                value={coTenant.phone}
                hasError={!!leaseForm.errors[`coTenants.${index}.phone`]}
                disabled={isLimitedEdit}
              />
            </FormField>
            <FormField
              error={{
                msg:
                  (leaseForm.errors[
                    `coTenants.${index}.occupation`
                  ] as string) || "",
                touched: leaseForm.isTouched(`coTenants.${index}.occupation`),
              }}
            >
              <FormLabel
                htmlFor={`coTenant-occupation-${index}`}
                label={t("coTenants.occupation")}
                tooltip="Helps verify co-tenant income and stability during screening"
              />
              <FormInput
                id={`coTenant-occupation-${index}`}
                name={`coTenants.${index}.occupation`}
                type="text"
                onChange={(e) =>
                  handleCoTenantChange(index, "occupation", e.target.value)
                }
                placeholder="Enter occupation (optional)"
                value={coTenant.occupation || ""}
                hasError={!!leaseForm.errors[`coTenants.${index}.occupation`]}
                disabled={isLimitedEdit}
              />
            </FormField>
          </div>
        </div>
      ))}
    </>
  );
};
