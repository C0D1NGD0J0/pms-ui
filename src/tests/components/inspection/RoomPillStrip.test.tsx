import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { RoomPillStrip } from "@components/Inspection/RoomPillStrip";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";

const makeRoom = (
  name: string,
  condition: ConditionRating = ConditionRating.NA
): IInspectionRoom => ({
  name,
  condition,
  notes: { text: "" },
  items: [{ name: "Walls", condition }],
  media: [],
});

const mockRooms: IInspectionRoom[] = [
  makeRoom("Living Room", ConditionRating.GOOD),
  makeRoom("Kitchen", ConditionRating.EXCELLENT),
  makeRoom("Bathroom"),
  makeRoom("Bedroom"),
];

describe("RoomPillStrip", () => {
  const onSelect = jest.fn();

  beforeEach(() => {
    onSelect.mockClear();
  });

  it("displays the progress count", () => {
    render(
      <RoomPillStrip rooms={mockRooms} activeIndex={2} onSelect={onSelect} />
    );

    expect(screen.getByText("2/4 complete")).toBeInTheDocument();
  });

  it("calls onSelect with the correct index when a pill is clicked", () => {
    render(
      <RoomPillStrip rooms={mockRooms} activeIndex={0} onSelect={onSelect} />
    );

    const pills = screen.getAllByRole("button");
    pills[2].click();
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("renders the progress bar", () => {
    const { container } = render(
      <RoomPillStrip rooms={mockRooms} activeIndex={0} onSelect={onSelect} />
    );

    const fill = container.querySelector(
      ".inspection-pill-strip__progress-fill"
    );
    expect(fill).toBeInTheDocument();
    expect(fill?.getAttribute("style")).toContain("width: 50%");
  });
});
