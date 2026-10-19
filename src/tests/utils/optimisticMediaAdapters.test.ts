import { IInspection } from "@interfaces/inspection.interface";
import { LeaseDetailResponse } from "@interfaces/lease.interface";
import { ClientPropertyResponse } from "@interfaces/property.interface";
import { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";
import { mergeSavedInspectionMedia } from "@components/Inspection/inspectionMedia";
import {
  mergeSavedPropertyMedia,
  getPickedPropertyFiles,
} from "@app/(protectedRoutes)/properties/[cuid]/utils/propertyMedia";
import {
  mergeSavedRequestMedia,
  getRequestMediaKey,
} from "@app/(protectedRoutes)/service_requests/[cuid]/utils/maintenanceMedia";
import {
  mergeSavedLeaseDocuments,
  getPickedLeaseFiles,
  getLeaseMediaKey,
} from "@app/(protectedRoutes)/leases/[cuid]/utils/leaseMedia";
import {
  mergeSavedProfileAvatar,
  mergeSavedTenantAvatar,
  getPickedProfileFiles,
  getSavedAvatar,
  getAvatarUrl,
} from "@app/(protectedRoutes)/profile/utils/profileMedia";

const file = (name: string, type = "image/png") =>
  new File(["x"], name, { type });

describe("property media", () => {
  const cached = {
    property: { pid: "p1", name: "Old", images: [], documents: [] },
    unitInfo: { currentUnits: 2 },
  } as unknown as ClientPropertyResponse;

  it("collects only new picks, tagged by media list", () => {
    const picked = getPickedPropertyFiles({
      images: [{ file: file("a.png") }, { url: "https://s3/b.png" }] as any,
      documents: [{ file: file("deed.pdf", "application/pdf") }] as any,
    });
    expect(picked).toEqual([
      { file: expect.any(File), group: "images" },
      { file: expect.any(File), group: "documents" },
    ]);
  });

  it("merges only the saved media lists into the cached detail", () => {
    const images = [{ url: "https://s3/a.png", key: "a", filename: "a.png" }];
    const merged = mergeSavedPropertyMedia(cached, {
      data: { name: "Raw name", images },
    });
    expect(merged.property.images).toEqual(images);
    expect(merged.property.name).toBe("Old");
    expect(merged.unitInfo).toBe(cached.unitInfo);
  });

  it("leaves the cache alone when the response carries no media", () => {
    expect(mergeSavedPropertyMedia(cached, { data: { pid: "p1" } })).toBe(
      cached
    );
  });
});

describe("lease documents", () => {
  const cached = {
    lease: { luid: "l1" },
    documents: [],
  } as unknown as LeaseDetailResponse["data"];
  const doc = { url: "https://s3/lease.pdf", key: "k", filename: "lease.pdf" };

  it("uses a placeholder key for a lease that does not exist yet", () => {
    expect(getLeaseMediaKey("c1", "l1")).toEqual([
      "/getLeaseByLuid",
      "c1",
      "l1",
    ]);
    expect(getLeaseMediaKey("c1")).toEqual(["/getLeaseByLuid", "c1", "new"]);
  });

  it("collects the picked lease documents", () => {
    expect(
      getPickedLeaseFiles({
        leaseDocument: [{ file: file("lease.pdf", "application/pdf") }],
      })
    ).toEqual([{ file: expect.any(File), group: "documents" }]);
  });

  it("reads saved documents from the update response ({ data: { lease } })", () => {
    const merged = mergeSavedLeaseDocuments(cached, {
      data: {
        lease: {
          leaseDocuments: [doc, { ...doc, key: "gone", status: "deleted" }],
        },
      },
    });
    expect(merged.documents).toEqual([doc]);
  });

  it("reads saved documents from the double-wrapped create response", () => {
    const merged = mergeSavedLeaseDocuments(cached, {
      data: { data: { leaseDocuments: [doc] } },
    });
    expect(merged.documents).toEqual([doc]);
  });

  it("prefers a detail-shaped documents list when the response has one", () => {
    const merged = mergeSavedLeaseDocuments(cached, {
      data: { documents: [doc], lease: { leaseDocuments: [] } },
    });
    expect(merged.documents).toEqual([doc]);
  });
});

describe("maintenance request media", () => {
  const cached = {
    mruid: "mr1",
    title: "Leak",
    media: [],
  } as unknown as MaintenanceRequest;

  it("keys a new request separately from saved ones", () => {
    expect(getRequestMediaKey("c1", "mr1")).toEqual([
      "/maintenance_requests/c1/mr1",
    ]);
    expect(getRequestMediaKey("c1")).toEqual([
      "/maintenance_requests/c1",
      "new",
    ]);
  });

  it("merges the saved media, dropping soft-deleted items", () => {
    const merged = mergeSavedRequestMedia(cached, {
      data: {
        media: [
          { url: "https://s3/a.png", status: "active" },
          { url: "https://s3/old.png", status: "deleted" },
        ],
      },
    });
    expect(merged.media).toEqual([
      { url: "https://s3/a.png", status: "active" },
    ]);
    expect(merged.title).toBe("Leak");
  });
});

describe("inspection room media", () => {
  it("replaces each room's media with the saved media", () => {
    const cached = {
      iuid: "i1",
      rooms: [
        { name: "Kitchen", media: [] },
        { name: "Bath", media: [{ url: "https://s3/keep.png" }] },
      ],
    } as unknown as IInspection;
    const merged = mergeSavedInspectionMedia(cached, {
      data: {
        rooms: [{ name: "Kitchen", media: [{ url: "https://s3/new.png" }] }],
      },
    });
    expect(merged.rooms[0].media).toEqual([{ url: "https://s3/new.png" }]);
    expect(merged.rooms[1].media).toEqual([{ url: "https://s3/keep.png" }]);
    expect(merged.rooms[0].name).toBe("Kitchen");
  });
});

describe("profile avatar", () => {
  it("seeds the saved avatar into the cached profile", () => {
    const avatar = { url: "https://s3/me.png", key: "me", filename: "me.png" };
    const merged = mergeSavedProfileAvatar(
      { personalInfo: { firstName: "Ada", avatar: { url: "" } } },
      { data: { personalInfo: { avatar } } }
    );
    expect(merged.personalInfo).toEqual({ firstName: "Ada", avatar });
  });

  it("ignores a response without a saved avatar url", () => {
    const cached = { personalInfo: { avatar: { url: "https://s3/old.png" } } };
    expect(
      mergeSavedProfileAvatar(cached, {
        data: { personalInfo: { avatar: { url: "" } } },
      })
    ).toBe(cached);
  });

  it("reads the saved profile the service returns directly", () => {
    const avatar = { url: "https://s3/me.png", key: "me" };
    expect(getSavedAvatar({ uid: "u1", personalInfo: { avatar } })).toEqual(
      avatar
    );
  });

  it("stores the saved url in the tenant details, which keep the avatar as a string", () => {
    const cached = {
      profile: { firstName: "Ada", avatar: "https://s3/old.png" },
    };
    const merged = mergeSavedTenantAvatar(cached, {
      uid: "u1",
      personalInfo: { avatar: { url: "https://s3/new.png", key: "new" } },
    });
    expect(merged.profile).toEqual({
      firstName: "Ada",
      avatar: "https://s3/new.png",
    });
  });

  it("collects only the avatar pick", () => {
    expect(
      getPickedProfileFiles({
        personalInfo: { avatar: { file: file("me.png") } },
      })
    ).toEqual([{ file: expect.any(File), group: "avatar" }]);
    expect(getPickedProfileFiles({ personalInfo: { avatar: {} } })).toEqual([]);
  });

  it("reads the avatar url from either an avatar object or a url string", () => {
    expect(getAvatarUrl("https://s3/a.png")).toBe("https://s3/a.png");
    expect(getAvatarUrl({ url: "https://s3/b.png" })).toBe("https://s3/b.png");
    expect(getAvatarUrl(undefined)).toBe("");
  });
});
