import React from "react";
import "@testing-library/jest-dom";
import { PanelHeader } from "@components/Panel";
import { fireEvent, render, screen } from "@testing-library/react";

// Mock scrollIntoView for Select component
Element.prototype.scrollIntoView = jest.fn();

describe("Panel Components", () => {
  describe("PanelHeader", () => {
    it("should render custom header title component", () => {
      render(
        <PanelHeader
          headerTitleComponent={<div>Custom Component</div>}
          header={{ title: "Should be overridden" }}
        />
      );

      expect(screen.getByText("Custom Component")).toBeInTheDocument();
      expect(
        screen.queryByText("Should be overridden")
      ).not.toBeInTheDocument();
    });

    it("should call onChange when search input changes", () => {
      const onChange = jest.fn();
      render(
        <PanelHeader
          header={{ title: "Title" }}
          searchOpts={{
            isVisible: true,
            value: "",
            onChange,
          }}
        />
      );

      const searchInput = screen.getByPlaceholderText("Search...");
      fireEvent.change(searchInput, { target: { value: "test query" } });

      expect(onChange).toHaveBeenCalled();
    });

    it("should not render search when isVisible is false", () => {
      render(
        <PanelHeader
          header={{ title: "Title" }}
          searchOpts={{
            isVisible: false,
            value: "",
          }}
        />
      );

      expect(
        screen.queryByPlaceholderText("Search...")
      ).not.toBeInTheDocument();
    });

    it("should not render filter when isVisible is false", () => {
      render(
        <PanelHeader
          header={{ title: "Title" }}
          filterOpts={{
            isVisible: false,
            value: "",
            options: [{ label: "All", value: "" }],
            onFilterChange: jest.fn(),
          }}
        />
      );

      expect(document.querySelector("#filter-select")).not.toBeInTheDocument();
    });

    it("should not render filter when options array is empty", () => {
      render(
        <PanelHeader
          header={{ title: "Title" }}
          filterOpts={{
            isVisible: true,
            value: "",
            options: [],
            onFilterChange: jest.fn(),
          }}
        />
      );

      expect(document.querySelector("#filter-select")).not.toBeInTheDocument();
    });

    it("should not render sort direction button initially", () => {
      const onFilterChange = jest.fn();
      const onSortDirectionChange = jest.fn();

      render(
        <PanelHeader
          header={{ title: "Title" }}
          filterOpts={{
            isVisible: true,
            value: "",
            sortDirection: "asc",
            options: [{ label: "Name", value: "name" }],
            onFilterChange,
            onSortDirectionChange,
          }}
        />
      );

      // Sort button should not be visible until filter is changed (internal state _sortBy is empty)
      expect(
        document.querySelector(".sort-direction-btn")
      ).not.toBeInTheDocument();
    });

    it("should not render menu div when neither search nor filter is visible", () => {
      const { container } = render(
        <PanelHeader
          header={{ title: "Title" }}
          searchOpts={null}
          filterOpts={null}
        />
      );

      const menu = container.querySelector(".panel-header__menu");
      expect(menu).not.toBeInTheDocument();
    });
  });
});
