import React from "react";
import { ListItem } from "@components/ListItem";
import { MOCK_DATA } from "@test-data/mockData";

export const ReviewsTab: React.FC = () => {
  return (
    <div className="reviews-tab">
      <h3 style={{ marginBottom: "1.5rem", color: "hsl(194, 66%, 24%)" }}>
        Customer Reviews
      </h3>
      {MOCK_DATA.vendors.defaultReviews.map((review, index) => (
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
