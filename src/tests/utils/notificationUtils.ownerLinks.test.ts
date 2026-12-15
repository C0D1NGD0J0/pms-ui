import { UserRole } from "@utils/permissions";
import { buildNotificationActionUrl } from "@utils/notificationUtils";
import type { INotification } from "@interfaces/notification.interface";

const CUID = "client-123";
const UID = "owner-456";

const notification = (overrides: Partial<INotification>) =>
  ({
    id: "n1",
    nuid: "n1",
    title: "Facility top-up",
    message: "Your service charge bill is ready",
    cuid: CUID,
    ...overrides,
  }) as INotification;

describe("buildNotificationActionUrl — unit owners", () => {
  // Owners have no numeric role, so the portal flag is what routes them
  const ownerContext = { uid: UID, roles: [], isTenantPortalUser: true };

  it("sends an owner's bill notification to their portal payment page", () => {
    const url = buildNotificationActionUrl(
      notification({ type: "payment", metadata: { pytuid: "PYT1" } } as any),
      ownerContext
    );

    expect(url).toBe(`/tenants/${CUID}/${UID}/payments/PYT1`);
  });

  it("sends an owner's service request update to their portal request page", () => {
    const url = buildNotificationActionUrl(
      notification({ type: "maintenance", metadata: { mruid: "MR1" } } as any),
      ownerContext
    );

    expect(url).toBe(`/tenants/${CUID}/${UID}/service-requests/MR1`);
  });

  it("still sends staff to the staff payment page", () => {
    const url = buildNotificationActionUrl(
      notification({ type: "payment", metadata: { pytuid: "PYT1" } } as any),
      { uid: "staff-1", roles: [UserRole.MANAGER] }
    );

    expect(url).toBe(`/payments/${CUID}/PYT1`);
  });
});
