import React from "react";
import { Icon } from "@components/Icon";
import { UseFormReturnType } from "@mantine/form";
import { EmptyState } from "@components/EmptyState";
import { FormSection } from "@components/FormLayout";
import { TenantFormValues } from "@validations/tenant.validations";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Button,
} from "@components/FormElements";

interface PetsTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  addPet: () => void;
  removePet: (index: number) => void;
  hideHeader?: boolean;
}

export const PetsTab: React.FC<PetsTabProps> = ({
  tenantForm,
  addPet,
  removePet,
  hideHeader = false,
}) => {
  const pets = tenantForm.values.tenantInfo.pets;

  const addButton = (
    <Button
      type="button"
      className="btn btn-outline"
      label="Add Pet"
      onClick={addPet}
      icon={<Icon name="bx-plus" />}
    />
  );

  if (hideHeader) {
    return (
      <>
        {pets.length === 0 ? (
          <EmptyState
            type="empty"
            title="No Pets"
            description="Add any pets that will be living at the property."
          />
        ) : (
          <PanelsWrapper>
            {pets.map((pet, index) => (
              <Panel key={index}>
                <PanelHeader
                  header={{
                    title: pet.type || `Pet ${index + 1}`,
                  }}
                  customFilters={
                    <Button
                      type="button"
                      className="btn btn-sm btn-danger"
                      label="Remove"
                      onClick={() => removePet(index)}
                    />
                  }
                />
                <PanelContent>
                  <div className="form-fields">
                    <FormField>
                      <FormLabel
                        htmlFor={`petType-${index}`}
                        label="Type"
                        required
                      />
                      <FormInput
                        id={`petType-${index}`}
                        type="text"
                        name={`tenantInfo.pets.${index}.type`}
                        placeholder="Enter pet type (e.g., Dog, Cat)"
                        {...tenantForm.getInputProps(
                          `tenantInfo.pets.${index}.type`
                        )}
                      />
                    </FormField>

                    <FormField>
                      <FormLabel htmlFor={`petBreed-${index}`} label="Breed" />
                      <FormInput
                        id={`petBreed-${index}`}
                        type="text"
                        name={`tenantInfo.pets.${index}.breed`}
                        placeholder="Enter breed"
                        {...tenantForm.getInputProps(
                          `tenantInfo.pets.${index}.breed`
                        )}
                      />
                    </FormField>
                  </div>

                  <FormField>
                    <Checkbox
                      id={`petServiceAnimal-${index}`}
                      name={`tenantInfo.pets.${index}.isServiceAnimal`}
                      checked={!!pets[index]?.isServiceAnimal}
                      onChange={(e) =>
                        tenantForm.setFieldValue(
                          `tenantInfo.pets.${index}.isServiceAnimal`,
                          e.target.checked
                        )
                      }
                      label="Service Animal"
                    />
                  </FormField>
                </PanelContent>
              </Panel>
            ))}
          </PanelsWrapper>
        )}

        <div className="form-actions">{addButton}</div>
      </>
    );
  }

  return (
    <PanelsWrapper>
      <Panel>
        <FormSection title="Pets" description="Pet information">
          {pets.map((_, index) => (
            <div key={index}>
              <div className="form-fields">
                <FormField>
                  <FormLabel
                    htmlFor={`petType-${index}`}
                    label="Type"
                    required
                  />
                  <FormInput
                    id={`petType-${index}`}
                    type="text"
                    name={`tenantInfo.pets.${index}.type`}
                    placeholder="Enter pet type (e.g., Dog, Cat)"
                    {...tenantForm.getInputProps(
                      `tenantInfo.pets.${index}.type`
                    )}
                  />
                </FormField>

                <FormField>
                  <FormLabel htmlFor={`petBreed-${index}`} label="Breed" />
                  <FormInput
                    id={`petBreed-${index}`}
                    type="text"
                    name={`tenantInfo.pets.${index}.breed`}
                    placeholder="Enter breed"
                    {...tenantForm.getInputProps(
                      `tenantInfo.pets.${index}.breed`
                    )}
                  />
                </FormField>

                <FormField>
                  <Checkbox
                    id={`petServiceAnimal-${index}`}
                    name={`tenantInfo.pets.${index}.isServiceAnimal`}
                    checked={!!pets[index]?.isServiceAnimal}
                    onChange={(e) =>
                      tenantForm.setFieldValue(
                        `tenantInfo.pets.${index}.isServiceAnimal`,
                        e.target.checked
                      )
                    }
                    label="Service Animal"
                  />
                </FormField>

                <FormField>
                  <Button
                    type="button"
                    className="btn btn-sm btn-danger"
                    label="Remove"
                    onClick={() => removePet(index)}
                  />
                </FormField>
              </div>
            </div>
          ))}
          {addButton}
        </FormSection>
      </Panel>
    </PanelsWrapper>
  );
};
