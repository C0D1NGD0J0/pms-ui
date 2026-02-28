"use client";
import React from "react";
import { Select } from "antd";
import type { SelectProps } from "antd";

export interface SearchableSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SearchableSelectGroup {
  label: string;
  options: SearchableSelectOption[];
}

interface SearchableSelectProps {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  grouped?: boolean;
  groupedOptions?: SearchableSelectGroup[];
  options?: SearchableSelectOption[];
  onSearch?: (query: string) => Promise<SearchableSelectOption[] | SearchableSelectGroup[]>;
  searchPlaceholder?: string;
  minSearchLength?: number;
  debounceMs?: number;
  className?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  name,
  value,
  onChange,
  placeholder = "Select an option",
  disabled = false,
  grouped = false,
  groupedOptions = [],
  options = [],
  onSearch,
  className = "",
}) => {
  const [searchResults, setSearchResults] = React.useState<SearchableSelectOption[] | SearchableSelectGroup[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);

  const handleSearch = async (searchValue: string) => {
    if (!onSearch || !searchValue) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await onSearch(searchValue);
      setSearchResults(results || []);
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const displayOptions = searchResults.length > 0 ? searchResults : (grouped ? groupedOptions : options);

  const antdOptions: SelectProps["options"] = grouped
    ? (displayOptions as SearchableSelectGroup[]).map((group) => ({
        label: group.label,
        options: group.options.map((opt) => ({
          label: opt.label,
          value: opt.value,
          disabled: opt.disabled,
        })),
      }))
    : (displayOptions as SearchableSelectOption[]).map((opt) => ({
        label: opt.label,
        value: opt.value,
        disabled: opt.disabled,
      }));

  return (
    <Select
      id={id}
      value={value || undefined}
      onChange={onChange}
      options={antdOptions}
      placeholder={placeholder}
      disabled={disabled}
      showSearch
      filterOption={!onSearch}
      onSearch={onSearch ? handleSearch : undefined}
      loading={isSearching}
      className={className}
      style={{ width: "100%" }}
      size="large"
      optionFilterProp="label"
    />
  );
};
