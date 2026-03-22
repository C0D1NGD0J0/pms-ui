import React from "react";

interface CardGridProps {
  children: React.ReactNode;
  cols?: 2 | 3 | 4;
  className?: string;
}

export const CardGrid: React.FC<CardGridProps> = ({
  children,
  cols = 4,
  className = "",
}) => {
  const classes = [
    "card-grid",
    cols !== 4 ? `card-grid--${cols}-col` : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="card-grid-container">
      <div className={classes}>{children}</div>
    </div>
  );
};
