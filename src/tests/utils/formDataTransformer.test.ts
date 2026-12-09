import {
  transformToFormData,
  prepareRequestData,
  hasFiles,
} from "@utils/formDataTransformer";

describe("formDataTransformer", () => {
  describe("hasFiles", () => {
    it("should detect a File itself and ignore primitives", () => {
      const file = new File(["content"], "test.txt", { type: "text/plain" });
      expect(hasFiles(file)).toBe(true);
      expect(hasFiles("string")).toBe(false);
      expect(hasFiles(null)).toBe(false);
      expect(hasFiles(undefined)).toBe(false);
    });

    it("should detect files nested in arrays and objects", () => {
      const file = new File(["content"], "test.txt");
      expect(hasFiles([1, 2, file])).toBe(true);
      expect(hasFiles([{ nested: file }])).toBe(true);
      expect(hasFiles({ user: { profile: { avatar: file } } })).toBe(true);
      expect(hasFiles({ data: { files: [file] } })).toBe(true);
    });

    it("should return false for collections without files", () => {
      expect(hasFiles([])).toBe(false);
      expect(hasFiles({})).toBe(false);
      expect(hasFiles([1, 2, 3])).toBe(false);
      expect(hasFiles({ name: "test", age: 25 })).toBe(false);
    });
  });

  describe("transformToFormData", () => {
    it("should append File objects correctly", () => {
      const file = new File(["content"], "test.txt", { type: "text/plain" });
      const data = {
        name: "Test",
        document: file,
      };

      const formData = transformToFormData(data);

      expect(formData.get("name")).toBe("Test");
      expect(formData.get("document")).toBeInstanceOf(File);
      expect((formData.get("document") as File).name).toBe("test.txt");
    });

    it("should handle arrays of primitives", () => {
      const data = {
        tags: ["javascript", "typescript", "react"],
      };

      const formData = transformToFormData(data);

      expect(formData.get("tags[0]")).toBe("javascript");
      expect(formData.get("tags[1]")).toBe("typescript");
      expect(formData.get("tags[2]")).toBe("react");
    });

    it("should handle nested objects", () => {
      const data = {
        user: {
          name: "John",
          email: "john@example.com",
        },
        settings: {
          theme: "dark",
        },
      };

      const formData = transformToFormData(data);

      expect(formData.get("user.name")).toBe("John");
      expect(formData.get("user.email")).toBe("john@example.com");
      expect(formData.get("settings.theme")).toBe("dark");
    });

    it("should handle Date objects", () => {
      const date = new Date("2025-06-15T12:00:00Z");
      const data = {
        startDate: date,
      };

      const formData = transformToFormData(data);

      expect(formData.get("startDate")).toBe(date.toISOString());
    });

    it("should ignore undefined and null values", () => {
      const data = {
        name: "John",
        age: undefined,
        email: null,
        active: true,
      };

      const formData = transformToFormData(data);

      expect(formData.get("name")).toBe("John");
      expect(formData.get("age")).toBeNull();
      expect(formData.get("email")).toBeNull();
      expect(formData.get("active")).toBe("true");
    });

    it("should handle arrays with mixed content including files", () => {
      const file = new File(["content"], "doc.pdf");
      const data = {
        items: [
          { name: "Item 1", document: file },
          { name: "Item 2", count: 5 },
        ],
      };

      const formData = transformToFormData(data);

      expect(formData.get("items[0].name")).toBe("Item 1");
      expect(formData.get("items[0].document")).toBeInstanceOf(File);
      expect(formData.get("items[1].name")).toBe("Item 2");
      expect(formData.get("items[1].count")).toBe("5");
    });

    it("should handle empty arrays", () => {
      const data = {
        tags: [],
        items: [],
      };

      const formData = transformToFormData(data);

      // Empty arrays shouldn't add any entries
      const keys = Array.from(formData.keys());
      expect(keys).not.toContain("tags");
      expect(keys).not.toContain("items");
    });

    it("should convert numbers and booleans to strings", () => {
      const data = {
        count: 42,
        price: 19.99,
        active: true,
        disabled: false,
      };

      const formData = transformToFormData(data);

      expect(formData.get("count")).toBe("42");
      expect(formData.get("price")).toBe("19.99");
      expect(formData.get("active")).toBe("true");
      expect(formData.get("disabled")).toBe("false");
    });
  });

  describe("prepareRequestData", () => {
    it("should return FormData when files are present", () => {
      const file = new File(["content"], "test.txt");
      const data = {
        name: "Test",
        document: file,
      };

      const result = prepareRequestData(data);

      expect(result.sendAsFormData).toBe(true);
      expect(result.data).toBeInstanceOf(FormData);
      expect(result.headers["Content-Type"]).toBe("multipart/form-data");
    });

    it("should return JSON when no files are present", () => {
      const data = {
        name: "Test",
        age: 30,
        email: "test@example.com",
      };

      const result = prepareRequestData(data);

      expect(result.sendAsFormData).toBe(false);
      expect(result.data).toEqual(data);
      expect(result.headers["Content-Type"]).toBe("application/json");
    });

    it("should correctly transform data with mixed content", () => {
      const file = new File(["content"], "image.jpg");
      const data = {
        title: "Property Listing",
        price: 1500,
        images: [file],
        features: ["parking", "elevator"],
        address: {
          street: "123 Main St",
          city: "New York",
        },
      };

      const result = prepareRequestData(data);

      expect(result.sendAsFormData).toBe(true);
      expect(result.data).toBeInstanceOf(FormData);

      const formData = result.data as FormData;
      expect(formData.get("title")).toBe("Property Listing");
      expect(formData.get("price")).toBe("1500");
      expect(formData.get("images[0]")).toBeInstanceOf(File);
      expect(formData.get("features[0]")).toBe("parking");
      expect(formData.get("address.city")).toBe("New York");
    });
  });
});
