import React from "react";
import { render, screen } from "@testing-library/react";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

// ── Component mocks ───────────────────────────────────────────────────────────

jest.mock("@components/Icon", () => ({
  Icon: ({ name }: { name: string }) => <span data-testid={`icon-${name}`} />,
}));

jest.mock("@components/FormElements", () => ({
  Button: ({ label, onClick, disabled }: any) => (
    <button onClick={onClick} disabled={disabled}>
      {label}
    </button>
  ),
  RichTextArea: ({ value, onChange, placeholder }: any) => (
    <textarea value={value} onChange={onChange} placeholder={placeholder} />
  ),
  FormField: ({ children }: any) => <div>{children}</div>,
  FormLabel: ({ label }: any) => <label>{label}</label>,
}));

jest.mock("@components/PageElements", () => ({
  PageHeader: ({
    title,
    subtitle,
    withBreadcrumb,
    breadcrumbItems,
    headerBtn,
  }: any) => (
    <div data-testid="page-header">
      <h2>{title}</h2>
      {subtitle && <small>{subtitle}</small>}
      {withBreadcrumb && breadcrumbItems && (
        <nav data-testid="breadcrumb">
          {breadcrumbItems.map((item: any, i: number) => (
            <span key={i}>{item.title}</span>
          ))}
        </nav>
      )}
      {headerBtn && <div data-testid="header-btn">{headerBtn}</div>}
    </div>
  ),
}));

jest.mock("@components/Banner", () => ({
  Banner: ({ title, description, type }: any) => (
    <div data-testid={`banner-${type}`}>
      {title}
      {description && <span>{description}</span>}
    </div>
  ),
}));

jest.mock("@components/Panel", () => ({
  Panel: ({ children }: any) => <div data-testid="panel">{children}</div>,
}));

jest.mock("@components/Inspection", () => ({
  InspectionNotesPanel: ({ notes, onAddNote, isSubmitting }: any) => (
    <div data-testid="inspection-notes-panel" data-count={notes?.length ?? 0}>
      <button onClick={() => onAddNote("test note")} disabled={isSubmitting}>
        Add Note
      </button>
    </div>
  ),
  InspectionOverviewBar: ({
    roomsCount,
    itemsRated,
    overallConditionLabel,
    photosCount,
  }: any) => (
    <div data-testid="inspection-overview-bar">
      <span>{roomsCount}</span>
      <span>{itemsRated}</span>
      <span>{overallConditionLabel}</span>
      <span>{photosCount}</span>
    </div>
  ),
  InspectionInfoSidebar: ({ inspection }: any) => (
    <div data-testid="inspection-info-sidebar">{inspection?.iuid}</div>
  ),
  RoomListSidebar: ({ rooms, onSelect, readOnly }: any) => (
    <div data-testid="room-list-sidebar" data-readonly={readOnly}>
      {rooms.map((r: any, i: number) => (
        <button key={i} onClick={() => onSelect(i)}>
          {r.name}
        </button>
      ))}
    </div>
  ),
  RoomDetailCard: ({ room, index, total, readOnly, onPrev, onNext }: any) => (
    <div data-testid="room-detail-card" data-readonly={readOnly}>
      <span>{room?.name}</span>
      <span>
        {index} / {total}
      </span>
      <button onClick={onPrev}>Prev</button>
      <button onClick={onNext}>Next</button>
    </div>
  ),
  RoomPillStrip: ({ rooms, onSelect, extraPill }: any) => (
    <div data-testid="room-pill-strip">
      {rooms.map((r: any, i: number) => (
        <button key={i} onClick={() => onSelect(i)}>
          {r.name}
        </button>
      ))}
      {extraPill && (
        <button onClick={() => onSelect(rooms.length)}>
          {extraPill.label}
        </button>
      )}
    </div>
  ),
  INSPECTION_TYPE_LABELS: {
    move_in: "Move-In",
    move_out: "Move-Out",
    routine: "Routine",
  },
  CONDITION_STATUS_BADGE: {
    [ConditionRating.EXCELLENT]: { label: "Excellent" },
    [ConditionRating.GOOD]: { label: "Good" },
    [ConditionRating.FAIR]: { label: "Fair" },
    [ConditionRating.POOR]: { label: "Poor" },
    [ConditionRating.NA]: { label: "N/A" },
  },
  getOverallConditionLabel: (c: string | undefined) => c ?? "Not Rated",
  getPropertyTitle: () => "123 Main St",
  getUnitNumber: () => "1A",
}));

