import React from "react";
import "@testing-library/jest-dom";
import { useNotification } from "@hooks/useNotification";
import { CsvUploadConfig } from "@interfaces/csv.interface";
import { useSSENotifications } from "@store/sseNotification.store";
import { CsvUploadModal } from "@components/CsvUploadModal/CsvUploadModal";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";

jest.mock("@hooks/useNotification");
jest.mock("@store/sseNotification.store");

const mockParse = jest.fn();
jest.mock("papaparse", () => ({
  __esModule: true,
  default: { parse: (...args: any[]) => mockParse(...args) },
}));

const mockUseNotification = useNotification as jest.MockedFunction<
  typeof useNotification
>;
const mockUseSSENotifications = useSSENotifications as jest.MockedFunction<
  typeof useSSENotifications
>;

describe("CsvUploadModal — column mapping wizard", () => {
  const mockMessage = {
    info: jest.fn(),
    error: jest.fn(),
    success: jest.fn(),
    warning: jest.fn(),
  };
  const mockConfirm = jest.fn();
  const mockValidateCsv = jest.fn();
  const mockImportCsv = jest.fn();
  const mockGetImportFields = jest.fn();
  const mockOnClose = jest.fn();

  const wizardConfig: CsvUploadConfig = {
    title: "Upload Properties via CSV",
    description: "Upload a CSV file containing property information.",
    templateUrl: "/api/v1/properties/cuid-1/csv/template",
    templateName: "Download CSV Template",
    columns: [],
    enableColumnMapping: true,
    getImportFields: mockGetImportFields,
    sourcePlatforms: [
      { id: "buildium", label: "Buildium" },
      { id: "other", label: "Spreadsheet / Other" },
    ],
    serviceMethods: {
      validateCsv: mockValidateCsv,
      importCsv: mockImportCsv,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseNotification.mockReturnValue({
      message: mockMessage,
      confirm: mockConfirm,
    } as any);
    mockUseSSENotifications.mockReturnValue({
      notifications: [],
    } as any);
    mockGetImportFields.mockResolvedValue({
      fields: [
        {
          key: "name",
          label: "Property Name",
          group: "basic",
          required: true,
          synonyms: ["building"],
        },
        {
          key: "fullAddress",
          label: "Full Address",
          group: "address",
          required: false,
          synonyms: ["address"],
        },
      ],
      presetMapping: null,
    });
    mockParse.mockImplementation((_file, opts) => {
      opts.complete({
        meta: { fields: ["Property Name", "Address"] },
        data: [
          {
            "Property Name": "Kensington Terrace",
            Address: "88 Kensington Ave",
          },
        ],
      });
    });
  });

  const selectFile = async () => {
    const file = new File(["Property Name,Address\nA,B"], "properties.csv", {
      type: "text/csv",
    });
    const fileInput = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /next/i })).not.toBeDisabled();
    });
    return file;
  };

  it("shows the step indicator with File/Source/Mapping/Results", async () => {
    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    expect(screen.getByText("File")).toBeInTheDocument();
    expect(screen.getByText("Source")).toBeInTheDocument();
    expect(screen.getByText("Mapping")).toBeInTheDocument();
    expect(screen.getByText("Results")).toBeInTheDocument();
  });

  it("advances from upload to the platform step once a file is chosen", async () => {
    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    expect(screen.getByText("Buildium")).toBeInTheDocument();
    expect(screen.getByText("Spreadsheet / Other")).toBeInTheDocument();
  });

  it("loads import fields and pre-fills the mapping when a platform is chosen", async () => {
    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByText("Buildium"));

    await waitFor(() => {
      expect(mockGetImportFields).toHaveBeenCalledWith("buildium");
    });

    await waitFor(() => {
      expect(screen.getByText("Property Name")).toBeInTheDocument();
      expect(screen.getByText("Address")).toBeInTheDocument();
    });
  });

  it("calls validateCsv with the confirmed column mapping", async () => {
    mockValidateCsv.mockResolvedValue({
      success: true,
      data: { processId: "proc-1" },
      message: "Validation started",
    });

    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByText("Buildium"));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /validate first/i })
      ).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: /validate first/i }));

    await waitFor(() => {
      expect(mockValidateCsv).toHaveBeenCalledWith(
        expect.any(File),
        expect.objectContaining({ "Property Name": "name" })
      );
    });
  });

  it("shows a pending state then the completed result once the SSE notification arrives", async () => {
    mockValidateCsv.mockResolvedValue({
      success: true,
      data: { processId: "proc-2" },
      message: "Validation started",
    });

    const { rerender } = render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByText("Buildium"));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /validate first/i })
      ).not.toBeDisabled()
    );
    fireEvent.click(screen.getByRole("button", { name: /validate first/i }));

    await waitFor(() => {
      expect(screen.getByText(/working on it/i)).toBeInTheDocument();
    });

    mockUseSSENotifications.mockReturnValue({
      notifications: [
        {
          id: "proc-2",
          message: "Validated 1 property successfully",
          metadata: {
            stage: "completed",
            validCount: 1,
            errorCount: 0,
            totalRows: 1,
          },
        },
      ],
    } as any);

    rerender(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("All done")).toBeInTheDocument();
    });
  });
  const chooseFile = () => {
    const file = new File(["garbage"], "broken.csv", { type: "text/csv" });
    const fileInput = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });
  };

  it("shows an error and keeps Next disabled when the CSV can't be parsed", async () => {
    mockParse.mockImplementation((_file, opts) => {
      opts.error(new Error("Unable to parse"));
    });

    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );
    chooseFile();

    await waitFor(() => {
      expect(mockMessage.error).toHaveBeenCalledWith(
        "We couldn't read that file. Make sure it's a valid CSV with a header row."
      );
    });
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  it("treats a file with no header row as unreadable", async () => {
    mockParse.mockImplementation((_file, opts) => {
      opts.complete({ meta: { fields: [] }, data: [] });
    });

    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );
    chooseFile();

    await waitFor(() => {
      expect(mockMessage.error).toHaveBeenCalled();
    });
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  it("lets the user go back to mapping after a failed run without re-uploading", async () => {
    mockValidateCsv.mockRejectedValue(new Error("Server exploded"));

    render(
      <CsvUploadModal
        isOpen={true}
        onClose={mockOnClose}
        config={wizardConfig}
      />
    );

    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByText("Buildium"));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /validate first/i })
      ).not.toBeDisabled()
    );
    fireEvent.click(screen.getByRole("button", { name: /validate first/i }));

    const backButton = await screen.findByRole("button", {
      name: /back to mapping/i,
    });
    fireEvent.click(backButton);

    expect(
      screen.getByRole("button", { name: /validate first/i })
    ).toBeInTheDocument();
    expect(mockParse).toHaveBeenCalledTimes(1);
  });
});
