"use client";
import React from "react";
import { Select } from "antd";
import type { SelectProps } from "antd";

export interface SearchableSelectOption {
  value: string;
  label: string;
  labelKey?: string;
  disabled?: boolean;
}

export interface SearchableSelectGroup {
  label: string;
  labelKey?: string;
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
  onSearch?: (
    query: string
  ) => Promise<SearchableSelectOption[] | SearchableSelectGroup[]>;
  searchPlaceholder?: string;
  minSearchLength?: number;
  debounceMs?: number;
  className?: string;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  value,
  onChange,
  placeholder = "Select an option",
  disabled = false,
  grouped = false,
  groupedOptions = [],
  options = [],
  onSearch,
  className = "",
  minSearchLength = 2,
  debounceMs = 300,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
}) => {
  const [searchResults, setSearchResults] = React.useState<
    SearchableSelectOption[] | SearchableSelectGroup[]
  >([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = React.useRef(false);

  const handlePopupScroll = React.useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!onLoadMore || !hasMore || loadingRef.current) return;
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
      if (scrollHeight - scrollTop - clientHeight < 50) {
        loadingRef.current = true;
        onLoadMore();
      }
    },
    [onLoadMore, hasMore]
  );

  React.useEffect(() => {
    loadingRef.current = false;
  }, [options, groupedOptions]);

  const handleSearch = (searchValue: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!onSearch || !searchValue || searchValue.length < minSearchLength) {
      setSearchResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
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
    }, debounceMs);
  };

  const displayOptions =
    searchResults.length > 0
      ? searchResults
      : grouped
        ? groupedOptions
        : options;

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
      onPopupScroll={onLoadMore ? handlePopupScroll : undefined}
      loading={isSearching || isLoadingMore}
      className={className}
      style={{ width: "100%" }}
      size="large"
      optionFilterProp="label"
    />
  );
};
