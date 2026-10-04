"use client";
import React from "react";
import { Select } from "antd";

export interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface MultiSelectProps {
  id: string;
  name: string;
  value: string[];
  onChange: (value: string[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  maxValues?: number;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  id,
  value,
  onChange,
  options,
  placeholder = "Select options",
  disabled = false,
  className = "",
  maxValues,
}) => {
  const antdOptions = options.map((opt) => ({
    label: opt.label,
    value: opt.value,
    disabled: opt.disabled,
  }));

  return (
    <Select
      id={id}
      mode="multiple"
      value={value || []}
      onChange={onChange}
      options={antdOptions}
      placeholder={placeholder}
      disabled={disabled}
      showSearch
      filterOption
      // borderless drops antd's own border/background/hover/focus styling so
      // .multi-select (_select.scss) fully owns the look in both themes
      variant="borderless"
      className={`multi-select ${className}`.trim()}
      popupClassName="multi-select__dropdown"
      optionFilterProp="label"
      maxCount={maxValues}
    />
  );
};
