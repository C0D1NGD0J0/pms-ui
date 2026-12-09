import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { RoomDetailCard } from "@components/Inspection/RoomDetailCard";
import {
  InspectionMediaStatus,
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";

const mockRoom: IInspectionRoom = {
  name: "Kitchen",
  condition: ConditionRating.GOOD,
  notes: { text: "Minor scuff on counter" },
  items: [
    { name: "Appliances", condition: ConditionRating.EXCELLENT },
    { name: "Countertops", condition: ConditionRating.FAIR },
    { name: "Cabinets", condition: ConditionRating.GOOD },
  ],
  media: [
    {
      url: "https://example.com/photo1.jpg",
      status: InspectionMediaStatus.ACTIVE,
      uploadedAt: "2026-07-20T10:00:00Z",
      uploadedBy: "user1",
    },
  ],
};

describe("RoomDetailCard", () => {
  const defaultProps = {
    room: mockRoom,
    index: 1,
    total: 4,
    onPrev: jest.fn(),
    onNext: jest.fn(),
    onRoomConditionChange: jest.fn(),
    onItemConditionChange: jest.fn(),
    onNotesChange: jest.fn(),
    onFilesChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders navigation with correct index", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
  });

  it("disables prev when index is 0", () => {
    render(<RoomDetailCard {...defaultProps} index={0} />);
    const prevBtn = screen.getByLabelText("Previous room");
    expect(prevBtn).toBeDisabled();
  });

  it("disables next when at last room", () => {
    render(<RoomDetailCard {...defaultProps} index={3} />);
    const nextBtn = screen.getByLabelText("Next room");
    expect(nextBtn).toBeDisabled();
  });

  it("renders media label with count", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("Media (1)")).toBeInTheDocument();
  });

  describe("read-only mode", () => {
    it("renders notes as text", () => {
      render(<RoomDetailCard {...defaultProps} readOnly />);
      expect(screen.getByText("Minor scuff on counter")).toBeInTheDocument();
    });

    it("does not render media toggle in read-only mode without media", () => {
      const noMediaRoom = { ...mockRoom, media: [] };
      render(<RoomDetailCard {...defaultProps} room={noMediaRoom} readOnly />);
      expect(screen.queryByText(/^Media/)).not.toBeInTheDocument();
    });
  });
});
