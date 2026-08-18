import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { ListItem } from "@components/ListItem";

export interface VendorReview {
  icon?: string;
  title: string;
  subtitle: string;
  rating: number;
  reviewText: string;
  actionIcon?: string;
}

interface ReviewsTabProps {
  reviews?: VendorReview[];
  isLoading?: boolean;
}

export const ReviewsTab: React.FC<ReviewsTabProps> = ({
  reviews = [],
  isLoading = false,
}) => {
  if (isLoading) {
    return <Loading description="Loading reviews..." size="regular" />;
  }

  return (
    <div className="reviews-tab">
      <h3 className="tab-section-title">Customer Reviews</h3>
      {reviews.length === 0 ? (
        <div className="detail-empty-state">
          <Icon name="bx-star" />
          <h4>No reviews yet</h4>
          <p>Reviews will appear here once the vendor has completed jobs.</p>
        </div>
      ) : (
        reviews.map((review, index) => (
          <ListItem
            key={index}
            icon={review.icon || "bx-user"}
            title={review.title}
            subtitle={review.subtitle}
            variant="review"
            rating={review.rating}
            reviewText={review.reviewText}
            onAction={() => {}}
            actionIcon={review.actionIcon || "bx-chevron-right"}
          />
        ))
      )}
    </div>
  );
};

ReviewsTab.displayName = "ReviewsTab";
