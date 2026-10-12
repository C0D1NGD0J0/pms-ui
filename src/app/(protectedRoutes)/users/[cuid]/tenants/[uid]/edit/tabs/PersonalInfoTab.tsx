import Image from "next/image";
import { UseFormReturnType } from "@mantine/form";
import React, { useEffect, useState } from "react";
import { FormSection } from "@components/FormLayout";
import { PanelsWrapper, Panel } from "@components/Panel";
import { TenantFormValues } from "@validations/tenant.validations";
import {
  DatePicker,
  FileInput,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
} from "@components/FormElements";

interface PersonalInfoTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  emailNotice?: React.ReactNode;
  hideHeader?: boolean;
}

export const PersonalInfoTab: React.FC<PersonalInfoTabProps> = ({
  tenantForm,
  emailNotice,
  hideHeader = false,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const avatar = tenantForm.values.personalInfo.avatar;
  const cleanAvatarUrl = avatar?.url
    ? decodeURIComponent(avatar.url.trim())
    : "";

  const displayImageSrc =
    imagePreview ||
    (imageError || !cleanAvatarUrl
      ? "/assets/imgs/avatar.png"
      : cleanAvatarUrl);

  const handlePhotoChange = (file: File | null) => {
    if (file) {
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize || !file.type.startsWith("image/")) {
        setImageError(true);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      setImageError(false);
      tenantForm.setFieldValue("personalInfo.avatar", {
        ...avatar,
        url: previewUrl,
        filename: file.name,
        file,
      });
    } else {
      setImagePreview(null);
      setImageError(false);
      tenantForm.setFieldValue("personalInfo.avatar", {
        url: "",
        filename: "",
        key: "",
      });
    }
  };

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const photoSection = (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "2rem",
        padding: "1rem 0",
      }}
    >
      <div
        style={{
          width: "100px",
          height: "100px",
          borderRadius: "50%",
          overflow: "hidden",
          border: "2px solid #e0e0e0",
          flexShrink: 0,
        }}
      >
        <Image
          src={displayImageSrc}
          alt="Profile"
          width={100}
          height={100}
          style={{ objectFit: "cover", width: "100%", height: "100%" }}
          onError={() => setImageError(true)}
          onLoad={() => setImageError(false)}
        />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <FileInput
          accept="image/*"
          onChange={(file) =>
            handlePhotoChange(Array.isArray(file) ? null : file)
          }
          instructionText={
            imageError
              ? "Invalid file. Please select a valid image under 5MB"
              : "JPG, PNG or WEBP (max 5MB). Recommended size: 400x400px"
          }
        />
      </div>
    </div>
  );

  const fields = (
    <>
      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="firstName" label="First Name" required />
          <FormInput
            id="firstName"
            type="text"
            name="personalInfo.firstName"
            placeholder="Enter first name"
            {...tenantForm.getInputProps("personalInfo.firstName")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="lastName" label="Last Name" required />
          <FormInput
            id="lastName"
            type="text"
            name="personalInfo.lastName"
            placeholder="Enter last name"
            {...tenantForm.getInputProps("personalInfo.lastName")}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="email" label="Email" required />
          <FormInput
            id="email"
            type="email"
            name="personalInfo.email"
            placeholder="Enter email"
            {...tenantForm.getInputProps("personalInfo.email")}
          />
          {emailNotice}
        </FormField>

        <FormField>
          <FormLabel htmlFor="phoneNumber" label="Phone Number" />
          <FormInput
            id="phoneNumber"
            type="tel"
            name="personalInfo.phoneNumber"
            placeholder="Enter phone number"
            {...tenantForm.getInputProps("personalInfo.phoneNumber")}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="displayName" label="Display Name" />
          <FormInput
            id="displayName"
            type="text"
            name="personalInfo.displayName"
            placeholder="How you'd like to be addressed"
            {...tenantForm.getInputProps("personalInfo.displayName")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="dob" label="Date of Birth" />
          <DatePicker
            id="dob"
            name="personalInfo.dob"
            value={tenantForm.values.personalInfo.dob || null}
            onChange={(val) =>
              tenantForm.setFieldValue("personalInfo.dob", val ?? "")
            }
            placeholder="Select date of birth"
            hasError={!!tenantForm.errors["personalInfo.dob"]}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="location" label="Location" />
          <FormInput
            id="location"
            type="text"
            name="personalInfo.location"
            placeholder="City, State or Country"
            {...tenantForm.getInputProps("personalInfo.location")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="headline" label="Headline" />
          <FormInput
            id="headline"
            type="text"
            name="personalInfo.headline"
            placeholder="A short description about yourself"
            {...tenantForm.getInputProps("personalInfo.headline")}
          />
        </FormField>
      </div>

      <FormField>
        <FormLabel htmlFor="bio" label="Bio" />
        <TextArea
          id="bio"
          name="personalInfo.bio"
          placeholder="Tell us a bit about yourself"
          value={tenantForm.values.personalInfo.bio ?? ""}
          onChange={(e) =>
            tenantForm.setFieldValue("personalInfo.bio", e.target.value)
          }
          rows={4}
          className={tenantForm.errors["personalInfo.bio"] ? "input-error" : ""}
        />
        {tenantForm.errors["personalInfo.bio"] && (
          <span className="form-error">
            {tenantForm.errors["personalInfo.bio"]}
          </span>
        )}
      </FormField>
    </>
  );

  return (
    <PanelsWrapper>
      <Panel>
        <FormSection
          title="Profile Photo"
          description="Upload or change your profile picture"
        >
          {photoSection}
        </FormSection>
        {hideHeader ? (
          <div className="form-section_content">{fields}</div>
        ) : (
          <FormSection
            title="Personal Information"
            description="Basic contact and identity details"
          >
            {fields}
          </FormSection>
        )}
      </Panel>
    </PanelsWrapper>
  );
};
