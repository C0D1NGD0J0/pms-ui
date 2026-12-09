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

// Section roots such as /properties have no page (lists live at /properties/{cuid}),
// and these sections have no page at /{section}/{cuid} either.
const SECTIONS_WITHOUT_CLIENT_PAGE = ["users", "client"];

const hasPage = (pathSegments: string[], index: number): boolean => {
  if (index === pathSegments.length - 1) return false; // current page
  if (index === 0) return false;
  if (index === 1)
    return !SECTIONS_WITHOUT_CLIENT_PAGE.includes(pathSegments[0]);
  return true;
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
      href: hasPage(pathSegments, index) ? currentPath : undefined,
    });
  });

  return breadcrumbItems;
};
