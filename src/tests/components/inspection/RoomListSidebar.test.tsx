import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { RoomListSidebar } from "@components/Inspection/RoomListSidebar";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";

const makeRoom = (
  name: string,
  condition: ConditionRating = ConditionRating.NA,
  itemConditions: ConditionRating[] = []
): IInspectionRoom => ({
  name,
  condition,
  notes: { text: "" },
  items: itemConditions.length
    ? itemConditions.map((c, i) => ({
        name: `Item ${i + 1}`,
        condition: c,
      }))
    : [
        { name: "Walls", condition: ConditionRating.NA },
        { name: "Floors", condition: ConditionRating.NA },
      ],
  media: [],
});

const mockRooms: IInspectionRoom[] = [
  makeRoom("Living Room", ConditionRating.GOOD, [
    ConditionRating.GOOD,
    ConditionRating.FAIR,
  ]),
  makeRoom("Kitchen", ConditionRating.EXCELLENT, [
    ConditionRating.EXCELLENT,
    ConditionRating.GOOD,
  ]),
  makeRoom("Bathroom"),
  makeRoom("Bedroom"),
];

describe("RoomListSidebar", () => {
  const onSelect = jest.fn();

  beforeEach(() => {
    onSelect.mockClear();
  });

  it("renders all room names", () => {
    render(
      <RoomListSidebar rooms={mockRooms} activeIndex={0} onSelect={onSelect} />
    );

    expect(screen.getByText("Living Room")).toBeInTheDocument();
    expect(screen.getByText("Kitchen")).toBeInTheDocument();
    expect(screen.getByText("Bathroom")).toBeInTheDocument();
    expect(screen.getByText("Bedroom")).toBeInTheDocument();
  });

  it("shows the completion count in the header", () => {
    render(
      <RoomListSidebar rooms={mockRooms} activeIndex={0} onSelect={onSelect} />
    );

    expect(screen.getByText("2/4")).toBeInTheDocument();
  });

  it("shows 'Not started' for rooms with no ratings", () => {
    render(
      <RoomListSidebar rooms={mockRooms} activeIndex={0} onSelect={onSelect} />
    );

    const statuses = screen.getAllByText("Not started");
    expect(statuses).toHaveLength(2);
  });

  it("calls onSelect with correct index when a room is clicked", () => {
    render(
      <RoomListSidebar rooms={mockRooms} activeIndex={0} onSelect={onSelect} />
    );

    screen.getByText("Kitchen").closest("button")?.click();
    expect(onSelect).toHaveBeenCalledWith(1);
  });

  it("applies active class to the selected room", () => {
    render(
      <RoomListSidebar rooms={mockRooms} activeIndex={1} onSelect={onSelect} />
    );

    const kitchenBtn = screen.getByText("Kitchen").closest("button");
    expect(kitchenBtn?.className).toContain("--active");
  });

  it("applies done class to completed rooms", () => {
    render(
      <RoomListSidebar rooms={mockRooms} activeIndex={2} onSelect={onSelect} />
    );

    const livingBtn = screen.getByText("Living Room").closest("button");
    expect(livingBtn?.className).toContain("--done");
  });
});
