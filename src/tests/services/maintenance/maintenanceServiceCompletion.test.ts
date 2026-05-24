import axios from "@configs/axios";
import { maintenanceService } from "@services/maintenance";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

const CUID = "test-cuid";
const MRUID = "MR-ABC123";
const BASE = "/api/v1/maintenance_requests";

describe("Maintenance Service — Completion Flow", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("markWorkDone", () => {
    it("should PATCH mark_work_done endpoint with payload", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.markWorkDone(CUID, MRUID, {
        completionNotes: "All done",
        actualCost: 15000,
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/mark_work_done`,
        { completionNotes: "All done", actualCost: 15000 },
        { formId: `mark-work-done-${MRUID}` }
      );
    });
  });

  describe("finalizeCompletion", () => {
    it("should PATCH finalize endpoint", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.finalizeCompletion(CUID, MRUID);

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/finalize`,
        {},
        { formId: `finalize-completion-${MRUID}` }
      );
    });
  });

  describe("submitTenantFeedback", () => {
    it("should PATCH tenant_feedback endpoint with confirmed + rating", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.submitTenantFeedback(CUID, MRUID, {
        status: "confirmed",
        rating: 4,
        comment: "Great work!",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/tenant_feedback`,
        { status: "confirmed", rating: 4, comment: "Great work!" },
        { formId: `submit-tenant-feedback-${MRUID}` }
      );
    });

    it("should PATCH tenant_feedback with disputed status", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.submitTenantFeedback(CUID, MRUID, {
        status: "disputed",
        comment: "Work was not done properly",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/tenant_feedback`,
        { status: "disputed", comment: "Work was not done properly" },
        { formId: `submit-tenant-feedback-${MRUID}` }
      );
    });
  });
});
