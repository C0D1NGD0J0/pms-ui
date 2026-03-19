import { CardTrend } from "@components/Cards";

export type InsightCardData = {
  id: string;
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: CardTrend;
  description?: React.ReactNode;
};
