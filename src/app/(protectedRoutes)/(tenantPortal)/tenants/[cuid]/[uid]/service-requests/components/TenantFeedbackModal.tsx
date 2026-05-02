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
      setError("Please select a rating before confirming.");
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
      setError("Please provide a comment explaining the issue.");
      return;
    }
    setError("");
    onSubmit({
      status: "disputed",
      rating: rating || undefined,
      comment: comment.trim(),
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Service Feedback" onClose={handleClose} />
      <Modal.Content>
        <p className="modal-body-text">
          How was the service? Rate your experience and let us know if
          everything was completed satisfactorily.
        </p>

        <div className="tsr-feedback-stars">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="tsr-feedback-star"
              onClick={() => {
                setRating(star);
                setError("");
              }}
              onMouseEnter={() => setHoveredStar(star)}
              onMouseLeave={() => setHoveredStar(0)}
              disabled={isSubmitting}
              aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
            >
              <i
                className={`bx ${
                  star <= (hoveredStar || rating) ? "bxs-star" : "bx-star"
                }`}
              />
            </button>
          ))}
        </div>

        <div className="tsr-feedback-comment">
          <TextArea
            id="feedback-comment"
            name="feedback-comment"
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              setError("");
            }}
            placeholder="Optional comment about the service..."
            rows={3}
            disabled={isSubmitting}
          />
        </div>

        {error && <span className="sr-field-error">{error}</span>}
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Dispute"
          className="btn btn-outline-danger"
          icon={<i className="bx bx-x-circle" />}
          onClick={handleDispute}
          disabled={isSubmitting}
        />
        <Button
          label="Confirm — Work Satisfactory"
          className="btn btn-success"
          icon={<i className="bx bx-check-circle" />}
          onClick={handleConfirm}
          loading={isSubmitting}
          disabled={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
}
