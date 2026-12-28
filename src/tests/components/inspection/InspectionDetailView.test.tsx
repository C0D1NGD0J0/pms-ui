import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

jest.mock("@components/PageElements", () => ({
  PageHeader: ({ headerBtn }: { headerBtn?: React.ReactNode }) => (
    <div data-testid="page-header">{headerBtn}</div>
  ),
}));

jest.mock(
  "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/hooks/forms",
  () => ({
    useInspectionReviewForm: () => ({
      reviewForm: {
        values: {},
        errors: {},
        setFieldValue: jest.fn(),
        isTouched: () => false,
        getInputProps: () => ({}),
      },
      rejectForm: {
        values: {},
        errors: {},
        setFieldValue: jest.fn(),
        isTouched: () => false,
        getInputProps: () => ({}),
      },
      isReviewing: false,
      isApproving: false,
      isRejecting: false,
      hasRefund: false,
      depositMaxCents: 0,
    }),
  })
);

const mockPromptUpgrade = jest.fn();
const mockAIAccess = {
  included: true,
  locked: false,
  visible: true,
  promptUpgrade: mockPromptUpgrade,
};
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: () => mockAIAccess,
}));

import { InspectionDetailView } from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/view";

const room = {
  name: "Living Room",
  condition: ConditionRating.GOOD,
  items: [{ name: "Floors", condition: ConditionRating.GOOD }],
  media: [],
};

const inspection = {
  iuid: "ins-001",
  cuid: "client-1",
  type: InspectionType.MOVE_IN,
  status: InspectionStatus.SUBMITTED,
  rooms: [room],
  media: [],
  notes: [],
  createdAt: "2026-07-01T00:00:00Z",
  updatedAt: "2026-07-15T00:00:00Z",
} as unknown as IInspection;

const handleRunAIAnalysis = jest.fn();

const renderView = () =>
  render(
    <InspectionDetailView
      {...({
        cuid: "client-1",
        iuid: "ins-001",
        inspection,
        activeRoom: room,
        activeRoomIndex: 0,
        roomsCount: 1,
        itemsRated: 1,
        timelineItems: [],
        canEdit: false,
        canCancel: false,
        canReview: false,
        canApprove: false,
        canReject: false,
        isPendingTenantResponse: false,
        canGenerateReport: false,
        canRunAIAnalysis: true,
        hasReport: false,
        isGeneratingReport: false,
        isRunningAIAnalysis: false,
        handleRunAIAnalysis,
        handleBack: jest.fn(),
        handleEdit: jest.fn(),
        handleCancel: jest.fn(),
        isCancelling: false,
        handleSelectRoom: jest.fn(),
        handlePrev: jest.fn(),
        handleNext: jest.fn(),
        handleGenerateReport: jest.fn(),
        handleAddNote: jest.fn(),
        isAddingNote: false,
        ExternalLinkModal: null,
      } as React.ComponentProps<typeof InspectionDetailView>)}
    />
  );

const aiButton = () => screen.queryByRole("button", { name: /AI Analysis/ });

describe("InspectionDetailView — AI analysis plan gating", () => {
  afterEach(() => {
    Object.assign(mockAIAccess, {
      included: true,
      locked: false,
      visible: true,
    });
    jest.clearAllMocks();
  });

  it("runs the analysis when the plan includes it", () => {
    renderView();

    fireEvent.click(aiButton()!);
    expect(handleRunAIAnalysis).toHaveBeenCalled();
  });

  it("hides the AI Analysis button from non-admins when the plan lacks it", () => {
    Object.assign(mockAIAccess, {
      included: false,
      locked: false,
      visible: false,
    });
    renderView();

    expect(aiButton()).not.toBeInTheDocument();
  });

  it("locks the AI Analysis button for admins and prompts an upgrade", () => {
    Object.assign(mockAIAccess, {
      included: false,
      locked: true,
      visible: true,
    });
    renderView();

    const button = aiButton()!;
    expect(button.querySelector(".bx-lock-alt")).toBeInTheDocument();
    fireEvent.click(button);
    expect(mockPromptUpgrade).toHaveBeenCalled();
    expect(handleRunAIAnalysis).not.toHaveBeenCalled();
  });
});
