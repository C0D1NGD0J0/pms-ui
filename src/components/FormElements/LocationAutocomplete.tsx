"use client";
import { Icon } from "@components/Icon";
import { useDebounce } from "@hooks/useDebounce";
import React, { ChangeEvent, useEffect, useState, useRef } from "react";

import { AuthIconInput } from "./AuthIconInput";

interface LocationAutocompleteProps {
  label: string;
  icon: string;
  placeholder: string;
  name: string;
  value: string;
  onChange: (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: string
  ) => void;
  error?: string;
  hint?: React.ReactNode;
}

export function LocationAutocomplete({
  label,
  icon,
  placeholder,
  name,
  value,
  onChange,
  error,
  hint,
}: LocationAutocompleteProps) {
  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(inputValue, 200);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (q.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    let isStale = false;
    const loadSuggestions = async () => {
      try {
        // The city list is ~8 MB, so it is only downloaded once someone searches
        const { Country, State, City } = await import("country-state-city");
        if (isStale) return;
        const results = City.getAllCities()
          .filter((c) => c.name.toLowerCase().startsWith(q))
          .slice(0, 8)
          .map((c) => {
            const state = State.getStateByCodeAndCountry(
              c.stateCode,
              c.countryCode
            );
            const country = Country.getCountryByCode(c.countryCode);
            return [c.name, state?.name, country?.name]
              .filter(Boolean)
              .join(", ");
          });
        setSuggestions(results);
        setOpen(results.length > 0);
      } catch {
        // Suggestions are optional: the field still accepts typed text
        if (!isStale) setOpen(false);
      }
    };
    void loadSuggestions();

    return () => {
      isStale = true;
    };
  }, [debouncedQuery]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    onChange(e.target.value, name);
  };

  const handleSelect = (label: string) => {
    setInputValue(label);
    setSuggestions([]);
    setOpen(false);
    onChange(label, name);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="location-autocomplete" ref={containerRef}>
      <AuthIconInput
        label={label}
        type="text"
        icon={icon}
        placeholder={placeholder}
        name={name}
        value={inputValue}
        onChange={handleInputChange}
        error={error}
        hint={hint}
        autoComplete="off"
      />
      {open && (
        <ul
          className="location-autocomplete__dropdown"
          role="listbox"
          aria-label="Location suggestions"
        >
          {suggestions.map((suggestion, i) => (
            <li
              key={i}
              role="option"
              aria-selected={false}
              className="location-autocomplete__option"
              onMouseDown={() => handleSelect(suggestion)}
            >
              <Icon
                name="bx-map-pin"
                className="location-autocomplete__option-icon"
              />
              {suggestion}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
