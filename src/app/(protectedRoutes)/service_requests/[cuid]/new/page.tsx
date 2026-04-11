"use client";

import { useRouter } from "next/navigation";
import { MediaItem } from "@components/ImageGallery";
import { AccordionItem } from "@components/Accordion";
import { PageHeader } from "@components/PageElements";
import { ImageGallery } from "@components/ImageGallery";
import { withClientAccess } from "@hooks/permissionHOCs";
import { AccordionContainer } from "@components/Accordion";
import React, { useEffect, useState, useMemo } from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  MRAvailabilityWindow,
  MRPriority,
  MRCategory,
} from "@interfaces/maintenanceRequest.interface";
import {
  CustomDropdown,
  DatePicker,
  FileInput,
  FormInput,
  FormLabel,
  FormField,
  TextArea,
  Button,
  Toggle,
} from "@components/FormElements";

import { useMaintenanceForm } from "../hooks";

const CATEGORY_OPTIONS = [
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "hvac", label: "HVAC" },
  { value: "appliance", label: "Appliance" },
  { value: "structural", label: "Structural" },
  { value: "cosmetic", label: "Cosmetic" },
  { value: "pest_control", label: "Pest Control" },
  { value: "landscaping", label: "Landscaping" },
  { value: "general", label: "General" },
  { value: "other", label: "Other" },
];

const PRIORITY_OPTIONS = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const PRIORITY_HINTS: Record<string, string> = {
  urgent: "Safety hazard or complete loss of essential service",
  high: "Significant impact on habitability or daily life",
  medium: "Inconvenient but not an immediate health/safety issue",
  low: "Minor issue, cosmetic, or can be scheduled conveniently",
};

const AVAILABILITY_OPTIONS: { value: MRAvailabilityWindow; label: string }[] =
  [
    { value: "morning", label: "Morning (8am–12pm)" },
    { value: "afternoon", label: "Afternoon (12pm–5pm)" },
    { value: "evening", label: "Evening (5pm–8pm)" },
    { value: "all_day", label: "All Day" },
    { value: "weekdays_only", label: "Weekdays Only" },
    { value: "weekends_only", label: "Weekends Only" },
  ];

const MAX_IMAGES = 8;
const MAX_IMAGE_SIZE_MB = 15;
const MAX_VIDEO_SIZE_MB = 150;

interface NewServiceRequestPageProps {
  params: Promise<{ cuid: string }>;
}

