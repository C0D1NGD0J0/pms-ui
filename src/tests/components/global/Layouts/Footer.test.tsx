import { Footer } from "@components/Layouts/Footer";
import { render, screen } from "@tests/utils/test-utils";

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      nonDiscrimination:
        "We support equal and fair access to housing for all applicants and residents.",
      terms: "Terms of Service",
      privacy: "Privacy Policy",
    };
    return map[key] ?? key;
  },
}));

describe("Footer Component", () => {
  it("renders footer with copyright text", () => {
    render(<Footer />);

    expect(
      screen.getByText(
        `© ${new Date().getFullYear()} Property Management Application`
      )
    ).toBeInTheDocument();
  });

  it("renders as footer element", () => {
    const { container } = render(<Footer />);

    const footer = container.querySelector("footer");
    expect(footer).toBeInTheDocument();
    expect(footer).toHaveClass("footer");
  });

  it("has correct structure", () => {
    const { container } = render(<Footer />);

    const footer = container.querySelector("footer.footer");
    const paragraph = footer?.querySelector("p");

    expect(footer).toBeInTheDocument();
    expect(paragraph).toBeInTheDocument();
    expect(paragraph).toHaveTextContent(
      `© ${new Date().getFullYear()} Property Management Application`
    );
  });

  it("renders the non-discrimination notice", () => {
    render(<Footer />);

    expect(
      screen.getByText(
        /equal and fair access to housing for all applicants and residents/i
      )
    ).toBeInTheDocument();
  });

  it("links to the terms and privacy pages in a new tab", () => {
    render(<Footer />);

    const terms = screen.getByRole("link", { name: "Terms of Service" });
    const privacy = screen.getByRole("link", { name: "Privacy Policy" });

    expect(terms).toHaveAttribute("href", "/terms");
    expect(terms).toHaveAttribute("target", "_blank");
    expect(terms).toHaveAttribute("rel", "noopener noreferrer");
    expect(privacy).toHaveAttribute("href", "/privacy");
    expect(privacy).toHaveAttribute("target", "_blank");
  });

  it("matches snapshot", () => {
    const { container } = render(<Footer />);
    expect(container.firstChild).toMatchSnapshot();
  });
});
