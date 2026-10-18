import React from "react";
import { useForm } from "@mantine/form";
import { render } from "@tests/utils/test-utils";
import { fireEvent, within, screen } from "@testing-library/react";
import { UseOptimisticMediaReturn } from "@hooks/useOptimisticMedia";
import {
  PropertyFormValues,
  OwnershipType,
} from "@interfaces/property.interface";
import { DocumentsTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/DocumentsTab";

jest.mock("@components/FormElements", () => {
  const actual = jest.requireActual("@components/FormElements");
  return {
    ...actual,
    Select: ({ id, options, value, onChange }: any) => (
      <select data-testid={id} value={value} onChange={(e) => onChange(e)}>
        <option value="">Select file type</option>
        {options.map((o: any) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ),
    FileInput: ({ onChange, accept }: any) => (
      <button
        type="button"
        data-testid="file-input"
        data-accept={accept}
        onClick={() =>
          onChange(
            new File(["x"], accept === ".pdf" ? "deed.pdf" : "front.png", {
              type: accept === ".pdf" ? "application/pdf" : "image/png",
            })
          )
        }
      >
        upload
      </button>
    ),
  };
});

let latestValues: PropertyFormValues;

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => "blob:preview-url");
  global.URL.revokeObjectURL = jest.fn();
});

afterEach(() => {
  jest.clearAllMocks();
});

function Harness({
  ownershipType,
  initialMedia = { documents: [], images: [] },
  media,
  onRetryUpload,
}: {
  ownershipType?: OwnershipType | null;
  initialMedia?: { documents: any[]; images: any[] };
  media?: UseOptimisticMediaReturn;
  onRetryUpload?: () => void;
}) {
  const form = useForm<PropertyFormValues>({
    initialValues: initialMedia as any,
  });
  latestValues = form.values;
  return (
    <DocumentsTab
      permission={{} as any}
      propertyForm={form}
      documentTypeOptions={[]}
      ownershipType={ownershipType}
      media={media}
      onRetryUpload={onRetryUpload}
    />
  );
}

const optionValues = () =>
  Array.from(
    (screen.getByTestId("fileCategory") as HTMLSelectElement).options
  ).map((o) => o.value);

const selectCategory = (value: string) =>
  fireEvent.change(screen.getByTestId("fileCategory"), { target: { value } });

