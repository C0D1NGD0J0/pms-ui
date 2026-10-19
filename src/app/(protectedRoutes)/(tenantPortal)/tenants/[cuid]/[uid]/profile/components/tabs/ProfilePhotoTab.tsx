"use client";

import Image from "next/image";
import { UseFormReturnType } from "@mantine/form";
import React, { useEffect, useState } from "react";
import { FileInput } from "@components/FormElements";
import { UploadStatusBadge } from "@components/Badge";
import { PendingMediaStatus } from "@store/pendingMedia.store";
import { FormSection } from "@components/FormLayout/formSection";
import { TenantFormValues } from "@validations/tenant.validations";

interface TenantProfilePhotoTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  handleProfilePhotoChange: (file: File | null) => void;
  /** Set while the picked photo is being saved with the profile. */
  uploadStatus?: PendingMediaStatus;
}

export const TenantProfilePhotoTab: React.FC<TenantProfilePhotoTabProps> = ({
  tenantForm,
  handleProfilePhotoChange,
  uploadStatus,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const avatarUrl = tenantForm.values.personalInfo?.avatar?.url;
  const cleanAvatarUrl = avatarUrl ? decodeURIComponent(avatarUrl.trim()) : "";

  const handlePhotoChangeWithPreview = (file: File | null) => {
    if (file) {
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize || !file.type.startsWith("image/")) {
        setImageError(true);
        return;
      }
      // The preview stays local — a blob: url must never reach the saved avatar
      setImagePreview(URL.createObjectURL(file));
      setImageError(false);
      handleProfilePhotoChange(file);
    } else {
      setImagePreview(null);
      setImageError(false);
      tenantForm.setFieldValue("personalInfo.avatar", {
        url: "",
        filename: "",
        key: "",
      });
      handleProfilePhotoChange(null);
    }
  };

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const displayImageSrc =
    imagePreview ||
    (imageError || !cleanAvatarUrl
      ? "/assets/imgs/avatar.png"
      : cleanAvatarUrl);

  return (
    <div className="resource-form">
      <FormSection
        title="Profile Photo"
        description="Upload or change your profile picture"
      >
        <div className="profile-photo-tab">
          <div className="profile-photo-tab__preview">
            <Image
              src={displayImageSrc}
              alt="Profile"
              width={120}
              height={120}
              className="profile-photo-tab__img"
              onError={() => setImageError(true)}
              onLoad={() => setImageError(false)}
            />
          </div>
          {uploadStatus && <UploadStatusBadge status={uploadStatus} />}
          <div className="profile-photo-tab__upload">
            <FileInput
              accept="image/*"
              onChange={(file) => {
                handlePhotoChangeWithPreview(Array.isArray(file) ? null : file);
              }}
              instructionText={
                imageError
                  ? "Invalid file. Please select a valid image under 5MB"
                  : "JPG, PNG or WEBP (max 5MB). Recommended size: 400x400px"
              }
            />
          </div>
        </div>
      </FormSection>
    </div>
  );
};
