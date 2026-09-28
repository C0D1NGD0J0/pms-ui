import Image from "next/image";
import { UseFormReturnType } from "@mantine/form";
import React, { useEffect, useState } from "react";
import { FileInput } from "@components/FormElements";
import { FormSection } from "@components/FormLayout/formSection";
import {
  PersonalInfoFormValues,
  ProfileFormValues,
} from "@validations/profile.validations";

interface ProfilePhotoTabProps {
  profileForm: UseFormReturnType<ProfileFormValues>;
  handleProfilePhotoChange: (file: File | null) => void;
  handleNestedChange: (section: string, field: string, value: any) => void;
}

export const ProfilePhotoTab: React.FC<ProfilePhotoTabProps> = ({
  profileForm,
  handleProfilePhotoChange,
  handleNestedChange,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const personalInfo = profileForm.values
    .personalInfo as PersonalInfoFormValues;
  const avatarUrl = personalInfo?.avatar?.url;
  const cleanAvatarUrl = avatarUrl ? decodeURIComponent(avatarUrl.trim()) : "";

  const handlePhotoChangeWithPreview = (file: File | null) => {
    if (file) {
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize || !file.type.startsWith("image/")) {
        setImageError(true);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      setImageError(false);
      handleNestedChange("personalInfo", "avatar", {
        ...personalInfo.avatar,
        url: previewUrl,
      });
      handleProfilePhotoChange(file);
    } else {
      setImagePreview(null);
      setImageError(false);
      handleNestedChange("personalInfo", "avatar", {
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
              width: "120px",
              height: "120px",
              borderRadius: "50%",
              overflow: "hidden",
              border: "2px solid #e0e0e0",
              flexShrink: 0,
            }}
          >
            <Image
              src={displayImageSrc}
              alt="Profile"
              width={120}
              height={120}
              style={{ objectFit: "cover", width: "100%", height: "100%" }}
              onError={() => setImageError(true)}
              onLoad={() => setImageError(false)}
              unoptimized={displayImageSrc.includes("X-Amz-")}
            />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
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