jest.mock("@utils/dateFormatter", () => ({
  formatDate: jest.fn((d: string) => d ?? ""),
}));

jest.mock("@mantine/form", () => ({
  useForm: () => ({
    values: { responseType: "acknowledge", disputeNotes: "" },
    errors: {},
    setFieldValue: jest.fn(),
    getInputProps: jest.fn(() => ({})),
    onSubmit: jest.fn(),
    reset: jest.fn(),
    validate: jest.fn(() => ({ hasErrors: false })),
  }),
}));

// ── Import components under test (after mocks are registered) ─────────────────

import { TenantInspectionDetailView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/view";
import { RoomNotesPanel } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/view/RoomNotesPanel";
import { InspectionPageShell } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/view/InspectionPageShell";

// ── Shared fixtures ────────────────────────────────────────────────────────────

const mockRoom = {
  name: "Living Room",
  condition: ConditionRating.GOOD,
  items: [{ name: "Floors", condition: ConditionRating.GOOD }],
  media: [],
};

const mockInspection: IInspection = {
  _id: "insp-1",
  iuid: "ins-001",
  cuid: "client-1",
  type: InspectionType.MOVE_IN,
  status: InspectionStatus.SCHEDULED,
  leaseId: "lease-1",
  propertyId: "prop-1",
  inspectorUid: "inspector-1",
  tenantId: "tenant-1",
  scheduledDate: "2026-08-01T10:00:00Z",
  rooms: [mockRoom],
  media: [],
  notes: [],
  createdBy: "admin-1",
  createdAt: "2026-07-01T00:00:00Z",
  updatedAt: "2026-07-15T00:00:00Z",
};

const mockDisputeForm: any = {
  values: { responseType: "acknowledge", disputeNotes: "" },
  errors: {},
  setFieldValue: jest.fn(),
  getInputProps: jest.fn(() => ({})),
  onSubmit: jest.fn(),
  reset: jest.fn(),
  validate: jest.fn(() => ({ hasErrors: false })),
};

const baseViewProps = {
  cuid: "client-1",
  uid: "tenant-uid",
  iuid: "ins-001",
  inspection: mockInspection,
  isLoading: false,
  isMobile: false,
  activeRoom: mockRoom,
  activeRoomIndex: 0,
  displayRooms: [mockRoom],
  rooms: [mockRoom],
  itemsRated: 3,
  totalPhotos: 2,
  timelineItems: [],
  canSubmit: true,
  roomsMissingNotes: [],
  roomsMissingPhotos: [],
  overallCondition: ConditionRating.GOOD,
  handleSelectRoom: jest.fn(),
  handlePrev: jest.fn(),
  handleNext: jest.fn(),
  handleBack: jest.fn(),
  handleRoomConditionChange: jest.fn(),
  handleItemConditionChange: jest.fn(),
  handleNotesChange: jest.fn(),
  handleFilesChange: jest.fn(),
  handleRemoveMedia: jest.fn(),
  handleSaveDraft: jest.fn(),
  handleSubmitMoveIn: jest.fn(),
  isSavingDraft: false,
  isSubmittingInspection: false,
  handleAddNote: jest.fn(),
  isAddingNote: false,
  disputeForm: mockDisputeForm,
  canSubmitResponse: true,
  handleSubmitResponse: jest.fn(),
  isSubmittingResponse: false,
};

// ─────────────────────────────────────────────────────────────────────────────
// InspectionPageShell
// ─────────────────────────────────────────────────────────────────────────────

describe("InspectionPageShell", () => {
  const defaultProps = {
    cuid: "client-1",
    uid: "tenant-uid",
    iuid: "ins-001",
    title: "Move-In Inspection",
    subtitle: "123 Main St · Unit 1A",
    isMobile: false,
    handleBack: jest.fn(),
  };

  beforeEach(() => jest.clearAllMocks());

  it("renders the page-container wrapper", () => {
    const { container } = render(
      <InspectionPageShell {...defaultProps}>
        <div>child content</div>
      </InspectionPageShell>
    );
    expect(container.querySelector(".page-container")).toBeInTheDocument();
  });

  it("renders PageHeader with the provided title and subtitle", () => {
    render(
      <InspectionPageShell {...defaultProps}>
        <div>child content</div>
      </InspectionPageShell>
    );
    expect(
      screen.getByRole("heading", { name: "Move-In Inspection" })
    ).toBeInTheDocument();
    expect(screen.getByText("123 Main St · Unit 1A")).toBeInTheDocument();
  });

  it("renders the Back button in the header actions", () => {
    render(
      <InspectionPageShell {...defaultProps}>
        <div />
      </InspectionPageShell>
    );
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
  });

  it("calls handleBack when Back button is clicked", () => {
    const handleBack = jest.fn();
    render(
      <InspectionPageShell {...defaultProps} handleBack={handleBack}>
        <div />
      </InspectionPageShell>
    );
    screen.getByRole("button", { name: "Back" }).click();
    expect(handleBack).toHaveBeenCalledTimes(1);
  });

  it("renders children content", () => {
    render(
      <InspectionPageShell {...defaultProps}>
        <p>child content</p>
      </InspectionPageShell>
    );
    expect(screen.getByText("child content")).toBeInTheDocument();
  });

  it("builds breadcrumbs with correct Dashboard / Inspections / #INS-{iuid} labels", () => {
    render(
      <InspectionPageShell {...defaultProps} isMobile={false}>
        <div />
      </InspectionPageShell>
    );
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Inspections")).toBeInTheDocument();
    expect(screen.getByText("#INS-ins-001")).toBeInTheDocument();
  });

  it("passes withBreadcrumb=true on desktop (isMobile false)", () => {
    render(
      <InspectionPageShell {...defaultProps} isMobile={false}>
        <div />
      </InspectionPageShell>
    );
    expect(screen.getByTestId("breadcrumb")).toBeInTheDocument();
  });

  it("hides breadcrumb on mobile (isMobile true)", () => {
    render(
      <InspectionPageShell {...defaultProps} isMobile={true}>
        <div />
      </InspectionPageShell>
    );
    expect(screen.queryByTestId("breadcrumb")).not.toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// RoomNotesPanel
// ─────────────────────────────────────────────────────────────────────────────

describe("RoomNotesPanel", () => {
  const onAddNote = jest.fn();

  beforeEach(() => jest.clearAllMocks());

  it("renders the notes header with title text", () => {
    render(
      <RoomNotesPanel
        inspection={mockInspection}
        onAddNote={onAddNote}
        isSubmitting={false}
      />
    );
    expect(screen.getByText("Notes")).toBeInTheDocument();
  });

  it("renders the notes icon", () => {
    render(
      <RoomNotesPanel
        inspection={mockInspection}
        onAddNote={onAddNote}
        isSubmitting={false}
      />
    );
    expect(screen.getByTestId("icon-bx-note")).toBeInTheDocument();
  });

  it("passes the notes array to InspectionNotesPanel", () => {
    const inspectionWithNotes: IInspection = {
      ...mockInspection,
      notes: [
        {
          authorId: "u-1",
          author: "Jane Tenant",
          note: "Scratch on door",
          timestamp: "2026-08-01T10:00:00Z",
        },
        {
          authorId: "u-2",
          author: "PM Bob",
          note: "Noted, will fix",
          timestamp: "2026-08-02T10:00:00Z",
        },
      ],
    };
    render(
      <RoomNotesPanel
        inspection={inspectionWithNotes}
        onAddNote={onAddNote}
        isSubmitting={false}
      />
    );
    const panel = screen.getByTestId("inspection-notes-panel");
    expect(panel).toHaveAttribute("data-count", "2");
  });

  it("passes an empty array when inspection.notes is undefined", () => {
    const noNotes: IInspection = { ...mockInspection, notes: undefined };
    render(
      <RoomNotesPanel
        inspection={noNotes}
        onAddNote={onAddNote}
        isSubmitting={false}
      />
    );
    const panel = screen.getByTestId("inspection-notes-panel");
    expect(panel).toHaveAttribute("data-count", "0");
  });

  it("passes onAddNote callback to InspectionNotesPanel", () => {
    render(
      <RoomNotesPanel
        inspection={mockInspection}
        onAddNote={onAddNote}
        isSubmitting={false}
      />
    );
    screen.getByRole("button", { name: "Add Note" }).click();
    expect(onAddNote).toHaveBeenCalledWith("test note");
  });

  it("disables add note button when isSubmitting is true", () => {
    render(
      <RoomNotesPanel
        inspection={mockInspection}
        onAddNote={onAddNote}
        isSubmitting={true}
      />
    );
    expect(screen.getByRole("button", { name: "Add Note" })).toBeDisabled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TenantInspectionDetailView — mode switcher
// ─────────────────────────────────────────────────────────────────────────────

describe("TenantInspectionDetailView", () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders FillModeView when mode is "move_in_fill"', () => {
    render(
      <TenantInspectionDetailView
        {...baseViewProps}
        mode="move_in_fill"
        inspection={{
          ...mockInspection,
          type: InspectionType.MOVE_IN,
          status: InspectionStatus.SCHEDULED,
        }}
      />
    );
    // FillModeView renders Save Draft and Submit Inspection buttons (desktop layout)
    expect(
      screen.getByRole("button", { name: "Save Draft" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Submit Inspection" })
    ).toBeInTheDocument();
  });

  it('renders FillModeView when mode is "move_out_fill"', () => {
    render(
      <TenantInspectionDetailView
        {...baseViewProps}
        mode="move_out_fill"
        inspection={{
          ...mockInspection,
          type: InspectionType.MOVE_OUT,
          status: InspectionStatus.SCHEDULED,
        }}
      />
    );
    expect(
      screen.getByRole("button", { name: "Save Draft" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Submit Inspection" })
    ).toBeInTheDocument();
  });

  it('renders ReviewModeView when mode is "move_out_review"', () => {
    render(
      <TenantInspectionDetailView
        {...baseViewProps}
        mode="move_out_review"
        inspection={{
          ...mockInspection,
          type: InspectionType.MOVE_OUT,
          status: InspectionStatus.APPROVED,
        }}
      />
    );
    // ReviewModeView renders the Submit Response button
    expect(
      screen.getByRole("button", { name: "Submit Response" })
    ).toBeInTheDocument();
    // ReviewModeView does not render Save Draft
    expect(
      screen.queryByRole("button", { name: "Save Draft" })
    ).not.toBeInTheDocument();
  });

  it('renders ReadOnlyView when mode is "read_only"', () => {
    render(
      <TenantInspectionDetailView
        {...baseViewProps}
        mode="read_only"
        inspection={{
          ...mockInspection,
          status: InspectionStatus.APPROVED,
        }}
      />
    );
    // ReadOnlyView has neither Save Draft nor Submit Response buttons
    expect(
      screen.queryByRole("button", { name: "Save Draft" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Submit Response" })
    ).not.toBeInTheDocument();
    // RoomListSidebar is rendered in read-only mode
    expect(screen.getByTestId("room-list-sidebar")).toBeInTheDocument();
  });
});
