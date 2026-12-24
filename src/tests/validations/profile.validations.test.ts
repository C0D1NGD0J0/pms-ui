import { profileSchema } from "@validations/profile.validations";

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
