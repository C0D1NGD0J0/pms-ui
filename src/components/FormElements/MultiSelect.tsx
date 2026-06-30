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
      className={className}
      style={{ width: "100%" }}
      size="large"
      optionFilterProp="label"
      maxCount={maxValues}
    />
  );
};
