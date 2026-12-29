import { Icon } from "@components/Icon";
import React, { ChangeEvent, useCallback, ReactNode } from "react";
import { FormInput, Select, Button } from "@components/FormElements";

export interface PanelHeaderProps {
  headerTitleComponent?: ReactNode;
  header?: {
    title?: string | ReactNode;
  };
  customFilters?: ReactNode;
  searchOpts?: {
    isVisible?: boolean;
    value: string;
    placeholder?: string;
    onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  } | null;
  filterOpts?: {
    value: string;
    isVisible?: boolean;
    filterPlaceholder?: string;
    sortDirection?: "asc" | "desc" | "";
    onFilterChange: (value: string) => void;
    options: { label: string; labelKey?: string; value: string }[];
    onSortDirectionChange?: () => void;
  } | null;
}

const PanelHeaderComponent = ({
  headerTitleComponent,
  header,
  customFilters,
  searchOpts,
  filterOpts,
}: PanelHeaderProps) => {
  const isSeachVisible = (searchOpts && searchOpts?.isVisible) || false;
  const isFilterVisible = filterOpts?.isVisible || false;
  const [_sortBy, setSortBy] = React.useState<string>("");

  const handleFilterChange = useCallback(
    (value: string | React.ChangeEvent<HTMLSelectElement>) => {
      const actualValue =
        typeof value === "string" ? value : value.target.value;
      setSortBy(actualValue);
      filterOpts?.onFilterChange(actualValue);
    },
    [filterOpts]
  );
  return (
    <div className="panel-header">
      <div className="panel-header__title">
        {headerTitleComponent ? headerTitleComponent : <h4>{header?.title}</h4>}
      </div>
      {(isSeachVisible || isFilterVisible || customFilters) && (
        <div className="panel-header__menu">
          {customFilters}
          {isSeachVisible && (
            <div className="search-bar">
              <FormInput
                type="text"
                name="search"
                placeholder={searchOpts?.placeholder || "Search..."}
                className="search-input"
                value={searchOpts?.value}
                onChange={searchOpts?.onChange}
              />
              <Button variant="plain" className="search-btn">
                <Icon name="bx-search" />
              </Button>
            </div>
          )}
          {isFilterVisible && filterOpts && filterOpts.options?.length > 0 && (
            <div className="filter-options">
              <Select
                id="filter-select"
                name="filter"
                className="filter-select"
                value={filterOpts.value}
                options={filterOpts.options}
                onChange={handleFilterChange}
                placeholder={filterOpts.filterPlaceholder || "Filter by..."}
              />
              {_sortBy && filterOpts.sortDirection && (
                <Button
                  variant="plain"
                  className="sort-direction-btn"
                  onClick={() => filterOpts.onSortDirectionChange?.()}
                >
                  <i
                    className={`bx ${
                      filterOpts.sortDirection === "asc"
                        ? "bx-up-arrow-alt"
                        : "bx-down-arrow-alt"
                    }`}
                  ></i>
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const PanelHeader = React.memo(PanelHeaderComponent);
