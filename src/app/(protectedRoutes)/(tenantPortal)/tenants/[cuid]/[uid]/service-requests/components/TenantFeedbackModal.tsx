"use client";

import React, { useState } from "react";
import { TextArea, Button, Modal } from "@components/FormElements";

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

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Great",
  5: "Excellent",
};

export function TenantFeedbackModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: TenantFeedbackModalProps) {
  const [rating, setRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const resetForm = () => {
    setRating(0);
    setHoveredStar(0);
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

  const activeStars = hoveredStar || rating;
  const activeLabel = activeStars ? RATING_LABELS[activeStars] : null;
  const isLowRating = rating > 0 && rating <= 2;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Rate Your Service" onClose={handleClose} />
      <Modal.Content>
        {/* Intro */}
        <div className="tsr-feedback-intro">
          <div className="tsr-feedback-intro__icon">
            <i className="bx bxs-wrench" />
          </div>
          <p className="tsr-feedback-intro__text">
            How did we do? Your feedback helps us improve service quality for
            everyone.
          </p>
        </div>

        {/* Star rating */}
        <div className="tsr-feedback-rating">
          <div
            className="tsr-feedback-stars"
            onMouseLeave={() => setHoveredStar(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`tsr-feedback-star${star <= activeStars ? " tsr-feedback-star--active" : ""}`}
                onClick={() => {
                  setRating(star);
                  setError("");
                }}
                onMouseEnter={() => setHoveredStar(star)}
                disabled={isSubmitting}
                aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
              >
                <i
                  className={`bx ${star <= activeStars ? "bxs-star" : "bx-star"}`}
                />
              </button>
            ))}
          </div>
          <div
            className={`tsr-feedback-label${activeLabel ? " tsr-feedback-label--visible" : ""}`}
          >
            {activeLabel ?? "\u00a0"}
          </div>
        </div>

        {/* Low-rating nudge */}
        {isLowRating && (
          <div className="tsr-feedback-nudge">
            <i className="bx bx-info-circle" />
            <span>
              Sounds like there was an issue. Tell us what went wrong below —
              you can also submit a dispute.
            </span>
          </div>
        )}

        {/* Comment */}
        <div className="tsr-feedback-comment">
          <label className="tsr-feedback-comment__label" htmlFor="feedback-comment">
            {isLowRating ? "Describe the issue" : "Additional comments"}
            {!isLowRating && (
              <span className="tsr-feedback-comment__optional"> — optional</span>
            )}
          </label>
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
            <i className="bx bx-error-circle" />
            {error}
          </div>
        )}
      </Modal.Content>

      <Modal.Footer>
        <Button
          label="Dispute Work"
          className="btn btn-outline-danger"
          icon={<i className="bx bx-flag" />}
          onClick={handleDispute}
          disabled={isSubmitting}
        />
        <Button
          label="Confirm Satisfactory"
          className="btn btn-success"
          icon={<i className="bx bx-check-shield" />}
          onClick={handleConfirm}
          loading={isSubmitting}
          disabled={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
}
