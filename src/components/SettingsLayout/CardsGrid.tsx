import React from "react";

interface CardsGridProps {
  columns?: 2 | 3;
  children: React.ReactNode;
}

export function CardsGrid({ columns = 2, children }: CardsGridProps) {
  return <div className={`cards-grid cards-grid--${columns}`}>{children}</div>;
}
