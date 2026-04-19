import React, { useMemo } from "react";
import { MediaItem } from "@components/ImageGallery";
import { AccordionItem } from "@components/Accordion";
import { PageHeader } from "@components/PageElements";
import { ImageGallery } from "@components/ImageGallery";
import { AccordionContainer } from "@components/Accordion";
import {
  MRAvailabilityWindow,
  MRPriority,
  MRCategory,
} from "@interfaces/maintenanceRequest.interface";
import {
  DatePicker,
  FileInput,
  FormInput,
  FormLabel,
  FormField,
  TextArea,
  Button,
  Toggle,
  Select,
} from "@components/FormElements";

import { useServiceRequestNewLogic } from "../../hooks";
import {
  MAX_IMAGE_SIZE_MB,
  MAX_VIDEO_SIZE_MB,
  MAX_IMAGES,
} from "../../hooks/useServiceRequestNewLogic";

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

const AVAILABILITY_OPTIONS: { value: MRAvailabilityWindow; label: string }[] = [
  { value: "morning", label: "Morning (8am–12pm)" },
  { value: "afternoon", label: "Afternoon (12pm–5pm)" },
  { value: "evening", label: "Evening (5pm–8pm)" },
  { value: "all_day", label: "All Day" },
  { value: "weekdays_only", label: "Weekdays Only" },
  { value: "weekends_only", label: "Weekends Only" },
];

type NewServiceRequestLogicReturn = ReturnType<
  typeof useServiceRequestNewLogic
>;

interface NewServiceRequestViewProps {
  form: NewServiceRequestLogicReturn["form"];
  isSubmitting: boolean;
  propertyOptions: { value: string; label: string }[];
  unitOptions: { value: string; label: string }[];
  showUnitField: boolean;
  isLoadingProperties: boolean;
  imageFiles: File[];
  videoFile: File | null;
  imageError: string | null;
  videoError: string | null;
  previewItems: MediaItem[];
  locationComplete: boolean;
  detailsComplete: boolean;
  schedulingComplete: boolean;
  attachmentsComplete: boolean;
  handleImagesChange: (files: File | File[] | null) => void;
  handleVideoChange: (file: File | File[] | null) => void;
  toggleAvailability: (window: MRAvailabilityWindow) => void;
  handleBack: () => void;
  handleFormSubmit: () => void;
  setImageError: (err: string | null) => void;
  setVideoError: (err: string | null) => void;
  mode?: "create" | "edit";
  propertyAddress?: string;
}

