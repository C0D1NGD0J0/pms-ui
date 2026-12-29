"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import {
  StarRating,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface TenantFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    status: "confirmed" | "disputed";
    rating?: number;
    comment?: string;
  }) => void;
  isSubmitting: boolean;
}

export function TenantFeedbackModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: TenantFeedbackModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const resetForm = () => {
    setRating(0);
    setComment("");
    setError("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleConfirm = () => {
    if (rating === 0) {
      setError("Please select a star rating before confirming.");
      return;
    }
    setError("");
    onSubmit({
      status: "confirmed",
      rating,
      comment: comment.trim() || undefined,
    });
  };

  const handleDispute = () => {
    if (!comment.trim()) {
      setError("Please describe the issue before submitting a dispute.");
      return;
    }
    setError("");
    onSubmit({
      status: "disputed",
      rating: rating || undefined,
      comment: comment.trim(),
    });
  };

  const isLowRating = rating > 0 && rating <= 2;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Rate Your Service" onClose={handleClose} />
      <Modal.Content>
        {/* Intro */}
        <div className="tsr-feedback-intro">
          <div className="tsr-feedback-intro__icon">
            <Icon name="bxs-wrench" />
          </div>
          <p className="tsr-feedback-intro__text">
            How did we do? Your feedback helps us improve service quality for
            everyone.
          </p>
        </div>

        {/* Star rating */}
        <div className="tsr-feedback-rating">
          <StarRating
            value={rating}
            onChange={(star) => {
              setRating(star);
              setError("");
            }}
            showLabel
            size="lg"
            disabled={isSubmitting}
          />
        </div>

        {/* Low-rating nudge */}
        {isLowRating && (
          <div className="tsr-feedback-nudge">
            <Icon name="bx-info-circle" />
            <span>
              Sounds like there was an issue. Tell us what went wrong below —
              you can also submit a dispute.
            </span>
          </div>
        )}

        {/* Comment */}
        <div className="tsr-feedback-comment">
          <FormLabel
            className="tsr-feedback-comment__label"
            htmlFor="feedback-comment"
            label=""
          >
            {isLowRating ? "Describe the issue" : "Additional comments"}
            {!isLowRating && (
              <span className="tsr-feedback-comment__optional">
                {" "}
                — optional
              </span>
            )}
          </FormLabel>
          <TextArea
            id="feedback-comment"
            name="feedback-comment"
            value={comment}
            onChange={(e) => {
              if (e.target.value.length > 500) return;
              setComment(e.target.value);
              setError("");
            }}
            placeholder={
              isLowRating
                ? "What went wrong with the service?"
                : "Any additional feedback about the work done..."
            }
            rows={3}
            disabled={isSubmitting}
            maxLength={500}
          />
          <span className="tsr-feedback-comment__count">
            {comment.length} / 500
          </span>
        </div>

        {/* Error */}
        {error && (
          <div className="tsr-feedback-error">
            <Icon name="bx-error-circle" />
            {error}
          </div>
        )}
      </Modal.Content>

      <Modal.Footer>
        <Button
          label="Dispute Work"
          className="btn btn-outline-danger"
          icon={<Icon name="bx-flag" />}
          onClick={handleDispute}
          disabled={isSubmitting}
        />
        <Button
          label="Confirm Satisfactory"
          className="btn btn-success"
          icon={<Icon name="bx-check-shield" />}
          onClick={handleConfirm}
          loading={isSubmitting}
          disabled={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
}
