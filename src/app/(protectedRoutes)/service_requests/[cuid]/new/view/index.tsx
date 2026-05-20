import { Icon } from "@components/Icon";
import React, { useState, useMemo } from "react";
import { Modal } from "@components/FormElements";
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
  ToggleListItem,
  DatePicker,
  FileInput,
  FormInput,
  FormLabel,
  FormField,
  RichTextArea,
  Button,
  Select,
} from "@components/FormElements";
import {
  MAINTENANCE_AVAILABILITY_OPTIONS,
  MAINTENANCE_PRIORITY_OPTIONS,
  MAINTENANCE_CATEGORY_OPTIONS,
  SERVICE_REQUEST_LIMITS,
} from "@utils/constants";

import { useServiceRequestNewLogic } from "../../hooks";

const PRIORITY_HINTS: Record<string, string> = {
  urgent: "Safety hazard or complete loss of essential service",
  high: "Significant impact on habitability or daily life",
  medium: "Inconvenient but not an immediate health/safety issue",
  low: "Minor issue, cosmetic, or can be scheduled conveniently",
};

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
  handleMediaChange: (files: File | File[] | null) => void;
  toggleAvailability: (window: MRAvailabilityWindow) => void;
  handleBack: () => void;
  handleFormSubmit: () => void;
  setImageError: (err: string | null) => void;
  setVideoError: (err: string | null) => void;
  mode?: "create" | "edit";
  isLimitedEdit?: boolean;
  propertyAddress?: string;
  existingMedia?: MediaItem[];
  removeMediaItem?: (key: string) => void;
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
  handleMediaChange,
  toggleAvailability,
  handleBack,
  handleFormSubmit,
  setImageError,
  setVideoError,
  mode = "create",
  isLimitedEdit = false,
  propertyAddress,
  existingMedia = [],
  removeMediaItem,
}: NewServiceRequestViewProps) {
  const isEdit = mode === "edit";
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null);

  const locationSection = useMemo(
    () => (
      <div className="accordion-content-inner">
        {isEdit && propertyAddress ? (
          <div className="sr-lease-readonly">
            <Icon name="bx-lock-alt" className="sr-lease-readonly__icon" />
            <div className="sr-lease-readonly__info">
              <span className="sr-lease-readonly__label">Property</span>
              <span className="sr-lease-readonly__value">
                {propertyAddress}
              </span>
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
            disabled={isLimitedEdit}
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
      isLimitedEdit,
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
            disabled={isLimitedEdit}
          />
          {form.errors.title && (
            <span className="sr-field-error">{form.errors.title}</span>
          )}
        </FormField>

        <FormField>
          <FormLabel htmlFor="description" label="Description" required />
          <RichTextArea
            id="description"
            name="description"
            value={form.values.description}
            onChange={(e) => form.setFieldValue("description", e.target.value)}
            onBlur={() => form.validateField("description")}
            placeholder="Describe the issue in detail — what happened, when it started, how severe it is"
            className={form.errors.description ? "input-error" : ""}
            disabled={isLimitedEdit}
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
              options={MAINTENANCE_CATEGORY_OPTIONS}
              value={form.values.category ?? ""}
              onChange={(
                val: string | React.ChangeEvent<HTMLSelectElement, Element>
              ) => {
                const v = typeof val === "string" ? val : val.target.value;
                form.setFieldValue("category", v as MRCategory);
              }}
              placeholder="Select category"
              disabled={isLimitedEdit}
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
              options={MAINTENANCE_PRIORITY_OPTIONS}
              value={form.values.priority}
              onChange={(
                val: string | React.ChangeEvent<HTMLSelectElement, Element>
              ) => {
                const v = typeof val === "string" ? val : val.target.value;
                form.setFieldValue("priority", v as MRPriority);
              }}
              disabled={isLimitedEdit}
            />
            {form.values.priority && (
              <div className="sr-priority-hint">
                {MAINTENANCE_PRIORITY_OPTIONS.map((opt) => (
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
      isLimitedEdit,
    ]
  );

  const schedulingSection = useMemo(
    () => (
      <div className="accordion-content-inner">
        <ToggleListItem
          name="permissionToEnter"
          title="Permission to Enter"
          description="Allow maintenance staff to enter your unit without you present"
          initialState={form.values.permissionToEnter}
          onChange={(val) => form.setFieldValue("permissionToEnter", val)}
          disabled={isLimitedEdit}
        />

        <ToggleListItem
          name="hasPets"
          title="Pets on Premises"
          description="Let the maintenance team know if there are pets in the unit"
          initialState={form.values.hasPets}
          onChange={(val) => form.setFieldValue("hasPets", val)}
        />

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
            {MAINTENANCE_AVAILABILITY_OPTIONS.map((opt) => {
              const isSelected = form.values.availability.includes(opt.value as MRAvailabilityWindow);
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`availability-chip ${isSelected ? "selected" : ""}`}
                  onClick={() => toggleAvailability(opt.value as MRAvailabilityWindow)}
                  aria-pressed={isSelected}
                >
                  {isSelected && <Icon name="bx-check" />}
                  {opt.label}
                </button>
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
      isLimitedEdit,
    ]
  );

  const attachmentsSection = useMemo(
    () => (
      <div className="sr-media-section">
        {isEdit && existingMedia.length > 0 && (
          <div className="sr-media-block">
            <p className="sr-media-label">Previously uploaded</p>
            <div className="sr-existing-media-grid">
              {existingMedia.map((item, i) => (
                <div
                  key={(item as any).key ?? item.url}
                  className="sr-existing-media-item"
                >
                  <button
                    type="button"
                    className="sr-existing-media-item__preview"
                    onClick={() => setLightboxIdx(i)}
                    title="View"
                  >
                    {item.type === "video" ? (
                      <div className="sr-existing-media-item__video">
                        <Icon name="bx-play-circle" />
                        <span>{item.filename ?? "Video"}</span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.filename ?? `Photo ${i + 1}`}
                        className="sr-existing-media-item__img"
                      />
                    )}
                  </button>
                  {!isLimitedEdit && removeMediaItem && (item as any).key && (
                    <button
                      type="button"
                      className="sr-existing-media-item__delete"
                      onClick={() => setPendingDeleteKey((item as any).key)}
                      title="Remove"
                    >
                      <Icon name="bx-x" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {!isLimitedEdit && (
          <div className="sr-media-block">
            <FormLabel htmlFor="media" label="">
              Photos & Video
              <span className="sr-media-hint">
                {" "}
                — up to {SERVICE_REQUEST_LIMITS.MAX_IMAGES} photos ({SERVICE_REQUEST_LIMITS.MAX_IMAGE_SIZE_MB} MB each) + 1 video (up to {SERVICE_REQUEST_LIMITS.MAX_VIDEO_SIZE_MB} MB)
              </span>
            </FormLabel>
            <FileInput
              accept="image/jpeg,image/png,image/webp,image/heic,video/mp4,video/quicktime,video/webm"
              multiImage
              maxFiles={SERVICE_REQUEST_LIMITS.MAX_IMAGES + 1}
              totalSizeAllowed={
                SERVICE_REQUEST_LIMITS.MAX_IMAGES * SERVICE_REQUEST_LIMITS.MAX_IMAGE_SIZE_MB +
                SERVICE_REQUEST_LIMITS.MAX_VIDEO_SIZE_MB
              }
              instructionText="Add photos or a video to help describe the issue"
              onChange={handleMediaChange}
              onError={setImageError}
            />
            {(imageError || videoError) && (
              <span className="sr-media-error">{imageError || videoError}</span>
            )}
          </div>
        )}

        {previewItems.length > 0 && (
          <div className="sr-gallery-preview">
            <ImageGallery mediaItems={previewItems} title="Preview" />
          </div>
        )}
      </div>
    ),

    [imageFiles, videoFile, imageError, videoError, previewItems, existingMedia, isEdit, isLimitedEdit, removeMediaItem, handleMediaChange, setLightboxIdx, setPendingDeleteKey]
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
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />

        <div className="resource-form">
          {isLimitedEdit && isEdit && (
            <div className="sr-edit-restriction-banner">
              <i className="bx bx-lock-alt" />
              <span>
                This request is in progress. Only scheduling preferences and pet information can be updated.
              </span>
            </div>
          )}
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            defaultActiveId={isEdit ? "details" : "location"}
            ariaLabel={
              isEdit ? "Edit service request form" : "New service request form"
            }
            onChange={() => {}}
            showPreviewDrawer={false}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label="Cancel"
              icon={<Icon name="bx-x" />}
              onClick={handleBack}
            />
            <Button
              className="btn btn-primary"
              label={isEdit ? "Save Changes" : "Submit Request"}
              icon={<Icon name={isEdit ? "bx-save" : "bx-send"} />}
              onClick={handleFormSubmit}
              disabled={isSubmitting}
              loading={isSubmitting}
              loadingText={isEdit ? "Saving..." : "Submitting..."}
            />
          </div>
        </div>
      </div>

      {/* Lightbox for previously uploaded media */}
      {lightboxIdx !== null && existingMedia[lightboxIdx] && (
        <div
          className="media-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Media viewer"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            className="media-lightbox__close"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close"
          >
            <i className="bx bx-x" />
          </button>
          {existingMedia.length > 1 && (
            <button
              className="media-lightbox__nav media-lightbox__nav--prev"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((i) => (i! > 0 ? i! - 1 : existingMedia.length - 1));
              }}
              aria-label="Previous"
            >
              <i className="bx bx-chevron-left" />
            </button>
          )}
          <div
            className="media-lightbox__content"
            onClick={(e) => e.stopPropagation()}
          >
            {existingMedia[lightboxIdx].type === "video" ? (
              <video
                key={existingMedia[lightboxIdx].url}
                className="media-lightbox__video"
                controls
                autoPlay
                preload="metadata"
              >
                <source src={existingMedia[lightboxIdx].url} />
              </video>
            ) : (
              <div className="media-lightbox__img-wrapper">
                <img
                  src={existingMedia[lightboxIdx].url}
                  alt={existingMedia[lightboxIdx].filename ?? "media"}
                  style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain" }}
                />
              </div>
            )}
            <p className="media-lightbox__caption">
              {existingMedia[lightboxIdx].filename && (
                <span className="media-lightbox__filename">
                  {existingMedia[lightboxIdx].filename}
                </span>
              )}
              <span className="media-lightbox__counter">
                {lightboxIdx + 1} / {existingMedia.length}
              </span>
            </p>
          </div>
          {existingMedia.length > 1 && (
            <button
              className="media-lightbox__nav media-lightbox__nav--next"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((i) => (i! < existingMedia.length - 1 ? i! + 1 : 0));
              }}
              aria-label="Next"
            >
              <i className="bx bx-chevron-right" />
            </button>
          )}
        </div>
      )}

      {/* Confirm remove modal */}
      <Modal
        isOpen={pendingDeleteKey !== null}
        onClose={() => setPendingDeleteKey(null)}
        size="small"
      >
        <Modal.Header
          title="Remove Attachment"
          onClose={() => setPendingDeleteKey(null)}
        />
        <Modal.Content>
          <p>This attachment will be removed when you save changes. You can cancel without saving to keep it.</p>
        </Modal.Content>
        <Modal.Footer>
          <Button
            className="btn btn-outline"
            label="Cancel"
            onClick={() => setPendingDeleteKey(null)}
          />
          <Button
            className="btn btn-danger"
            label="Remove"
            onClick={() => {
              if (pendingDeleteKey && removeMediaItem) {
                removeMediaItem(pendingDeleteKey);
              }
              setPendingDeleteKey(null);
            }}
          />
        </Modal.Footer>
      </Modal>
    </div>
  );
}
