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
  notes: "Minor scuff on counter",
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
    onCameraClick: jest.fn(),
    onUploadClick: jest.fn(),
    onPhotoRemove: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the room name in the header", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("Kitchen")).toBeInTheDocument();
  });

  it("displays the room counter", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
  });

  it("renders all item names", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("Appliances")).toBeInTheDocument();
    expect(screen.getByText("Countertops")).toBeInTheDocument();
    expect(screen.getByText("Cabinets")).toBeInTheDocument();
  });

  it("renders notes label", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("Room Notes")).toBeInTheDocument();
  });

  it("renders photos label with count", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByText("Photos (1)")).toBeInTheDocument();
  });

  it("disables prev button on first room", () => {
    render(<RoomDetailCard {...defaultProps} index={0} />);
    const prevBtn = screen.getByLabelText("Previous room");
    expect(prevBtn).toBeDisabled();
  });

  it("disables next button on last room", () => {
    render(<RoomDetailCard {...defaultProps} index={3} />);
    const nextBtn = screen.getByLabelText("Next room");
    expect(nextBtn).toBeDisabled();
  });

  it("enables both nav buttons for middle rooms", () => {
    render(<RoomDetailCard {...defaultProps} />);
    expect(screen.getByLabelText("Previous room")).not.toBeDisabled();
    expect(screen.getByLabelText("Next room")).not.toBeDisabled();
  });

  describe("read-only mode", () => {
    it("renders condition badges instead of dropdowns", () => {
      render(<RoomDetailCard {...defaultProps} readOnly />);
      // Room condition "Good" + item "Cabinets: Good" = 2 instances
      expect(screen.getAllByText("Good").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Excellent").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Fair").length).toBeGreaterThanOrEqual(1);
    });

    it("renders notes as plain text", () => {
      render(<RoomDetailCard {...defaultProps} readOnly />);
      expect(screen.getByText("Minor scuff on counter")).toBeInTheDocument();
    });

    it("shows 'No notes' when notes are empty", () => {
      const emptyNotesRoom = { ...mockRoom, notes: "" };
      render(
        <RoomDetailCard {...defaultProps} room={emptyNotesRoom} readOnly />
      );
      expect(screen.getByText("No notes")).toBeInTheDocument();
    });

    it("does not render capture/upload buttons", () => {
      render(<RoomDetailCard {...defaultProps} readOnly />);
      expect(screen.queryByText("Capture")).not.toBeInTheDocument();
      expect(screen.queryByText("Upload")).not.toBeInTheDocument();
    });

    it("does not render photo remove buttons", () => {
      render(<RoomDetailCard {...defaultProps} readOnly />);
      expect(screen.queryByLabelText("Remove photo 1")).not.toBeInTheDocument();
    });
  });

  describe("edit mode", () => {
    it("renders capture and upload buttons", () => {
      render(<RoomDetailCard {...defaultProps} />);
      expect(screen.getByText("Capture")).toBeInTheDocument();
      expect(screen.getByText("Upload")).toBeInTheDocument();
    });

    it("renders photo remove button", () => {
      render(<RoomDetailCard {...defaultProps} />);
      expect(screen.getByLabelText("Remove photo 1")).toBeInTheDocument();
    });

    it("calls onCameraClick when capture is clicked", () => {
      render(<RoomDetailCard {...defaultProps} />);
      screen.getByText("Capture").closest("button")?.click();
      expect(defaultProps.onCameraClick).toHaveBeenCalledTimes(1);
    });

    it("calls onPhotoRemove with correct index", () => {
      render(<RoomDetailCard {...defaultProps} />);
      screen.getByLabelText("Remove photo 1").click();
      expect(defaultProps.onPhotoRemove).toHaveBeenCalledWith(0);
    });
  });
});
