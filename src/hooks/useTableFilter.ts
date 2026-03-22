"use client";
import React, { useState, useMemo } from "react";

export interface UseTableFilterOptions<T> {
  data: T[];
  searchFields: (keyof T | string)[];
  initialSearchTerm?: string;
}

/**
 * Generic hook for client-side filtering of table data
 *
 * @example
 * ```tsx
 * const { filteredData, searchTerm, handleSearchChange } = useTableFilter({
 *   data: payments,
 *   searchFields: ['tenant.fullName', 'property'],
 * });
 * ```
 */
export function useTableFilter<T = any>({
  data,
  searchFields,
  initialSearchTerm = "",
}: UseTableFilterOptions<T>) {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);

  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) {
      return data;
    }

    const searchLower = searchTerm.toLowerCase().trim();

    return data.filter((item) => {
      return searchFields.some((field) => {
        const value = getNestedValue(item, field as string);
        const stringValue = String(value || "").toLowerCase();
        return stringValue.includes(searchLower);
      });
    });
  }, [data, searchTerm, searchFields]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm("");
  };

  return {
    filteredData,
    searchTerm,
    handleSearchChange,
    clearSearch,
    hasActiveFilter: !!searchTerm.trim(),
  };
}

/**
 * Helper function to get nested object values using dot notation
 * e.g., getNestedValue(obj, 'tenant.fullName')
 */
function getNestedValue(obj: any, path: string): any {
  return path.split(".").reduce((current, key) => {
    return current?.[key];
  }, obj);
}
