import { tenantFormSchema } from "@validations/tenant.validations";

const phoneNumberIssue = (phoneNumber: string) => {
  const result = tenantFormSchema.shape.personalInfo.safeParse({
    firstName: "Ada",
    lastName: "Obi",
    email: "ada@example.com",
    phoneNumber,
  });
  return result.success
    ? undefined
    : result.error.issues.find((issue) => issue.path[0] === "phoneNumber");
};

describe("tenantFormSchema — phone number", () => {
  it("can be left blank", () => {
    expect(phoneNumberIssue("")).toBeUndefined();
  });

  it("accepts a number with its international prefix", () => {
    expect(phoneNumberIssue("+234 803 123 4567")).toBeUndefined();
  });

  it.each(["0803 123 4567", "(416) 555-1234"])(
    "rejects %s without the prefix",
    (phoneNumber) => {
      expect(phoneNumberIssue(phoneNumber)?.message).toBe(
        "Please specify a valid phone number (include the international prefix)."
      );
    }
  );
});
