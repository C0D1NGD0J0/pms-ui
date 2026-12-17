import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { LeaseStatusEnum, LeaseListItem } from "@interfaces/lease.interface";

const tenantLeasesParams = (uid: string) => ({ filter: { tenantId: uid } });

/** A tenant's leases and the active one; every tenant page shares this one cached query. */
export function useTenantActiveLease(
  cuid: string,
  uid: string,
  enabled = true
) {
  const { data, isLoading } = useQuery({
    enabled: !!cuid && !!uid && enabled,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, tenantLeasesParams(uid)),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, tenantLeasesParams(uid)),
  });

  const leases: LeaseListItem[] = data?.items ?? [];
  return {
    leases,
    activeLease: leases.find(
      (lease) => lease.status === LeaseStatusEnum.ACTIVE
    ),
    isLoading: enabled && isLoading,
  };
}
