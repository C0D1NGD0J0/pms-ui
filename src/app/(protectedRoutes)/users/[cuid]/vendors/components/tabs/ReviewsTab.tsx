import React from "react";
import { ListItem } from "@components/ListItem";

const DEFAULT_REVIEWS = [
  {
    icon: "bx-user",
    title: "Property Manager",
    subtitle: "Recent Project",
    rating: 5,
    reviewText: "Excellent work and professional service. The team was efficient and completed the project on time.",
    actionIcon: "bx-chevron-right",
  },
  {
    icon: "bx-building",
    title: "Building Management",
    subtitle: "Maintenance Service",
    rating: 4,
    reviewText: "Quick response time and quality work. Very satisfied with the service provided.",
    actionIcon: "bx-chevron-right",
  },
];

export const ReviewsTab: React.FC = () => {
  return (
    <div className="reviews-tab">
      <h3 className="tab-section-title">Customer Reviews</h3>
      {DEFAULT_REVIEWS.map((review, index) => (
        <ListItem
          key={index}
          icon={review.icon}
          title={review.title}
          subtitle={review.subtitle}
          variant="review"
          rating={review.rating}
          reviewText={review.reviewText}
          onAction={() => {}}
          actionIcon={review.actionIcon}
        />
      ))}
    </div>
  );
};

ReviewsTab.displayName = "ReviewsTab";
