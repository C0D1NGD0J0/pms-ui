import React from "react";
import { render } from "@testing-library/react";
import {
  DEFAULT_COLOR_ARRAY,
  LineChartComponent,
  HorizontalBarChart,
  VerticalBarChart,
  DonutChart,
} from "@components/Charts";

// ResponsiveContainer measures its parent, which is 0×0 in jsdom — give charts a fixed size
jest.mock("recharts", () => {
  const actual = jest.requireActual("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) =>
      React.cloneElement(children, { width: 400, height: 250 } as any),
  };
});

const data = [
  { name: "Occupied", value: 12 },
  { name: "Vacant", value: 5 },
  { name: "Maintenance", value: 3 },
];

describe("Charts", () => {
  beforeAll(() => {
    // recharts reads layout from SVG APIs jsdom doesn't implement
    (window as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  describe("DonutChart", () => {
    it("shows the sum of values in the centre", () => {
      const { container } = render(<DonutChart data={data} />);
      expect(container.querySelector(".donut-center")).toHaveTextContent("20");
    });

    it("sums a custom value key", () => {
      const { container } = render(
        <DonutChart
          data={[
            { name: "A", value: 0, count: 4 },
            { name: "B", value: 0, count: 6 },
          ]}
          valueKey="count"
        />
      );
      expect(container.querySelector(".donut-center")).toHaveTextContent("10");
    });

    it("hides the centre total when showTotal is false", () => {
      const { container } = render(
        <DonutChart data={data} showTotal={false} />
      );
      expect(container.querySelector(".donut-center")).toBeNull();
    });

    it("renders an svg chart for each dataset", () => {
      const { container } = render(<DonutChart data={data} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
    });

    it("renders a zero total for empty data", () => {
      const { container } = render(<DonutChart data={[]} />);
      expect(container.querySelector(".donut-center")).toHaveTextContent("0");
    });
  });

  describe("bar charts", () => {
    it.each([
      ["HorizontalBarChart", HorizontalBarChart],
      ["VerticalBarChart", VerticalBarChart],
    ] as const)("%s renders an svg surface", (_name, Chart) => {
      const { container } = render(<Chart data={data} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
    });
  });

  describe("LineChartComponent", () => {
    const series = [
      { name: "Jan", value: 0, collected: 900, overdue: 100 },
      { name: "Feb", value: 0, collected: 1100, overdue: 50 },
    ];

    it("draws one line per data key", () => {
      const { container } = render(
        <LineChartComponent
          data={series}
          dataKeys={["collected", "overdue"]}
          showLegend={false}
        />
      );
      expect(container.querySelectorAll(".recharts-line")).toHaveLength(2);
    });

    it("renders no lines when no data keys are given", () => {
      const { container } = render(
        <LineChartComponent data={series} dataKeys={[]} showLegend={false} />
      );
      expect(container.querySelector("svg")).toBeInTheDocument();
      expect(container.querySelectorAll(".recharts-line")).toHaveLength(0);
    });
  });

  it("exposes a non-empty default colour palette", () => {
    expect(DEFAULT_COLOR_ARRAY.length).toBeGreaterThan(0);
  });
});
