"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

export interface DashboardHeroProps {
  name: string;
  subtitle: string;
}

function greetingKey() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "goodMorning";
  if (hour >= 12 && hour < 17) return "goodAfternoon";
  if (hour >= 17 && hour < 21) return "goodEvening";
  return "goodNight";
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function DashboardHero({ name, subtitle }: DashboardHeroProps) {
  const t = useTranslations("nav");
  const greeting = t(useMemo(() => greetingKey(), []));
  const avatar = useMemo(() => initials(name), [name]);

  return (
    <div className="tm-dashboard__hero">
      <div className="tm-dashboard__hero-left">
        <span className="tm-dashboard__hero-greeting">{greeting}</span>
        <span className="tm-dashboard__hero-name">{name}</span>
        <span className="tm-dashboard__hero-sub">{subtitle}</span>
      </div>
      <div className="tm-dashboard__hero-avatar">{avatar}</div>
    </div>
  );
}
