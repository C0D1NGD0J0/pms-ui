import React from "react";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { IPhoneVerification } from "@interfaces/sms.interface";
import { FormSection } from "@components/FormLayout/formSection";
import {
  PersonalInfoFormValues,
  ProfileFormValues,
} from "@validations/profile.validations";
import {
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  Button,
} from "@components/FormElements";

interface PersonalInfoTabProps {
  profileForm: UseFormReturnType<ProfileFormValues>;
  handleNestedChange: (section: string, field: string, value: any) => void;
  phoneVerification?: IPhoneVerification;
  onVerifyPhone?: () => void;
  isVerificationSending?: boolean;
  /** Only the signed-in user can change their own login email (verified flow) */
  canEditEmail?: boolean;
  emailNotice?: React.ReactNode;
}

export const PersonalInfoTab: React.FC<PersonalInfoTabProps> = ({
  profileForm,
  handleNestedChange,
  phoneVerification,
  onVerifyPhone,
  isVerificationSending,
  canEditEmail = false,
  emailNotice,
}) => {
  const tEmail = useTranslations("emailChange");
  const t = useTranslations("profile.personalInfo");
  const tp = useTranslations("profile.professionalInfo");
  const tc = useTranslations("common.form");

  const currentPhone =
    (profileForm.values.personalInfo as PersonalInfoFormValues)?.phoneNumber ||
    "";
  const normalizePhone = (p: string) => p.replace(/\D/g, "");
  const isPhoneVerified =
    phoneVerification?.verified &&
    !!phoneVerification.verifiedPhone &&
    normalizePhone(phoneVerification.verifiedPhone) ===
      normalizePhone(currentPhone);
  const handleDateChange = (value: string, field?: string) => {
    if (field === "personalInfo.dob") {
      const dateValue = value ? new Date(value) : null;
      handleNestedChange("personalInfo", "dob", dateValue);
    }
  };

  return (
    <div className="resource-form">
      <FormSection
        title={t("sectionTitle")}
        description={t("sectionDescription")}
      >
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (profileForm.errors["personalInfo.firstName"] as string) || "",
              touched: profileForm.isTouched("personalInfo.firstName"),
            }}
          >
            <FormLabel htmlFor="firstName" label={tc("firstName")} />
            <FormInput
              id="firstName"
              name="personalInfo.firstName"
              type="text"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.firstName || ""
              }
              onChange={(e) =>
                handleNestedChange("personalInfo", "firstName", e.target.value)
              }
              required
              hasError={!!profileForm.errors["personalInfo.firstName"]}
            />
          </FormField>
          <FormField
            error={{
              msg:
                (profileForm.errors["personalInfo.lastName"] as string) || "",
              touched: profileForm.isTouched("personalInfo.lastName"),
            }}
          >
            <FormLabel htmlFor="lastName" label={tc("lastName")} />
            <FormInput
              id="lastName"
              required
              name="personalInfo.lastName"
              type="text"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.lastName || ""
              }
              onChange={(e) =>
                handleNestedChange("personalInfo", "lastName", e.target.value)
              }
              hasError={!!profileForm.errors["personalInfo.lastName"]}
            />
          </FormField>
        </div>
        <div className="form-fields">
          <FormField
            error={{
              msg: (profileForm.errors["personalInfo.email"] as string) || "",
              touched: profileForm.isTouched("personalInfo.email"),
            }}
          >
            <FormLabel htmlFor="email" label={tc("email")} />
            <FormInput
              id="email"
              name="personalInfo.email"
              type="email"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.email || ""
              }
              onChange={(e) =>
                handleNestedChange("personalInfo", "email", e.target.value)
              }
              disabled={!canEditEmail}
              hasError={!!profileForm.errors["personalInfo.email"]}
            />
            {!canEditEmail && (
              <small className="text-muted">{tEmail("readOnlyHint")}</small>
            )}
            {emailNotice}
          </FormField>
        </div>
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (profileForm.errors["personalInfo.displayName"] as string) ||
                "",
              touched: profileForm.isTouched("personalInfo.displayName"),
            }}
          >
            <FormLabel htmlFor="displayName" label={t("displayName")} />
            <FormInput
              id="displayName"
              required
              name="personalInfo.displayName"
              type="text"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.displayName || ""
              }
              onChange={(e) =>
                handleNestedChange(
                  "personalInfo",
                  "displayName",
                  e.target.value
                )
              }
              hasError={!!profileForm.errors["personalInfo.displayName"]}
            />
          </FormField>
          <FormField
            error={{
              msg:
                (profileForm.errors["personalInfo.phoneNumber"] as string) ||
                "",
              touched: profileForm.isTouched("personalInfo.phoneNumber"),
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
            >
              <FormLabel htmlFor="phoneNumber" label={t("phoneNumber")} />
              {currentPhone &&
                (isPhoneVerified ? (
                  <StatusBadge status="success" size="small">
                    {t("verified")}
                  </StatusBadge>
                ) : (
                  <StatusBadge status="warning" size="small">
                    {t("unverified")}
                  </StatusBadge>
                ))}
            </div>
            <div
              style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}
            >
              <div style={{ flex: 1 }}>
                <FormInput
                  id="phoneNumber"
                  name="personalInfo.phoneNumber"
                  type="tel"
                  placeholder={t("phonePlaceholder")}
                  value={currentPhone}
                  onChange={(e) =>
                    handleNestedChange(
                      "personalInfo",
                      "phoneNumber",
                      e.target.value
                    )
                  }
                  hasError={!!profileForm.errors["personalInfo.phoneNumber"]}
                />
              </div>
              {currentPhone && !isPhoneVerified && onVerifyPhone && (
                <Button
                  label={isVerificationSending ? t("sending") : t("verify")}
                  className="btn-primary btn-sm"
                  onClick={onVerifyPhone}
                  disabled={isVerificationSending || !currentPhone}
                />
              )}
            </div>
          </FormField>
        </div>
        <div className="form-fields">
          <FormField
            error={{
              msg: (profileForm.errors["personalInfo.dob"] as string) || "",
              touched: profileForm.isTouched("personalInfo.dob"),
            }}
          >
            <FormLabel htmlFor="dob" label={t("dob")} />
            <DatePicker
              id="dob"
              name="personalInfo.dob"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)?.dob
                  ? (profileForm.values.personalInfo as PersonalInfoFormValues)
                      .dob!.toISOString()
                      .split("T")[0]
                  : ""
              }
              onChange={handleDateChange}
              placeholder={t("dobPlaceholder")}
              hasError={!!profileForm.errors["personalInfo.dob"]}
              maxDate={new Date().toISOString().split("T")[0]}
            />
          </FormField>
          <FormField
            error={{
              msg:
                (profileForm.errors["personalInfo.location"] as string) || "",
              touched: profileForm.isTouched("personalInfo.location"),
            }}
          >
            <FormLabel htmlFor="location" label={t("location")} />
            <FormInput
              id="location"
              required
              name="personalInfo.location"
              type="text"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.location || ""
              }
              onChange={(e) =>
                handleNestedChange("personalInfo", "location", e.target.value)
              }
              hasError={!!profileForm.errors["personalInfo.location"]}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title={tp("sectionTitle")}
        description={tp("sectionDescription")}
      >
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (profileForm.errors["personalInfo.headline"] as string) || "",
              touched: profileForm.isTouched("personalInfo.headline"),
            }}
          >
            <FormLabel htmlFor="headline" label={tp("headline")} />
            <FormInput
              id="headline"
              name="personalInfo.headline"
              type="text"
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.headline || ""
              }
              onChange={(e) =>
                handleNestedChange("personalInfo", "headline", e.target.value)
              }
              hasError={!!profileForm.errors["personalInfo.headline"]}
            />
          </FormField>
        </div>
        <div className="form-fields">
          <FormField
            error={{
              msg: (profileForm.errors["personalInfo.bio"] as string) || "",
              touched: profileForm.isTouched("personalInfo.bio"),
            }}
          >
            <FormLabel htmlFor="bio" label={tp("bio")} />
            <textarea
              id="bio"
              name="personalInfo.bio"
              rows={4}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: "1px solid #ccc",
                borderRadius: "4px",
              }}
              value={
                (profileForm.values.personalInfo as PersonalInfoFormValues)
                  ?.bio || ""
              }
              onChange={(e) =>
                handleNestedChange("personalInfo", "bio", e.target.value)
              }
            />
          </FormField>
        </div>
      </FormSection>
    </div>
  );
};
