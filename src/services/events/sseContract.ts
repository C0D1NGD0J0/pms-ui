import { EventTypes } from "./eventSystem";

/**
 * Mirror of pms-api `app/interfaces/sse.interface.ts` — keep both in sync.
 *
 * EventSource silently drops event names it has no listener for, so the backend
 * routes every "something changed, refetch" signal through the single
 * `resource-event` name and distinguishes them by `resource`. An unknown
 * resource reaches our code and is logged in development instead of vanishing.
 */
export const SSE_RESOURCES = [
  "maintenance",
  "inspection",
  "lease",
  "invoice",
  "payment",
  "subscription",
  "identity",
  "payout",
  "clientSettings",
  "report",
  "guestPass",
  "invitation",
  "facility",
] as const;
export type SSEResource = (typeof SSE_RESOURCES)[number];

export interface IResourceEvent {
  resource: SSEResource;
  action: string;
  resourceUId?: string;
  [key: string]: unknown;
}

/**
 * Domain events to publish per resource. `subscription` is handled separately by
 * the store because it also drives the payment modal and transient notifications.
 */
export const RESOURCE_EVENT_MAP: Record<
  Exclude<SSEResource, "subscription">,
  (event: IResourceEvent) => EventTypes[]
> = {
  maintenance: () => [EventTypes.MAINTENANCE_UPDATED],
  inspection: () => [EventTypes.INSPECTION_UPDATED],
  lease: () => [EventTypes.LEASE_UPDATED],
  invoice: () => [EventTypes.PAYMENT_UPDATED],
  payment: () => [EventTypes.PAYMENT_METHOD_UPDATED],
  report: () => [EventTypes.REPORT_READY],
  guestPass: () => [EventTypes.GUEST_PASS_UPDATED],
  // Email delivered or failed, invitee accepted or declined: all happen after the inviter's request
  invitation: () => [EventTypes.INVITATION_UPDATED],
  facility: () => [EventTypes.FACILITY_UPDATED],
  // Identity check moved on (processing, requires_input, canceled or verified). The global
  // banner reads plan-usage (useEntitlementsUsage); currentuser.client.isVerified gates actions
  identity: (event) =>
    event.action === "verified"
      ? [EventTypes.IDENTITY_VERIFIED, EventTypes.GET_CURRENT_USER]
      : [EventTypes.IDENTITY_UPDATED],
  // Server busts the currentuser cache before sending these
  payout: () => [EventTypes.GET_CURRENT_USER],
  clientSettings: () => [EventTypes.GET_CURRENT_USER],
};

export const getDomainEventsForResource = (
  event: IResourceEvent
): EventTypes[] | null => {
  const toDomainEvents =
    RESOURCE_EVENT_MAP[event.resource as keyof typeof RESOURCE_EVENT_MAP];
  return toDomainEvents ? toDomainEvents(event) : null;
};
