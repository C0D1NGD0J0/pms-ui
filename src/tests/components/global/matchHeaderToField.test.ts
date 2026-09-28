import { ImportableCsvField } from "@interfaces/csv.interface";
import {
  getUnmappedRequiredFields,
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
