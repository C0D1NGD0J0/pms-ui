import React from "react";
import { Icon } from "@components/Icon";
import { UseFormReturnType } from "@mantine/form";
import { EmptyState } from "@components/EmptyState";
import { TenantFormValues } from "@validations/tenant.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
} from "@components/FormElements";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface RentalReferencesTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  addRentalReference: () => void;
  removeRentalReference: (index: number) => void;
}

export const RentalReferencesTab: React.FC<RentalReferencesTabProps> = ({
  tenantForm,
  addRentalReference,
  removeRentalReference,
}) => {
  const references = tenantForm.values.tenantInfo.rentalReferences;

  return (
    <>
      {references.length === 0 ? (
        <EmptyState
          type="empty"
          title="No Rental References"
          description="Add previous landlord references to strengthen your rental application."
        />
      ) : (
        <PanelsWrapper>
          {references.map((ref, index) => (
            <Panel key={index}>
              <PanelHeader
                header={{
                  title: ref.landlordName || `Reference ${index + 1}`,
                }}
                customFilters={
                  <Button
                    type="button"
                    className="btn btn-sm btn-danger"
                    label="Remove"
                    onClick={() => removeRentalReference(index)}
                  />
                }
              />
              <PanelContent>
                <div className="form-fields">
                  <FormField>
                    <FormLabel
                      htmlFor={`landlordName-${index}`}
                      label="Landlord Name"
                      required
                    />
                    <FormInput
                      id={`landlordName-${index}`}
                      type="text"
                      name={`tenantInfo.rentalReferences.${index}.landlordName`}
                      placeholder="Enter landlord name"
                      {...tenantForm.getInputProps(
                        `tenantInfo.rentalReferences.${index}.landlordName`
                      )}
                    />
                  </FormField>

                  <FormField>
                    <FormLabel
                      htmlFor={`landlordEmail-${index}`}
                      label="Landlord Email"
                    />
                    <FormInput
                      id={`landlordEmail-${index}`}
                      type="email"
                      name={`tenantInfo.rentalReferences.${index}.landlordEmail`}
                      placeholder="Enter landlord email"
                      {...tenantForm.getInputProps(
                        `tenantInfo.rentalReferences.${index}.landlordEmail`
                      )}
                    />
                  </FormField>

                  <FormField>
                    <FormLabel
                      htmlFor={`landlordContact-${index}`}
                      label="Landlord Contact"
                    />
                    <FormInput
                      id={`landlordContact-${index}`}
                      type="tel"
                      name={`tenantInfo.rentalReferences.${index}.landlordContact`}
                      placeholder="Enter landlord contact"
                      {...tenantForm.getInputProps(
                        `tenantInfo.rentalReferences.${index}.landlordContact`
                      )}
                    />
                  </FormField>
                </div>

                <div className="form-fields">
                  <FormField>
                    <FormLabel
                      htmlFor={`durationMonths-${index}`}
                      label="Duration (months)"
                      required
                    />
                    <FormInput
                      id={`durationMonths-${index}`}
                      type="number"
                      name={`tenantInfo.rentalReferences.${index}.durationMonths`}
                      placeholder="Enter duration in months"
                      {...tenantForm.getInputProps(
                        `tenantInfo.rentalReferences.${index}.durationMonths`
                      )}
                    />
                  </FormField>

                  <FormField>
                    <FormLabel
                      htmlFor={`reasonForLeaving-${index}`}
                      label="Reason for Leaving"
                    />
                    <FormInput
                      id={`reasonForLeaving-${index}`}
                      type="text"
                      name={`tenantInfo.rentalReferences.${index}.reasonForLeaving`}
                      placeholder="Enter reason for leaving"
                      {...tenantForm.getInputProps(
                        `tenantInfo.rentalReferences.${index}.reasonForLeaving`
                      )}
                    />
                  </FormField>

                  <FormField>
                    <FormLabel
                      htmlFor={`propertyAddress-${index}`}
                      label="Property Address"
                    />
                    <FormInput
                      id={`propertyAddress-${index}`}
                      type="text"
                      name={`tenantInfo.rentalReferences.${index}.propertyAddress`}
                      placeholder="Enter property address"
                      {...tenantForm.getInputProps(
                        `tenantInfo.rentalReferences.${index}.propertyAddress`
                      )}
                    />
                  </FormField>
                </div>
              </PanelContent>
            </Panel>
          ))}
        </PanelsWrapper>
      )}

      <div className="form-actions">
        <Button
          type="button"
          className="btn btn-outline"
          label="Add Reference"
          onClick={addRentalReference}
          icon={<Icon name="bx-plus" />}
        />
      </div>
    </>
  );
};
