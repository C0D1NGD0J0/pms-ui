import "@testing-library/jest-dom";
import React from "react";
import { Breadcrumb } from "@components/Breadcrumb";
import { render, screen } from "@testing-library/react";

let mockPathname = "/";
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

const renderedLinks = () =>
  screen.getAllByRole("link").map((link) => link.getAttribute("href"));

describe("Breadcrumb (generated from the URL)", () => {
  it("never links the bare section root, which has no page", () => {
    mockPathname = "/properties/MMQHHVX09JJT/new";
    render(<Breadcrumb />);

    expect(renderedLinks()).toEqual(["/dashboard", "/properties/MMQHHVX09JJT"]);
    expect(screen.getByText("New")).toBeInTheDocument();
  });

  it("does not link /users/{cuid} or /client/{cuid}, which have no page", () => {
    mockPathname = "/users/MMQHHVX09JJT/staff/IRAOW2Z2E6WP";
    render(<Breadcrumb />);

    expect(renderedLinks()).toEqual([
      "/dashboard",
      "/users/MMQHHVX09JJT/staff",
    ]);
  });

  it("does not link the current page", () => {
    mockPathname = "/payments/MMQHHVX09JJT";
    render(<Breadcrumb />);

    expect(renderedLinks()).toEqual(["/dashboard"]);
  });

  it("uses the items passed in instead of the URL", () => {
    mockPathname = "/properties/MMQHHVX09JJT";
    render(
      <Breadcrumb
        items={[
          { title: "Dashboard", href: "/dashboard" },
          { title: "Unit 101" },
        ]}
      />
    );

    expect(renderedLinks()).toEqual(["/dashboard"]);
  });
});
