"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@src/store";
import { useProfileCompletion } from "@hooks/useProfileCompletion";

import { ProfileCompletionBar } from "./ProfileCompletionBar";

/**
 * Dashboard card that shows profile completion progress.
 * Self-hides when the profile is 100% complete.
 */
export const ProfileCompletionCard: React.FC = () => {
  const { user } = useAuth();
  const { data, isLoading } = useProfileCompletion();

  if (isLoading) {
    return (
      <div className="card profile-completion-card profile-completion-card--loading">
        <div className="card__content">
          <div className="profile-completion__skeleton" />
        </div>
      </div>
    );
  }

  if (!data || data.percent >= 100) return null;

  return (
    <div className="card profile-completion-card">
      <div className="card__content">
        <div className="card__label">Complete Your Profile</div>
        <ProfileCompletionBar compact />
        {user?.uid && (
          <Link
            href={`/profile/${user.uid}/edit`}
            className="btn btn-outline btn-sm profile-completion-card__cta"
          >
            Fill in missing fields
          </Link>
        )}
      </div>
    </div>
  );
};
