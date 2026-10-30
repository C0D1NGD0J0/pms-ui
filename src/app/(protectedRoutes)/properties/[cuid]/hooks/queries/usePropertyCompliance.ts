import { useQuery } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import type { IPropertyCompliance } from "@interfaces/property.interface";

/**
 * Fetch a property's jurisdiction compliance reference (guideline %, notice
 * rules, government forms). Used by lease create/edit forms, which know the
 * selected/edited property's pid but not its province. Rent math is derived
 * client-side from the guideline percentage and the form's rent.
 */
export function usePropertyCompliance(cuid: string, pid?: string | null) {
  return useQuery<IPropertyCompliance>({
    enabled: !!cuid && !!pid,
    queryKey: PROPERTY_QUERY_KEYS.getPropertyCompliance(cuid, pid || ""),
    queryFn: async () =>
      (await propertyService.getPropertyCompliance(cuid, pid as string))
        .compliance,
    staleTime: 10 * 60 * 1000, // jurisdiction rules are static config
    gcTime: 15 * 60 * 1000,
  });
}
