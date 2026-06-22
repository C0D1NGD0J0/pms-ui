"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Breadcrumb as AntBreadcrumb } from "antd";

interface BreadcrumbItem {
  title: React.ReactNode;
  href?: string;
}

interface BreadcrumbProps {
  items?: BreadcrumbItem[];
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  className = "",
}) => {
  const t = useTranslations("breadcrumb");
  const pathname = usePathname();

  const resolveSegment = (segment: string): string => {
    if (t.has(segment)) {
      return t(segment);
    }
    return segment
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const breadcrumbItems =
    items || generateBreadcrumbItems(pathname, resolveSegment);

  return (
    <div className={`page-breadcrumb ${className}`}>
      <AntBreadcrumb
        items={breadcrumbItems.map((item) => ({
          title: item.href ? (
            <Link href={item.href}>{item.title}</Link>
          ) : (
            item.title
          ),
        }))}
      />
    </div>
  );
};

const generateBreadcrumbItems = (
  pathname: string,
  resolveSegment: (segment: string) => string
): BreadcrumbItem[] => {
  const pathSegments = pathname.split("/").filter((segment) => segment);

  const breadcrumbItems: BreadcrumbItem[] = [
    { title: resolveSegment("home"), href: "/dashboard" },
  ];

  let currentPath = "";

  pathSegments.forEach((segment, index) => {
    currentPath += `/${segment}`;

    breadcrumbItems.push({
      title: resolveSegment(segment),
      href: index < pathSegments.length - 1 ? currentPath : undefined,
    });
  });

  return breadcrumbItems;
};
