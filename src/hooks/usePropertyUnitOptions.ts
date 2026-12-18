import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { IUnit } from "@interfaces/unit.interface";
import { propertyService } from "@services/property";
import { propertyUnitService } from "@services/propertyUnit";
import { IPropertyDocument } from "@interfaces/property.interface";
import { PROPERTY_QUERY_KEYS, CLIENT_QUERY_KEYS } from "@utils/constants";

interface PropertyUnitOptionsConfig {
  enabled?: boolean;
  // Some forms only need units in one mode, e.g. when no lease is picked
  unitsEnabled?: boolean;
}

const OPTIONS_STALE_TIME = 5 * 60 * 1000;
// Stable empty lists, so the memoised options don't change every render while loading
const NO_PROPERTIES: IPropertyDocument[] = [];
const NO_UNITS: IUnit[] = [];

/**
 * The account's properties and the picked property's units for form dropdowns. Every form
 * shares one cache, and property/unit changes invalidate it with the list queries.
 */
export function usePropertyUnitOptions(
  cuid: string,
  pid: string,
  { enabled = true, unitsEnabled = true }: PropertyUnitOptionsConfig = {}
) {
  const { data: properties = NO_PROPERTIES, isLoading: isLoadingProperties } =
    useQuery({
      queryKey: [...CLIENT_QUERY_KEYS.getClientProperties(cuid), "options"],
      queryFn: async () =>
        (await propertyService.getClientProperties(cuid))?.items || [],
      enabled: !!cuid && enabled,
      staleTime: OPTIONS_STALE_TIME,
    });

  const { data: units = NO_UNITS, isLoading: isLoadingUnits } = useQuery({
    queryKey: [...PROPERTY_QUERY_KEYS.getPropertyUnits(pid, cuid), "options"],
    queryFn: async () =>
      (await propertyUnitService.getPropertyUnits(cuid, pid))?.items || [],
    enabled: !!cuid && !!pid && enabled && unitsEnabled,
    staleTime: OPTIONS_STALE_TIME,
  });

  const propertyOptions = useMemo(
    () =>
      properties.map((property) => ({
        value: property.pid,
        label: property.name,
      })),
    [properties]
  );
  const unitOptions = useMemo(
    () => units.map((unit) => ({ value: unit.puid, label: unit.unitNumber })),
    [units]
  );

  return {
    properties,
    units,
    propertyOptions,
    unitOptions,
    isLoadingProperties,
    isLoadingUnits,
  };
}
