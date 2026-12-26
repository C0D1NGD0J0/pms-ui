import { ImportableCsvField } from "@interfaces/csv.interface";
import {
  getUnmappedRequiredFields,
  detectOtherFileKind,
  buildInitialMapping,
  matchHeaderToField,
} from "@components/CsvUploadModal/matchHeaderToField";

const FIELDS: ImportableCsvField[] = [
  {
    key: "name",
    label: "Property Name",
    group: "basic",
    required: true,
    synonyms: ["building"],
  },
  {
    key: "address_postCode",
    label: "Postal/ZIP Code",
    group: "address",
    required: false,
    synonyms: ["zip", "zip code", "postal code"],
  },
  {
    key: "fees_rentalAmount",
    label: "Rent Amount",
    group: "fees",
    required: false,
    synonyms: ["rent"],
  },
];

describe("matchHeaderToField", () => {
  it("prefers an exact preset match over synonym matching", () => {
    const result = matchHeaderToField("Property", FIELDS, { Property: "name" });
    expect(result).toBe("name");
  });

  it("falls back to a synonym match when no preset is given", () => {
    expect(matchHeaderToField("Zip Code", FIELDS, null)).toBe(
      "address_postCode"
    );
    expect(matchHeaderToField("Building", FIELDS, null)).toBe("name");
  });

  it("matches case- and punctuation-insensitively", () => {
    expect(matchHeaderToField("ZIP_CODE", FIELDS, null)).toBe(
      "address_postCode"
    );
    expect(matchHeaderToField("  rent  ", FIELDS, null)).toBe(
      "fees_rentalAmount"
    );
  });

  it("matches on the field label or key directly", () => {
    expect(matchHeaderToField("Property Name", FIELDS, null)).toBe("name");
    expect(matchHeaderToField("name", FIELDS, null)).toBe("name");
  });

  it("splits camelCase headers before comparing", () => {
    expect(matchHeaderToField("postalCode", FIELDS, null)).toBe(
      "address_postCode"
    );
    expect(matchHeaderToField("propertyName", FIELDS, null)).toBe("name");
  });

  it("returns an empty string for a header with no match", () => {
    expect(matchHeaderToField("Something Unrelated", FIELDS, null)).toBe("");
  });
});

describe("buildInitialMapping", () => {
  it("builds a mapping for every header, using preset first then synonyms", () => {
    const result = buildInitialMapping(
      ["Property", "Zip Code", "Unrelated Column"],
      FIELDS,
      { Property: "name" }
    );

    expect(result).toEqual({
      Property: "name",
      "Zip Code": "address_postCode",
      "Unrelated Column": "",
    });
  });
});

describe("getUnmappedRequiredFields", () => {
  it("returns required fields that are not mapped to any header", () => {
    const result = getUnmappedRequiredFields(FIELDS, { Property: "" });
    expect(result.map((f) => f.key)).toEqual(["name"]);
  });

  it("returns an empty array once all required fields are mapped", () => {
    const result = getUnmappedRequiredFields(FIELDS, { Property: "name" });
    expect(result).toEqual([]);
  });
});

describe("detectOtherFileKind", () => {
  const unitHeaders = ["unitNumber", "unitType", "floor", "status"];
  const propertyHeaders = ["Property Name", "Property Type", "Max Units"];
  const peopleHeaders = ["Email", "First Name", "Last Name", "Role"];

  it("spots a units file in the property importer", () => {
    expect(detectOtherFileKind(unitHeaders, "properties")).toBe("units");
  });

  it("spots a properties file in the unit importer", () => {
    expect(detectOtherFileKind(propertyHeaders, "units")).toBe("properties");
  });

  it("spots a list of people in the property and unit importers", () => {
    expect(detectOtherFileKind(peopleHeaders, "properties")).toBe(
      "invitations"
    );
    expect(detectOtherFileKind(peopleHeaders, "units")).toBe("invitations");
  });

  it("spots the invitation template by its own columns", () => {
    expect(
      detectOtherFileKind(
        ["inviteeEmail", "firstName", "lastName", "employeeInfo_department"],
        "properties"
      )
    ).toBe("invitations");
  });

  it("doesn't mistake contact name columns for a list of people", () => {
    expect(
      detectOtherFileKind(
        ["First Name", "Last Name", "Property Name"],
        "properties"
      )
    ).toBeNull();
  });

  it("stays quiet when the file matches the importer", () => {
    expect(detectOtherFileKind(unitHeaders, "units")).toBeNull();
    expect(detectOtherFileKind(peopleHeaders, "invitations")).toBeNull();
  });

  it("needs more than one tell-tale column before it says anything", () => {
    expect(detectOtherFileKind(["Floor", "Notes"], "properties")).toBeNull();
  });

  it("prefers the expected kind when a file looks like both", () => {
    expect(
      detectOtherFileKind(
        ["Property Name", "Property Type", "Unit Number", "Floor"],
        "properties"
      )
    ).toBeNull();
  });
});
