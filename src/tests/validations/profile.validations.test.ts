import {
  vendorEditSchema,
  profileSchema,
} from "@validations/profile.validations";

const phoneNumberIssue = (phoneNumber: string) => {
  const result = profileSchema.shape.personalInfo.safeParse({
    firstName: "Ada",
    lastName: "Obi",
    displayName: "Ada Obi",
    email: "ada@example.com",
    phoneNumber,
  });
  return result.success
    ? undefined
    : result.error.issues.find((issue) => issue.path[0] === "phoneNumber");
};

describe("profileSchema — phone number", () => {
  it("can be left blank", () => {
    expect(phoneNumberIssue("")).toBeUndefined();
  });

  it("accepts a number with its international prefix", () => {
    expect(phoneNumberIssue("+1 (416) 555-1234")).toBeUndefined();
  });

  it.each(["(416) 555-1234", "08031234567"])(
    "rejects %s without the prefix",
    (phoneNumber) => {
      expect(phoneNumberIssue(phoneNumber)?.message).toBe(
        "Please specify a valid phone number (include the international prefix)."
      );
    }
  );
});

describe("vendorEditSchema — phone number", () => {
  const vendorPhoneNumberIssue = (phoneNumber: string) => {
    const result = vendorEditSchema.shape.personalInfo.safeParse({
      firstName: "Ada",
      lastName: "Obi",
      email: "ada@example.com",
      phoneNumber,
    });
    return result.success
      ? undefined
      : result.error.issues.find((issue) => issue.path[0] === "phoneNumber");
  };

  it("can be left blank", () => {
    expect(vendorPhoneNumberIssue("")).toBeUndefined();
  });

  it("accepts a number with its international prefix", () => {
    expect(vendorPhoneNumberIssue("+1 (416) 555-1234")).toBeUndefined();
  });

  it("rejects a number without the prefix", () => {
    expect(vendorPhoneNumberIssue("08031234567")?.message).toBe(
      "Please specify a valid phone number (include the international prefix)."
    );
  });
});
