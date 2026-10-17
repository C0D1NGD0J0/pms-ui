import { propertyUnitService } from "@services/propertyUnit";
import { getUnitCsvUploadConfig } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/utils/unitCsvUploadConfig";

jest.mock("@services/propertyUnit", () => ({
  propertyUnitService: {
    validateUnitsCsv: jest.fn(),
    importUnitsCsv: jest.fn(),
    getUnitCsvImportFields: jest.fn(),
  },
}));

describe("getUnitCsvUploadConfig", () => {
  const t = (key: string) => `t:${key}`;

  it("downloads the property's unit template from the API", () => {
    const config = getUnitCsvUploadConfig("client-1", "PID1", t);

    expect(config.templateUrl).toMatch(
      /\/api\/v1\/properties\/client-1\/PID1\/units\/csv\/template$/
    );
  });

  it("uses a single source so the platform step is skipped", () => {
    expect(
      getUnitCsvUploadConfig("client-1", "PID1", t).sourcePlatforms
    ).toHaveLength(1);
  });

  it("wires validate, import and field loading to the unit service with the mapping", async () => {
    const config = getUnitCsvUploadConfig("client-1", "PID1", t);
    const file = new File([""], "units.csv");
    const mapping = { Unit: "unitNumber" };

    await config.serviceMethods.validateCsv(file, mapping);
    await config.serviceMethods.importCsv(file, mapping);
    await config.getImportFields();

    expect(propertyUnitService.validateUnitsCsv).toHaveBeenCalledWith(
      "client-1",
      "PID1",
      file,
      mapping
    );
    expect(propertyUnitService.importUnitsCsv).toHaveBeenCalledWith(
      "client-1",
      "PID1",
      file,
      mapping
    );
    expect(propertyUnitService.getUnitCsvImportFields).toHaveBeenCalledWith(
      "client-1",
      "PID1"
    );
  });

  it("passes the completion callback through", () => {
    const onJobComplete = jest.fn();
    expect(
      getUnitCsvUploadConfig("client-1", "PID1", t, onJobComplete).onJobComplete
    ).toBe(onJobComplete);
  });
});
