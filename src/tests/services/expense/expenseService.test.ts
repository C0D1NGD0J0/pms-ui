import axios from "@configs/axios";
import { expenseService } from "@services/expense";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("expenseService.attachReceipt", () => {
  it("posts the file as receipt.file with a formId for the idempotency key", async () => {
    mockedAxios.post.mockResolvedValue({ success: true });
    const file = new File(["%PDF"], "bill.pdf", { type: "application/pdf" });

    await expenseService.attachReceipt("CUID001", "EXP001", file);

    const [url, body, config] = mockedAxios.post.mock.calls[0];
    expect(url).toBe("/api/v1/expenses/CUID001/EXP001/receipt");
    // The API's upload middleware only accepts this field name
    expect((body as FormData).get("receipt.file")).toBe(file);
    expect(config).toEqual(
      expect.objectContaining({ formId: "attach-expense-receipt-EXP001" })
    );
  });
});