function NewServiceRequestPage({ params }: NewServiceRequestPageProps) {
  const router = useRouter();
  const permissions = useUnifiedPermissions();
  const { cuid } = React.use(params);
  const { form, handleSubmit, isSubmitting, propertyOptions, unitOptions, isLoadingProperties } =
    useMaintenanceForm(cuid);

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  // Redirect vendors to list
  useEffect(() => {
    if (permissions.isVendor) {
      router.replace(`/service_requests/${cuid}`);
    }
  }, [cuid, permissions.isVendor, router]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      imageFiles.forEach((f) => URL.revokeObjectURL(URL.createObjectURL(f)));
      if (videoFile) URL.revokeObjectURL(URL.createObjectURL(videoFile));
    };
     
  }, []);

  const previewItems = useMemo<MediaItem[]>(() => {
    const images = imageFiles.map((f) => ({
      url: URL.createObjectURL(f),
      type: "image" as const,
      filename: f.name,
    }));
    const video = videoFile
      ? [
          {
            url: URL.createObjectURL(videoFile),
            type: "video" as const,
            filename: videoFile.name,
          },
        ]
      : [];
    return [...images, ...video];
  }, [imageFiles, videoFile]);

  const handleImagesChange = (files: File | File[] | null) => {
    setImageError(null);
    setImageFiles(Array.isArray(files) ? files : files ? [files] : []);
  };

  const handleVideoChange = (file: File | File[] | null) => {
    setVideoError(null);
    setVideoFile(file instanceof File ? file : null);
  };

  const toggleAvailability = (window: MRAvailabilityWindow) => {
    const current = form.values.availability;
    const next = current.includes(window)
      ? current.filter((w) => w !== window)
      : [...current, window];
    form.setFieldValue("availability", next);
  };

  // ── Section completion ─────────────────────────────────────────────────────

  const locationComplete = form.values.propertyId !== "";
  const detailsComplete =
    form.values.title.length >= 3 &&
    form.values.description.length >= 10 &&
    !!form.values.category;
  const schedulingComplete =
    form.values.preferredDate !== "" && form.values.availability.length > 0;
  const attachmentsComplete = imageFiles.length > 0 || videoFile !== null;

  // ── Section content ────────────────────────────────────────────────────────

  const locationSection = (
    <div className="accordion-content-inner">
      <div className="sr-form-row">
        <div className="sr-field">
          <FormLabel htmlFor="propertyId" label="Property" required />
          <CustomDropdown
            id="propertyId"
            options={propertyOptions}
            value={form.values.propertyId}
            disabled={isLoadingProperties}
            onChange={(val) => {
              form.setFieldValue("propertyId", val);
              form.setFieldValue("unitId", "");
            }}
            placeholder="Select a property"
            errorMsg={form.errors.propertyId}
          />
        </div>
        <div className="sr-field">
          <FormLabel htmlFor="unitId" label="Unit" />
          <CustomDropdown
            id="unitId"
            options={unitOptions}
            value={form.values.unitId ?? ""}
            onChange={(val) => form.setFieldValue("unitId", val)}
            placeholder={
              form.values.propertyId ? "Select a unit" : "Select property first"
            }
            disabled={!form.values.propertyId || unitOptions.length === 0}
          />
        </div>
      </div>
      <FormField>
        <FormLabel
          htmlFor="locationDescription"
          label="Location / Room (optional)"
        />
        <FormInput
          id="locationDescription"
          name="locationDescription"
          type="text"
          value={form.values.locationDescription ?? ""}
          onChange={(e) =>
            form.setFieldValue("locationDescription", e.target.value)
          }
          placeholder="e.g. Master bathroom, kitchen sink"
          hasError={!!form.errors.locationDescription}
        />
        <small className="form-help-text">
          Describe the specific location within the property
        </small>
      </FormField>
    </div>
  );

  const detailsSection = (
    <div className="accordion-content-inner">
      <FormField>
        <FormLabel htmlFor="title" label="Title" required />
        <FormInput
          id="title"
          name="title"
          type="text"
          value={form.values.title}
          onChange={(e) => form.setFieldValue("title", e.target.value)}
          onBlur={() => form.validateField("title")}
          placeholder="Brief summary of the issue"
          hasError={!!form.errors.title}
        />
        {form.errors.title && (
          <span className="sr-field-error">{form.errors.title}</span>
        )}
      </FormField>

      <FormField>
        <FormLabel htmlFor="description" label="Description" required />
        <TextArea
          id="description"
          name="description"
          value={form.values.description}
          onChange={(e) => form.setFieldValue("description", e.target.value)}
          onBlur={() => form.validateField("description")}
          placeholder="Describe the issue in detail — what happened, when it started, how severe it is"
          className={form.errors.description ? "input-error" : ""}
          rows={5}
        />
        {form.errors.description && (
          <span className="sr-field-error">{form.errors.description}</span>
        )}
      </FormField>

      <div className="sr-form-row">
        <div className="sr-field">
          <FormLabel htmlFor="category" label="Category" required />
          <CustomDropdown
            id="category"
            options={CATEGORY_OPTIONS}
            value={form.values.category ?? ""}
            onChange={(val) => form.setFieldValue("category", val as MRCategory)}
            placeholder="Select category"
            errorMsg={form.errors.category}
          />
        </div>
        <div className="sr-field">
          <FormLabel htmlFor="priority" label="Priority" required />
          <CustomDropdown
            id="priority"
            options={PRIORITY_OPTIONS}
            value={form.values.priority}
            onChange={(val) => form.setFieldValue("priority", val as MRPriority)}
          />
          {form.values.priority && (
            <div className="sr-priority-hint">
              {PRIORITY_OPTIONS.map((opt) => (
                <div key={opt.value} className="sr-priority-hint-item">
                  <strong>{opt.label}</strong>
                  <span>{PRIORITY_HINTS[opt.value]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const schedulingSection = (
    <div className="accordion-content-inner">
      <div className="sr-toggle-row">
        <div>
          <p className="sr-toggle-label">Permission to Enter</p>
          <p className="sr-toggle-desc">
            Allow maintenance staff to enter your unit without you present
          </p>
        </div>
        <div className="toggle-container">
          <Toggle
            id="permissionToEnter"
            name="permissionToEnter"
            initialState={form.values.permissionToEnter}
            onChange={(val) => form.setFieldValue("permissionToEnter", val)}
          />
        </div>
      </div>

      <div className="sr-toggle-row">
        <div>
          <p className="sr-toggle-label">Pets on Premises</p>
          <p className="sr-toggle-desc">
            Let the maintenance team know if there are pets in the unit
          </p>
        </div>
        <div className="toggle-container">
          <Toggle
            id="hasPets"
            name="hasPets"
            initialState={form.values.hasPets}
            onChange={(val) => form.setFieldValue("hasPets", val)}
          />
        </div>
      </div>

      <div className="sr-field">
        <FormLabel htmlFor="preferredDate" label="Preferred Date" required />
        <DatePicker
          id="preferredDate"
          name="preferredDate"
          value={form.values.preferredDate || null}
          onChange={(val) => form.setFieldValue("preferredDate", val)}
          placeholder="Select preferred date"
          hasError={!!form.errors.preferredDate}
          disablePastDates
        />
        {form.errors.preferredDate && (
          <span className="sr-field-error">{form.errors.preferredDate}</span>
        )}
      </div>

      <div className="sr-field">
        <FormLabel
          htmlFor="availability"
          label="Availability Windows"
          required
        />
        <div className="availability-grid">
          {AVAILABILITY_OPTIONS.map((opt) => {
            const isSelected = form.values.availability.includes(opt.value);
            return (
              <label
                key={opt.value}
                className={`availability-chip ${isSelected ? "selected" : ""}`}
                onClick={() => toggleAvailability(opt.value)}
              >
                <input type="checkbox" readOnly checked={isSelected} />
                {isSelected && <i className="bx bx-check"></i>}
                {opt.label}
              </label>
            );
          })}
        </div>
        {form.errors.availability && (
          <span className="sr-field-error">{form.errors.availability}</span>
        )}
      </div>
    </div>
  );

  const attachmentsSection = (
    <div className="sr-media-section">
      <div className="sr-media-block">
        <label>
          Photos
          <span className="sr-media-hint">
            {" "}
            — up to {MAX_IMAGES}, max {MAX_IMAGE_SIZE_MB} MB each
          </span>
        </label>
        <FileInput
          accept="image/jpeg,image/png,image/webp,image/heic"
          fileType="image"
          multiImage
          maxFiles={MAX_IMAGES}
          totalSizeAllowed={MAX_IMAGES * MAX_IMAGE_SIZE_MB}
          instructionText="Add photos to help describe the issue"
          onChange={handleImagesChange}
          onError={setImageError}
        />
        {imageError && <span className="sr-media-error">{imageError}</span>}
      </div>

      <div className="sr-media-block">
        <label>
          Video
          <span className="sr-media-hint">
            {" "}
            — 1 max, up to {MAX_VIDEO_SIZE_MB} MB
          </span>
        </label>
        <FileInput
          accept="video/mp4,video/quicktime,video/webm"
          fileType="video"
          totalSizeAllowed={MAX_VIDEO_SIZE_MB}
          instructionText="Add a short video to show the issue"
          onChange={handleVideoChange}
          onError={setVideoError}
        />
        {videoError && <span className="sr-media-error">{videoError}</span>}
      </div>

      {previewItems.length > 0 && (
        <div className="sr-gallery-preview">
          <ImageGallery mediaItems={previewItems} title="Preview" />
        </div>
      )}
    </div>
  );

  const accordionItems: AccordionItem[] = [
    {
      id: "location",
      label: "Property & Location",
      subtitle: "Where is the issue?",
      content: locationSection,
      isCompleted: locationComplete,
      hasError: !!form.errors.propertyId,
    },
    {
      id: "details",
      label: "Request Details",
      subtitle: "What is the issue?",
      content: detailsSection,
      isCompleted: detailsComplete,
      hasError: !!(
        form.errors.title ||
        form.errors.description ||
        form.errors.category
      ),
    },
    {
      id: "scheduling",
      label: "Scheduling & Access",
      subtitle: "When can we come?",
      content: schedulingSection,
      isCompleted: schedulingComplete,
      hasError: !!(form.errors.preferredDate || form.errors.availability),
    },
    {
      id: "attachments",
      label: "Attachments",
      subtitle: "Photos & video (optional)",
      content: attachmentsSection,
      isCompleted: attachmentsComplete,
      hasError: !!(imageError || videoError),
    },
  ];

  return (
    <div className="page-container">
      <div className="page new-service-request-page">
        <PageHeader
          title="New Service Request"
          headerBtn={
            <Button
              label="Back"
              className="btn btn-outline"
              onClick={() => router.back()}
              icon={<i className="bx bx-arrow-back"></i>}
            />
          }
        />

        <div className="resource-form">
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            defaultActiveId="location"
            ariaLabel="New service request form"
            onChange={() => {}}
            showPreviewDrawer={false}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label="Cancel"
              icon={<i className="bx bx-x"></i>}
              onClick={() => router.back()}
            />
            <Button
              className="btn btn-primary"
              label={isSubmitting ? "Submitting..." : "Submit Request"}
              icon={
                <i
                  className={
                    isSubmitting
                      ? "bx bx-loader-alt bx-spin"
                      : "bx bx-send"
                  }
                ></i>
              }
              onClick={() =>
                handleSubmit([
                  ...imageFiles,
                  ...(videoFile ? [videoFile] : []),
                ])
              }
              disabled={isSubmitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default withClientAccess(NewServiceRequestPage);