export function NewServiceRequestView({
  form,
  isSubmitting,
  propertyOptions,
  unitOptions,
  showUnitField,
  isLoadingProperties,
  imageFiles,
  videoFile,
  imageError,
  videoError,
  previewItems,
  locationComplete,
  detailsComplete,
  schedulingComplete,
  attachmentsComplete,
  handleImagesChange,
  handleVideoChange,
  toggleAvailability,
  handleBack,
  handleFormSubmit,
  setImageError,
  setVideoError,
  mode = "create",
  propertyAddress,
}: NewServiceRequestViewProps) {
  const isEdit = mode === "edit";

  const locationSection = useMemo(
    () => (
      <div className="accordion-content-inner">
        {isEdit && propertyAddress ? (
          <div className="sr-lease-readonly">
            <i className="bx bx-lock-alt sr-lease-readonly__icon" />
            <div className="sr-lease-readonly__info">
              <span className="sr-lease-readonly__label">Property</span>
              <span className="sr-lease-readonly__value">{propertyAddress}</span>
            </div>
            <p className="sr-lease-readonly__note">
              Property cannot be changed when editing an existing request.
            </p>
          </div>
        ) : (
          <div className="sr-form-row">
            <div className="sr-field">
              <FormLabel htmlFor="propertyId" label="Property" required />
              <Select
                id="propertyId"
                name="propertyId"
                options={propertyOptions}
                value={form.values.propertyId}
                disabled={isLoadingProperties}
                onChange={(
                  val: string | React.ChangeEvent<HTMLSelectElement, Element>
                ) => {
                  const v = typeof val === "string" ? val : val.target.value;
                  form.setFieldValue("propertyId", v);
                  form.setFieldValue("unitId", "");
                }}
                placeholder={
                  isLoadingProperties
                    ? "Loading properties..."
                    : "Select a property"
                }
                searchable
              />
              {form.errors.propertyId && (
                <span className="sr-field-error">{form.errors.propertyId}</span>
              )}
            </div>
            {showUnitField && (
              <div className="sr-field">
                <FormLabel htmlFor="unitId" label="Unit" />
                <Select
                  id="unitId"
                  name="unitId"
                  options={unitOptions}
                  value={form.values.unitId ?? ""}
                  onChange={(
                    val: string | React.ChangeEvent<HTMLSelectElement, Element>
                  ) => {
                    const v = typeof val === "string" ? val : val.target.value;
                    form.setFieldValue("unitId", v);
                  }}
                  placeholder="Select a unit"
                />
              </div>
            )}
          </div>
        )}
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
    ),

    [
      form.values.propertyId,
      form.values.unitId,
      form.values.locationDescription,
      form.errors.propertyId,
      form.errors.locationDescription,
      propertyOptions,
      unitOptions,
      showUnitField,
      isLoadingProperties,
      isEdit,
      propertyAddress,
    ]
  );

  const detailsSection = useMemo(
    () => (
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
            <Select
              id="category"
              name="category"
              options={CATEGORY_OPTIONS}
              value={form.values.category ?? ""}
              onChange={(
                val: string | React.ChangeEvent<HTMLSelectElement, Element>
              ) => {
                const v = typeof val === "string" ? val : val.target.value;
                form.setFieldValue("category", v as MRCategory);
              }}
              placeholder="Select category"
            />
            {form.errors.category && (
              <span className="sr-field-error">{form.errors.category}</span>
            )}
          </div>
          <div className="sr-field">
            <FormLabel htmlFor="priority" label="Priority" required />
            <Select
              id="priority"
              name="priority"
              options={PRIORITY_OPTIONS}
              value={form.values.priority}
              onChange={(
                val: string | React.ChangeEvent<HTMLSelectElement, Element>
              ) => {
                const v = typeof val === "string" ? val : val.target.value;
                form.setFieldValue("priority", v as MRPriority);
              }}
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
    ),

    [
      form.values.title,
      form.values.description,
      form.values.category,
      form.values.priority,
      form.errors.title,
      form.errors.description,
      form.errors.category,
    ]
  );

  const schedulingSection = useMemo(
    () => (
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
    ),

    [
      form.values.permissionToEnter,
      form.values.hasPets,
      form.values.preferredDate,
      form.values.availability,
      form.errors.preferredDate,
      form.errors.availability,
    ]
  );

  const attachmentsSection = useMemo(
    () => (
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
    ),

    [imageFiles, videoFile, imageError, videoError, previewItems]
  );

  const accordionItems: AccordionItem[] = useMemo(
    () => [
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
    ],
    [
      locationSection,
      detailsSection,
      schedulingSection,
      attachmentsSection,
      locationComplete,
      detailsComplete,
      schedulingComplete,
      attachmentsComplete,
      form.errors,
      imageError,
      videoError,
    ]
  );

  return (
    <div className="page-container">
      <div className="page new-service-request-page">
        <PageHeader
          title={isEdit ? "Edit Service Request" : "New Service Request"}
          headerBtn={
            <Button
              label="Back"
              className="btn btn-outline"
              onClick={handleBack}
              icon={<i className="bx bx-arrow-back"></i>}
            />
          }
        />

        <div className="resource-form">
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            defaultActiveId={isEdit ? "details" : "location"}
            ariaLabel={isEdit ? "Edit service request form" : "New service request form"}
            onChange={() => {}}
            showPreviewDrawer={false}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label="Cancel"
              icon={<i className="bx bx-x"></i>}
              onClick={handleBack}
            />
            <Button
              className="btn btn-primary"
              label={isSubmitting ? (isEdit ? "Saving..." : "Submitting...") : (isEdit ? "Save Changes" : "Submit Request")}
              icon={
                <i
                  className={
                    isSubmitting ? "bx bx-loader-alt bx-spin" : (isEdit ? "bx bx-save" : "bx bx-send")
                  }
                ></i>
              }
              onClick={handleFormSubmit}
              disabled={isSubmitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
