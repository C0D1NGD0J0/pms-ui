import React from "react";
import "@testing-library/jest-dom";
import { useNotification } from "@hooks/useNotification";
import { CsvUploadConfig } from "@interfaces/csv.interface";
import { useSSENotifications } from "@store/sseNotification.store";
import { CsvUploadModal } from "@components/CsvUploadModal/CsvUploadModal";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";

jest.mock("@hooks/useNotification");
jest.mock("@store/sseNotification.store");
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));

const mockInvalidateQueries = jest.fn();
jest.mock("@tanstack/react-query", () => ({
  ...jest.requireActual("@tanstack/react-query"),
  useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
}));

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
    fileKind: "properties",
    title: "Upload Properties via CSV",
    description: "Upload a CSV file containing property information.",
    templateUrl: "/api/v1/properties/cuid-1/csv/template",
    templateName: "Download CSV Template",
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

  it("samples each column from the first row that has a value", async () => {
    mockParse.mockImplementation((_file, opts) => {
      opts.complete({
        meta: { fields: ["Property Name", "Address"] },
        data: [
          { "Property Name": "Kensington Terrace", Address: "" },
          { "Property Name": "Riverdale Home", Address: "45 Withrow Ave" },
        ],
      });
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

    expect(await screen.findByText("45 Withrow Ave")).toBeInTheDocument();
    expect(screen.getByText("Kensington Terrace")).toBeInTheDocument();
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

  const renderModal = (config: CsvUploadConfig = wizardConfig) =>
    render(
      <CsvUploadModal isOpen={true} onClose={mockOnClose} config={config} />
    );

  it("shows the description and links the template download", () => {
    renderModal();

    expect(
      screen.getByText("Upload a CSV file containing property information.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Download CSV Template" })
    ).toHaveAttribute("href", "/api/v1/properties/cuid-1/csv/template");
  });

  it("falls back to the default PM platform list with a translated 'other' option", async () => {
    renderModal({ ...wizardConfig, sourcePlatforms: undefined });

    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    expect(screen.getByText("AppFolio")).toBeInTheDocument();
    expect(screen.getByText("Spreadsheet / Other")).toBeInTheDocument();
  });

  describe("with a single source (e.g. user invitations)", () => {
    const singleSourceConfig: CsvUploadConfig = {
      ...wizardConfig,
      sourcePlatforms: [{ id: "other", label: "Spreadsheet" }],
    };

    it("hides the Source step", () => {
      renderModal(singleSourceConfig);

      expect(screen.queryByText("Source")).not.toBeInTheDocument();
      expect(screen.getByText("Mapping")).toBeInTheDocument();
    });

    it("goes straight from the file to the mapping, and Back returns to the file", async () => {
      renderModal(singleSourceConfig);

      await selectFile();
      fireEvent.click(screen.getByRole("button", { name: /next/i }));

      await waitFor(() =>
        expect(mockGetImportFields).toHaveBeenCalledWith(undefined)
      );
      expect(
        await screen.findByRole("button", { name: /validate first/i })
      ).toBeInTheDocument();
      expect(screen.queryByText("Spreadsheet")).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
      expect(screen.getByText("Download CSV Template")).toBeInTheDocument();
    });
  });

  describe("when the file is meant for another importer", () => {
    const singleSourceConfig: CsvUploadConfig = {
      ...wizardConfig,
      sourcePlatforms: [{ id: "other", label: "Spreadsheet" }],
    };
    const goToMappingWithHeaders = async (headers: string[]) => {
      mockParse.mockImplementation((_file, opts) => {
        opts.complete({ meta: { fields: headers }, data: [] });
      });
      renderModal(singleSourceConfig);
      await selectFile();
      fireEvent.click(screen.getByRole("button", { name: /next/i }));
      await screen.findByRole("button", { name: /validate first/i });
    };

    it("points a units file at the property's Units tab", async () => {
      await goToMappingWithHeaders(["unitNumber", "unitType", "floor"]);

      expect(screen.getByRole("status")).toHaveTextContent(
        /looks like a units file/i
      );
    });

    it("points a list of people at Add users", async () => {
      await goToMappingWithHeaders(["email", "firstName", "lastName", "role"]);

      expect(screen.getByRole("status")).toHaveTextContent(
        /looks like a list of people/i
      );
    });

    it("shows no hint for a properties file", async () => {
      await goToMappingWithHeaders(["Property Name", "Address"]);

      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
  });

  describe("after validating", () => {
    const validateAndFinish = async (validCount: number) => {
      mockValidateCsv.mockResolvedValue({
        success: true,
        data: { processId: "proc-v" },
      });
      const { rerender } = renderModal();
      await selectFile();
      fireEvent.click(screen.getByRole("button", { name: /next/i }));
      fireEvent.click(screen.getByText("Buildium"));
      fireEvent.click(
        await screen.findByRole("button", { name: /validate first/i })
      );
      await waitFor(() => expect(mockValidateCsv).toHaveBeenCalled());

      mockUseSSENotifications.mockReturnValue({
        notifications: [
          {
            id: "proc-v",
            message: `Validated ${validCount} properties`,
            metadata: {
              stage: validCount > 0 ? "completed" : "failed",
              validCount,
              totalRows: 3,
              errorCount: 0,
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
    };

    it("offers to import the valid rows without the skip-validation warning", async () => {
      mockImportCsv.mockResolvedValue({
        success: true,
        data: { processId: "proc-i" },
      });
      await validateAndFinish(3);

      fireEvent.click(
        await screen.findByRole("button", { name: "Import 3 valid rows" })
      );

      await waitFor(() => expect(mockImportCsv).toHaveBeenCalled());
      expect(mockConfirm).not.toHaveBeenCalled();
    });

    it("lets the user go back to the mapping after a successful validation", async () => {
      await validateAndFinish(3);

      fireEvent.click(
        await screen.findByRole("button", { name: /back to mapping/i })
      );

      expect(
        screen.getByRole("button", { name: /validate first/i })
      ).toBeInTheDocument();
    });

    it("does not offer an import when nothing is valid", async () => {
      await validateAndFinish(0);

      await screen.findByRole("button", { name: /back to mapping/i });
      expect(
        screen.queryByRole("button", { name: /valid row/i })
      ).not.toBeInTheDocument();
    });
  });

  it("shows a result returned directly by a synchronous endpoint, with no job to wait for", async () => {
    const onJobComplete = jest.fn();
    mockImportCsv.mockResolvedValue({
      success: true,
      message: "1 units created successfully, 1 failed",
      data: {
        totalRows: 2,
        createdCount: 1,
        errorCount: 1,
        errors: [
          {
            rowNumber: 2,
            errors: [
              { field: "unitNumber", error: "Unit number 102 already exists" },
            ],
          },
        ],
      },
    });
    mockConfirm.mockImplementation(({ onConfirm }) => onConfirm());
    const config = { ...wizardConfig, onJobComplete };

    renderModal(config);
    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByText("Buildium"));
    fireEvent.click(
      await screen.findByRole("button", { name: /import directly/i })
    );

    expect(
      await screen.findByText("Finished with some issues")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Unit number 102 already exists")
    ).toBeInTheDocument();
    expect(onJobComplete).toHaveBeenCalledWith({
      stage: "completed",
      action: "import",
    });
  });

  it("reports the finished import to onJobComplete and lists row errors", async () => {
    const onJobComplete = jest.fn();
    mockImportCsv.mockResolvedValue({
      success: true,
      data: { processId: "proc-9" },
      message: "Import started",
    });
    mockConfirm.mockImplementation(({ onConfirm }) => onConfirm());
    const config = { ...wizardConfig, onJobComplete };

    const { rerender } = renderModal(config);
    await selectFile();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByText("Buildium"));
    fireEvent.click(
      await screen.findByRole("button", { name: /import directly/i })
    );
    await waitFor(() => expect(mockImportCsv).toHaveBeenCalled());

    mockUseSSENotifications.mockReturnValue({
      notifications: [
        {
          id: "proc-9",
          message: "1 invitations created",
          metadata: {
            stage: "completed",
            totalRows: 2,
            createdCount: 1,
            errorCount: 1,
            errors: [
              {
                rowNumber: 2,
                errors: [{ field: "inviteeEmail", error: "Already invited" }],
              },
            ],
          },
        },
      ],
    } as any);
    rerender(
      <CsvUploadModal isOpen={true} onClose={mockOnClose} config={config} />
    );

    expect(
      await screen.findByText("Finished with some issues")
    ).toBeInTheDocument();
    expect(screen.getByText("Row 2:")).toBeInTheDocument();
    expect(screen.getByText("Already invited")).toBeInTheDocument();
    expect(onJobComplete).toHaveBeenCalledTimes(1);
    expect(onJobComplete).toHaveBeenCalledWith({
      stage: "completed",
      action: "import",
    });
    // Imported users/properties can tick setup-checklist steps
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["profile-completion"],
    });
  });
});
