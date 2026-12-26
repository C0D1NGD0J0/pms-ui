"use client";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements/Button";
import React, {
  KeyboardEvent,
  ChangeEvent,
  useCallback,
  FocusEvent,
  forwardRef,
  useEffect,
  useState,
  useMemo,
  useRef,
} from "react";

export interface SelectOption {
  value: string;
  label: string;
  labelKey?: string;
  disabled?: boolean;
}

export interface SelectOptionGroup {
  label: string;
  labelKey?: string;
  options: SelectOption[];
}

interface SelectProps {
  id: string;
  name: string;
  options: SelectOption[];
  value: string;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  onBlur?: (e: FocusEvent<HTMLSelectElement>) => void;
  className?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  grouped?: boolean;
  groupedOptions?: SelectOptionGroup[];
  searchable?: boolean;
  searchPlaceholder?: string;
}

// Interface for the new modern select functionality
interface ModernSelectProps extends Omit<SelectProps, "onChange"> {
  onChange: (value: string | ChangeEvent<HTMLSelectElement>) => void;
}

const SelectComponent = forwardRef<
  HTMLButtonElement,
  SelectProps | ModernSelectProps
>((props, ref) => {
  const {
    id,
    name,
    options,
    value,
    onChange,
    onBlur,
    className = "",
    placeholder = "Select an option",
    required = false,
    disabled = false,
    ariaLabel,
    ariaDescribedBy,
    grouped = false,
    groupedOptions = [],
    searchable = false,
    searchPlaceholder = "Search...",
  } = props;

  const t = useTranslations();

  const resolveLabel = useCallback(
    (option: SelectOption) => {
      if (option.labelKey) return t(option.labelKey);
      return option.label ?? option.value;
    },
    [t]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [isTouched, setIsTouched] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<(HTMLLIElement | null)[]>([]);

  // Flatten grouped options for easier access
  const flatOptions = useMemo(() => {
    if (grouped && groupedOptions.length > 0) {
      return groupedOptions.flatMap((group) => group.options);
    }
    return options;
  }, [grouped, groupedOptions, options]);

  // Filter options if searchable
  const filteredOptions = useMemo(() => {
    if (!searchable || !searchTerm) return flatOptions;
    return flatOptions.filter((option) =>
      resolveLabel(option).toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchable, searchTerm, flatOptions]);

  // Find selected option - memoized to prevent recalculation on every render
  const selectedOption = useMemo(
    () => flatOptions?.find((option) => option.value === value),
    [flatOptions, value]
  );
  const selectedLabel = selectedOption
    ? resolveLabel(selectedOption)
    : placeholder;
  const handleValueChange = useCallback(
    (newValue: string) => {
      // Always create a synthetic event with the correct value
      const syntheticEvent = {
        target: { value: newValue, name },
        currentTarget: { value: newValue, name },
      } as ChangeEvent<HTMLSelectElement>;

      // Pass the synthetic event to onChange handler
      onChange(syntheticEvent);
    },
    [onChange, name]
  );

  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node) &&
        listRef.current &&
        !listRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setFocusedIndex(-1);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;

      switch (e.key) {
        case "Enter":
        case " ":
          e.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
            setFocusedIndex(0);
          } else if (focusedIndex >= 0) {
            const selectedOption = filteredOptions[focusedIndex];
            if (selectedOption && !selectedOption.disabled) {
              handleValueChange(selectedOption.value);
              setIsOpen(false);
              setFocusedIndex(-1);
              triggerRef.current?.focus();
            }
          }
          break;

        case "ArrowDown":
          e.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
            setFocusedIndex(0);
          } else {
            const nextIndex = Math.min(
              focusedIndex + 1,
              filteredOptions.length - 1
            );
            setFocusedIndex(nextIndex);
          }
          break;

        case "ArrowUp":
          e.preventDefault();
          if (isOpen) {
            const prevIndex = Math.max(focusedIndex - 1, 0);
            setFocusedIndex(prevIndex);
          }
          break;

        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          setFocusedIndex(-1);
          triggerRef.current?.focus();
          break;

        case "Tab":
          setIsOpen(false);
          setFocusedIndex(-1);
          break;

        default:
          if (e.key.length === 1 && isOpen) {
            const typedChar = e.key.toLowerCase();
            const matchingIndex = filteredOptions.findIndex(
              (option, index) =>
                index > focusedIndex &&
                resolveLabel(option).toLowerCase().startsWith(typedChar) &&
                !option.disabled
            );

            if (matchingIndex >= 0) {
              setFocusedIndex(matchingIndex);
            }
          }
          break;
      }
    },
    [isOpen, focusedIndex, filteredOptions, handleValueChange, disabled]
  );

  // Handle option click
  const handleOptionClick = (option: SelectOption) => {
    if (option.disabled) return;

    handleValueChange(option.value);
    setIsOpen(false);
    setFocusedIndex(-1);
    triggerRef.current?.focus();
  };

  // Handle trigger click
  const handleTriggerClick = () => {
    if (disabled) return;

    setIsOpen(!isOpen);
    setFocusedIndex(isOpen ? -1 : 0);
  };

  // Handle blur
  const handleBlur = () => {
    setIsTouched(true);
    if (onBlur) {
      // Create synthetic event for legacy compatibility
      const syntheticEvent = {
        target: { value, name },
        currentTarget: { value, name },
      } as FocusEvent<HTMLSelectElement>;
      onBlur(syntheticEvent);
    }
  };

  // Focus management for options
  useEffect(() => {
    if (isOpen && focusedIndex >= 0 && optionRefs.current[focusedIndex]) {
      optionRefs.current[focusedIndex]?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [focusedIndex, isOpen]);

  const selectClasses = [
    "custom-select-wrapper",
    isTouched ? "touched" : "untouched",
    isOpen ? "open" : "closed",
    disabled ? "disabled" : "",
    value ? "has-value" : "no-value",
    required && !value && isTouched ? "invalid" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={selectClasses}>
      <Button
        variant="plain"
        ref={(el) => {
          triggerRef.current = el;
          if (typeof ref === "function") {
            ref(el);
          } else if (ref) {
            ref.current = el;
          }
        }}
        id={id}
        type="button"
        className="select-trigger"
        onClick={handleTriggerClick}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={ariaLabel ? undefined : `${id}-label`}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
      >
        <span className="select-value">{selectedLabel}</span>
        <span className="select-arrow" aria-hidden="true">
          {disabled ? (
            <Icon name="bx-lock-alt" />
          ) : (
            <i
              className={`bx ${isOpen ? "bx-chevron-up" : "bx-chevron-down"}`}
            ></i>
          )}
        </span>
      </Button>

      {isOpen && (
        <ul
          ref={listRef}
          className="select-options"
          role="listbox"
          aria-labelledby={`${id}-label`}
          tabIndex={-1}
        >
          {searchable && (
            <li className="select-search">
              <input
                type="text"
                className="form-input"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                autoFocus
              />
            </li>
          )}
          {grouped && groupedOptions.length > 0
            ? // Render grouped options with headers
              (() => {
                let flatIndex = 0;
                return groupedOptions.map((group, groupIndex) => {
                  const filteredGroupOptions = group.options.filter((opt) =>
                    filteredOptions.some((fOpt) => fOpt.value === opt.value)
                  );
                  if (filteredGroupOptions.length === 0) return null;
                  return (
                    <React.Fragment key={`group-${groupIndex}`}>
                      <li
                        className="select-option-group-label"
                        role="presentation"
                      >
                        {group.label}
                      </li>
                      {filteredGroupOptions.map((option) => {
                        const currentIndex = flatIndex++;
                        return (
                          <li
                            key={`${option.value}_${currentIndex}`}
                            ref={(el) => {
                              optionRefs.current[currentIndex] = el;
                            }}
                            className={`select-option ${
                              currentIndex === focusedIndex ? "focused" : ""
                            } ${option.value === value ? "selected" : ""} ${
                              option.disabled ? "disabled" : ""
                            }`}
                            role="option"
                            aria-selected={option.value === value}
                            aria-disabled={option.disabled}
                            onClick={() => handleOptionClick(option)}
                            onMouseEnter={() =>
                              !option.disabled && setFocusedIndex(currentIndex)
                            }
                          >
                            {resolveLabel(option)}
                          </li>
                        );
                      })}
                    </React.Fragment>
                  );
                });
              })()
            : // Render regular options
              filteredOptions?.map((option, index) => (
                <li
                  key={`$${option.value}_${index}`}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  className={`select-option ${
                    index === focusedIndex ? "focused" : ""
                  } ${option.value === value ? "selected" : ""} ${
                    option.disabled ? "disabled" : ""
                  }`}
                  role="option"
                  aria-selected={option.value === value}
                  aria-disabled={option.disabled}
                  onClick={() => handleOptionClick(option)}
                  onMouseEnter={() =>
                    !option.disabled && setFocusedIndex(index)
                  }
                >
                  {resolveLabel(option)}
                </li>
              ))}
        </ul>
      )}

      {/* Hidden input for form submission */}
      <input type="hidden" name={name} value={value} required={required} />
    </div>
  );
});

SelectComponent.displayName = "Select";

// Export the memoized version of the component
export const Select = React.memo(SelectComponent);
Select.displayName = "Select";
