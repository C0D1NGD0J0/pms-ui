"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { StarRating } from "@components/FormElements/StarRating";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

interface LogoutFeedbackModalProps {
  isOpen: boolean;
  onLogout: () => void;
}

const CATEGORIES = [
  { value: "general", label: "General Feedback" },
  { value: "bug", label: "Bug Report" },
  { value: "improvement", label: "Improvement" },
  { value: "feature_request", label: "Feature Request" },
];

export const LogoutFeedbackModal: React.FC<LogoutFeedbackModalProps> = ({
  isOpen,
  onLogout,
}) => {
  const { user } = useAuth();
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cuid = user?.client?.cuid;
  const hasMessage = message.trim().length > 0;

  const handleSubmitAndLogout = async () => {
    if (!hasMessage || !cuid) return;
    setIsSubmitting(true);

    try {
      await authService.submitFeedback(cuid, {
        category,
        message: message.trim(),
        ...(rating > 0 && { rating }),
      });
    } finally {
      onLogout();
    }
  };

  const handleSkip = () => {
    onLogout();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleSkip} size="small">
      <Modal.Header title="Before you go..." onClose={handleSkip} />
      <Modal.Content>
        <p>Got a quick thought? We&apos;d love to hear how we can improve.</p>

        <FormField fullWidth>
          <FormLabel htmlFor="feedback-category" label="Category" />
          <Select
            id="feedback-category"
            name="category"
            value={category}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
              setCategory(e.target.value)
            }
            options={CATEGORIES}
          />
        </FormField>

        <FormField fullWidth>
          <FormLabel htmlFor="feedback-message" label="Your feedback" />
          <TextArea
            id="feedback-message"
            name="message"
            value={message}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setMessage(e.target.value)
            }
            placeholder="What's on your mind?"
            rows={4}
            maxLength={1000}
          />
        </FormField>

        <FormField fullWidth>
          <FormLabel
            htmlFor="feedback-rating"
            label="How would you rate your experience?"
          />
          <StarRating value={rating} onChange={setRating} size="md" />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Skip & Logout"
          className="btn btn-default"
          onClick={handleSkip}
          icon={<Icon name="bx-log-out" />}
        />
        <Button
          label="Submit & Logout"
          className="btn btn-primary"
          onClick={handleSubmitAndLogout}
          disabled={!hasMessage || isSubmitting}
          loading={isSubmitting}
          loadingText="Sending..."
          icon={<Icon name="bx-send" />}
        />
      </Modal.Footer>
    </Modal>
  );
};

export default LogoutFeedbackModal;
