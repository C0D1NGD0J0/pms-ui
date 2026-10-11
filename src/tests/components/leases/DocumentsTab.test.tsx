import React from "react";
import { useForm } from "@mantine/form";
import { prepareRequestData } from "@utils/formDataTransformer";
import { renderHook, fireEvent, render, act } from "@testing-library/react";
import {
  defaultLeaseFormValues,
  LeaseFormValues,
} from "@interfaces/lease.interface";
import { DocumentsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/DocumentsTab";

const makePdf = (name: string) =>
  new File(["%PDF-1.4"], name, { type: "application/pdf" });

const renderDocumentsTab = () => {
  const { result } = renderHook(() =>
    useForm<LeaseFormValues>({ initialValues: defaultLeaseFormValues })
  );
  const view = render(<DocumentsTab leaseForm={result.current} />);
  const input = view.container.querySelector(
    'input[type="file"]'
  ) as HTMLInputElement;
  return { form: result, input, ...view };
};

describe("Lease DocumentsTab", () => {
  it("keeps selected files in form state as { file } entries", () => {
    const { form, input } = renderDocumentsTab();
    const files = [makePdf("lease.pdf"), makePdf("addendum.pdf")];

    act(() => {
      fireEvent.change(input, { target: { files } });
    });

    expect(form.current.values.leaseDocument).toEqual([
      { file: files[0] },
      { file: files[1] },
    ]);
  });

  it("builds multipart fields named leaseDocument[i].file (the API upload field)", () => {
    const { form, input } = renderDocumentsTab();
    const file = makePdf("lease.pdf");

    act(() => {
      fireEvent.change(input, { target: { files: [file] } });
    });

    const { sendAsFormData, data } = prepareRequestData({
      leaseDocument: form.current.values.leaseDocument,
    });
    expect(sendAsFormData).toBe(true);
    expect((data as FormData).get("leaseDocument[0].file")).toBe(file);
    expect((data as FormData).has("leaseDocument[0]")).toBe(false);
  });

  it("only offers PDF files", () => {
    const { input } = renderDocumentsTab();

    expect(input.accept).toBe(".pdf,application/pdf");
  });

  it("explains that uploads after signing never replace the signed agreement", () => {
    const { getByText } = renderDocumentsTab();

    expect(
      getByText(/new uploads are saved as other documents/i)
    ).toBeInTheDocument();
  });
});