describe("DocumentsTab", () => {
  describe("verification document option per ownership type", () => {
    it.each([
      ["company_owned", "deed", ["authorization_letter", "proof_of_ownership"]],
      [
        "external_owner",
        "authorization_letter",
        ["deed", "proof_of_ownership"],
      ],
      ["self_owned", "proof_of_ownership", ["deed", "authorization_letter"]],
    ] as const)(
      "%s lists %s first and hides other verification types",
      (ownershipType, expected, hidden) => {
        render(<Harness ownershipType={ownershipType} />);
        const values = optionValues();
        expect(values[1]).toBe(expected);
        hidden.forEach((h) => expect(values).not.toContain(h));
        expect(values).toContain("photo");
      }
    );

    it("shows only common options when there is no ownership type", () => {
      render(<Harness ownershipType={null} />);
      const values = optionValues();
      expect(values).not.toContain("deed");
      expect(values).not.toContain("authorization_letter");
      expect(values).not.toContain("proof_of_ownership");
    });
  });

  describe("verification prompt and skip", () => {
    it("shows the required-document banner for an ownership type", () => {
      render(<Harness ownershipType="self_owned" />);
      expect(screen.getByText("Required for verification")).toBeInTheDocument();
      expect(screen.getByText("Skip for now")).toBeInTheDocument();
    });

    it("does not show the banner without an ownership type", () => {
      render(<Harness ownershipType={null} />);
      expect(
        screen.queryByText("Required for verification")
      ).not.toBeInTheDocument();
    });

    it("skipping shows the unverified warning and removes the verification option", () => {
      render(<Harness ownershipType="self_owned" />);
      fireEvent.click(screen.getByText("Skip for now"));

      expect(screen.getByText(/created as unverified/i)).toBeInTheDocument();
      expect(optionValues()).not.toContain("proof_of_ownership");
    });

    it("'Upload now' restores the verification option", () => {
      render(<Harness ownershipType="self_owned" />);
      fireEvent.click(screen.getByText("Skip for now"));
      fireEvent.click(screen.getByText("Upload now"));

      expect(optionValues()).toContain("proof_of_ownership");
    });
  });

  describe("uploading", () => {
    it("does not render the upload area until a type is selected", () => {
      render(<Harness ownershipType="self_owned" />);
      expect(screen.queryByTestId("file-input")).not.toBeInTheDocument();
    });

    it("tags an uploaded document with the selected type and hides the banner", () => {
      render(<Harness ownershipType="self_owned" />);
      selectCategory("proof_of_ownership");
      fireEvent.click(screen.getByTestId("file-input"));

      expect(latestValues.documents).toHaveLength(1);
      expect((latestValues.documents[0] as any).documentType).toBe(
        "proof_of_ownership"
      );
      expect(
        screen.queryByText("Required for verification")
      ).not.toBeInTheDocument();
    });

    it("keeps the selected type after upload", () => {
      render(<Harness ownershipType="self_owned" />);
      selectCategory("tax");
      fireEvent.click(screen.getByTestId("file-input"));

      expect(
        (screen.getByTestId("fileCategory") as HTMLSelectElement).value
      ).toBe("tax");
    });

    it("sends photos to images with an image accept filter", () => {
      render(<Harness ownershipType="self_owned" />);
      selectCategory("photo");
      expect(screen.getByTestId("file-input")).toHaveAttribute(
        "data-accept",
        "image/*"
      );
      fireEvent.click(screen.getByTestId("file-input"));

      expect(latestValues.images).toHaveLength(1);
      expect(latestValues.documents).toHaveLength(0);
    });

    it("accumulates photos and documents together", () => {
      render(<Harness ownershipType="self_owned" />);
      selectCategory("photo");
      fireEvent.click(screen.getByTestId("file-input"));
      selectCategory("proof_of_ownership");
      fireEvent.click(screen.getByTestId("file-input"));

      expect(latestValues.images).toHaveLength(1);
      expect(latestValues.documents).toHaveLength(1);
      expect(screen.getByText("Uploaded Files (2)")).toBeInTheDocument();
    });

    it("replaces an existing document of the same type", () => {
      render(<Harness ownershipType="self_owned" />);
      selectCategory("proof_of_ownership");
      fireEvent.click(screen.getByTestId("file-input"));
      fireEvent.click(screen.getByTestId("file-input"));

      expect(latestValues.documents).toHaveLength(1);
    });

    it("removes an uploaded document", () => {
      const { container } = render(<Harness ownershipType="self_owned" />);
      selectCategory("tax");
      fireEvent.click(screen.getByTestId("file-input"));
      expect(latestValues.documents).toHaveLength(1);

      const removeBtn = container.querySelector(
        ".files-grid .file-item button"
      ) as HTMLButtonElement;
      fireEvent.click(removeBtn);

      expect(latestValues.documents).toHaveLength(0);
      expect(screen.queryByText(/Uploaded Files/)).not.toBeInTheDocument();
    });
  });

  describe("saved media when editing", () => {
    const savedMedia = {
      images: [
        {
          url: "https://cdn.example.com/a.png",
          filename: "front.png",
          key: "a",
        },
        {
          url: "https://cdn.example.com/b.png",
          filename: "back.png",
          key: "b",
        },
      ],
      documents: [
        {
          url: "https://cdn.example.com/deed.pdf",
          filename: "deed.pdf",
          documentType: "deed",
        },
      ],
    };

    it("shows saved images as thumbnails with their filenames", () => {
      render(<Harness ownershipType={null} initialMedia={savedMedia} />);

      expect(screen.getByAltText("front.png")).toHaveAttribute(
        "src",
        "https://cdn.example.com/a.png"
      );
      expect(screen.getByText("back.png")).toBeInTheDocument();
      expect(screen.queryByText("Photo 1")).not.toBeInTheDocument();
    });

    it("shows saved documents by filename", () => {
      render(<Harness ownershipType={null} initialMedia={savedMedia} />);

      expect(screen.getByText("deed.pdf")).toBeInTheDocument();
    });

    it("removing a saved image drops it from the form's images", () => {
      render(<Harness ownershipType={null} initialMedia={savedMedia} />);

      const frontItem = screen.getByAltText("front.png").closest(".file-item")!;
      fireEvent.click(within(frontItem as HTMLElement).getByRole("button"));

      expect((latestValues.images as any[]).map((img) => img.key)).toEqual([
        "b",
      ]);
    });
  });

  describe("new picks before saving", () => {
    it("previews a new photo from a local object URL", () => {
      render(<Harness ownershipType={null} />);
      selectCategory("photo");
      fireEvent.click(screen.getByTestId("file-input"));

      expect(screen.getByAltText("front.png")).toHaveAttribute(
        "src",
        "blob:preview-url"
      );
      expect(screen.getByText("Not saved yet")).toBeInTheDocument();
    });

    it("shows a new document as a named row marked not saved", () => {
      render(<Harness ownershipType="self_owned" />);
      selectCategory("proof_of_ownership");
      fireEvent.click(screen.getByTestId("file-input"));

      const row = screen.getByText("deed.pdf").closest(".file-item")!;
      expect(
        within(row as HTMLElement).getByText("Not saved yet")
      ).toBeInTheDocument();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("revokes the preview URL when the photo is removed", () => {
      render(<Harness ownershipType={null} />);
      selectCategory("photo");
      fireEvent.click(screen.getByTestId("file-input"));

      const item = screen.getByAltText("front.png").closest(".file-item")!;
      fireEvent.click(within(item as HTMLElement).getByLabelText("Remove"));

      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-url");
    });

    it("shows the upload state and a retry action for a failed save", () => {
      const onRetryUpload = jest.fn();
      const media = {
        findByFile: (file?: File | null) =>
          file ? { id: "p1", status: "failed" as const } : undefined,
        remove: jest.fn(),
      } as unknown as UseOptimisticMediaReturn;

      render(
        <Harness
          ownershipType={null}
          media={media}
          onRetryUpload={onRetryUpload}
        />
      );
      selectCategory("photo");
      fireEvent.click(screen.getByTestId("file-input"));

      expect(screen.getByText("Upload failed")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Retry"));
      expect(onRetryUpload).toHaveBeenCalled();

      const item = screen.getByAltText("front.png").closest(".file-item")!;
      fireEvent.click(within(item as HTMLElement).getByLabelText("Remove"));
      expect(media.remove).toHaveBeenCalledWith("p1");
    });

    it("shows uploading while the save is in flight", () => {
      const media = {
        findByFile: (file?: File | null) =>
          file ? { id: "p1", status: "uploading" as const } : undefined,
        remove: jest.fn(),
      } as unknown as UseOptimisticMediaReturn;

      render(<Harness ownershipType={null} media={media} />);
      selectCategory("photo");
      fireEvent.click(screen.getByTestId("file-input"));

      expect(screen.getByText("Uploading…")).toBeInTheDocument();
      expect(screen.queryByText("Retry")).not.toBeInTheDocument();
    });
  });
});
