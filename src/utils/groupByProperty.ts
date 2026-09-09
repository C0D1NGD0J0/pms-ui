export interface PropertyGroup<T> {
  key: string;
  propertyLabel: string;
  items: T[];
  counts: Record<string, number>;
  total: number;
}

/**
 * Groups items by a property key and counts occurrences of each status.
 * Used by service requests, inspections, and other property-scoped lists.
 */
export function groupByProperty<T>(
  items: T[],
  getPropertyKey: (item: T) => string,
  getStatus: (item: T) => string,
  fallbackLabel = "Unknown Property"
): PropertyGroup<T>[] {
  const map = new Map<string, PropertyGroup<T>>();

  for (const item of items) {
    const key = getPropertyKey(item) || fallbackLabel;
    if (!map.has(key)) {
      map.set(key, {
        key,
        propertyLabel: key,
        items: [],
        counts: {},
        total: 0,
      });
    }
    const group = map.get(key)!;
    group.items.push(item);
    const status = getStatus(item);
    group.counts[status] = (group.counts[status] ?? 0) + 1;
    group.total++;
  }

  return Array.from(map.values());
}
